import { effectCandidates, globalCandidates, itemKeywords, weaponBreakdown } from "../attack/sources.js";
import { DAMAGE_FLAG, MODULE_ID } from "../constants.js";
import type { Dnd4eItemLike, Roll4eOptions, SpeakerLike } from "../types/dnd4e.js";
import { buildDamageFlag, missingTermTypes, type DamageRollSnapshot, type DamageSnapshot, type DamageTerm } from "./flag.js";

/**
 * dnd4e does not keep the power on a damage message. Its `dnd4e.rollDamage` hook passes it on, on the rolling
 * client, right before the roll (or the roll dialog); the snapshot taken there is written into the flags of the
 * damage message that actor creates next.
 */

/** The roll dialog may stay open for a while; a snapshot older than this belongs to a roll that was called off. */
const STALE_AFTER_MS = 10 * 60_000;

interface PendingDamage {
  startedAt: number;
  /** Actor id of the speaker the system rolls for; the damage message must come from the same actor. */
  actorId: string | null;
  snapshot: DamageSnapshot;
}

let pending: PendingDamage | null = null;

function onRollDamage(item: Dnd4eItemLike | null | undefined, speaker: SpeakerLike | null | undefined): void {
  if (!item) return;
  const actor = item.actor;
  const weapon = actor ? dnd4e.utils.getWeaponUse(item.system, actor) : null;
  const rollData = weapon ? item.getRollData() : null;
  const implementFormula = weapon?.system.damageFormImp;
  pending = {
    startedAt: Date.now(),
    actorId: speaker?.actor ?? null,
    snapshot: {
      itemUuid: item.uuid,
      attackerPlayerOwned: actor?.hasPlayerOwner ?? false,
      keywords: itemKeywords(item),
      abilityKey: item.system.attack?.ability ?? null,
      hitFormula: item.system.hit?.formula ?? null,
      weapon: weaponBreakdown(weapon?.system.weaponType === "implement" ? implementFormula : weapon?.system.damageForm, rollData),
      implement: weaponBreakdown(implementFormula, rollData),
      effectCandidates: [...effectCandidates(actor, ["power", "weapon"], "damage"), ...globalCandidates(actor, "damage")],
    },
  };
}

/** How deep bracketed terms are followed; dnd4e nests a critical formula three levels deep. */
const MAX_TERM_DEPTH = 5;

/** One term of the evaluated roll, with the terms inside its brackets. */
function readTerm(term: unknown, depth: number): DamageTerm {
  const { operator, flavor, total, formula, roll } = term as {
    operator?: unknown;
    flavor?: unknown;
    total?: unknown;
    formula?: unknown;
    roll?: { terms?: unknown };
  };
  if (typeof operator === "string") return { operator };
  const inner = depth < MAX_TERM_DEPTH && Array.isArray(roll?.terms) ? roll.terms.map((child: unknown) => readTerm(child, depth + 1)) : null;
  return {
    ...(typeof flavor === "string" && flavor ? { flavor } : {}),
    ...(typeof total === "number" ? { total } : {}),
    ...(typeof formula === "string" ? { formula } : {}),
    ...(inner?.length ? { inner } : {}),
  };
}

/** What this module needs from the Roll of a damage message; null if it is not a dnd4e damage roll. */
function readRoll(roll: Roll): DamageRollSnapshot | null {
  const options = roll.options as Roll4eOptions;
  if (!options.hitTypeDamage || !Array.isArray(options.expressionArr)) return null;
  const hitType = options.hitType ?? "normal";
  return {
    expressionArr: options.expressionArr,
    parts: options.parts ?? options.expressionArr,
    formulaInnerData: options.formulaInnerData ?? {},
    hitType,
    divisor: options.divisors?.[hitType]?.value ?? 1,
    terms: roll.terms.map((term) => readTerm(term, 0)),
  };
}

/**
 * Give the top-level terms of a damage roll back the damage type dnd4e lost, before the message is stored. The
 * system reads the type of a term off its tag when the damage is applied; a formula with a tag inside it (a
 * critical hit with the weapon's critical dice) gets brackets around it that carry none, and its damage is then
 * applied as physical (rolls/roll-with-expression.mjs, createRoll). The roll's numbers are not touched.
 */
function restoreDamageTypes(message: ChatMessage.Implementation): void {
  let restored = false;
  for (const roll of message.rolls) {
    if (!(roll.options as Roll4eOptions).hitTypeDamage) continue;
    const missing = missingTermTypes(roll.terms.map((term) => readTerm(term, 0)));
    let changed = false;
    roll.terms.forEach((term, index) => {
      const flavor = missing[index];
      if (!flavor) return;
      term.options.flavor = flavor;
      changed = true;
    });
    if (!changed) continue;
    roll.resetFormula();
    restored = true;
  }
  if (restored) message.updateSource({ rolls: message.rolls.map((roll) => JSON.stringify(roll.toJSON())) } as never);
}

function onPreCreateChatMessage(message: ChatMessage.Implementation, userId: string): void {
  if (userId !== game.user?.id) return;
  restoreDamageTypes(message);
  if (!pending) return;
  if (Date.now() - pending.startedAt > STALE_AFTER_MS) {
    pending = null;
    return;
  }
  const [first, ...others] = message.rolls;
  const roll = first && others.length === 0 ? readRoll(first) : null;
  // Another message created while the roll dialog is open (an attack, another actor's roll) is left alone.
  if (!roll || (message.speaker.actor ?? null) !== pending.actorId) return;
  const flag = buildDamageFlag(pending.snapshot, roll);
  pending = null;
  message.updateSource({ flags: { [MODULE_ID]: { [DAMAGE_FLAG]: flag } } } as never);
}

/** Register the hooks that gather a damage roll's data and store it on its chat message. */
export function registerDamageCapture(): void {
  const guarded =
    <Args extends unknown[]>(name: string, handler: (...args: Args) => void) =>
    (...args: Args): void => {
      try {
        handler(...args);
      } catch (error) {
        // A failure here must never stop the system's own roll.
        pending = null;
        console.error(`${MODULE_ID} | ${name} failed`, error);
      }
    };

  Hooks.on(
    "dnd4e.rollDamage" as never,
    guarded("rollDamage", (item: Dnd4eItemLike | null | undefined, speaker: SpeakerLike | null | undefined) => {
      onRollDamage(item, speaker);
    }) as never
  );
  Hooks.on(
    "preCreateChatMessage",
    guarded("preCreateChatMessage (damage)", (message: ChatMessage.Implementation, _data: unknown, _options: unknown, userId: string) => {
      onPreCreateChatMessage(message, userId);
    })
  );
}
