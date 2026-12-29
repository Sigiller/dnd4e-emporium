import { ATTACK_FLAG, MODULE_ID } from "../constants.js";
import type {
  Dnd4eItemLike,
  Dnd4eTokenLike,
  Dnd4eWeaponLike,
  PreAttackRollConfig,
  Roll4eOptions,
  RollAttackTargetData,
} from "../types/dnd4e.js";
import { defenceAdjustments } from "./defence.js";
import { buildAttackFlag, matchesSnapshot, type AttackSnapshot, type RollSnapshot } from "./flag.js";
import { effectCandidates, globalCandidates, itemKeywords, numberOf, temporaryChanges, weaponBreakdown } from "./sources.js";

/**
 * dnd4e keeps neither the power nor the defence it compared with on an attack message. Its hooks do pass them
 * on, on the rolling client, in this order: `dnd4e.preAttackRoll` once per target, `dnd4e.rollAttack` once
 * after all rolls (targeted attacks only), then the message is created. The snapshot gathered from the first
 * two is written into the message's flags in `preCreateChatMessage`.
 */

/** A snapshot older than this was left behind by an attack that never reached chat (a roll error). */
const STALE_AFTER_MS = 30_000;

interface PendingAttack {
  item: Dnd4eItemLike;
  startedAt: number;
  /** Set by `dnd4e.rollAttack`: every roll of the attack has been made. */
  sealed: boolean;
  snapshot: AttackSnapshot;
}

let pending: PendingAttack | null = null;

function ammoBonus(item: Dnd4eItemLike, weapon: Dnd4eWeaponLike | null, config: PreAttackRollConfig): number {
  if (!config.rollExpression?.includes("@ammo")) return 0;
  return (numberOf(item._ammo?.system.attackBonus) ?? 0) + (numberOf(weapon?._ammo?.system.attackBonus) ?? 0);
}

function startSnapshot(item: Dnd4eItemLike, config: PreAttackRollConfig): AttackSnapshot {
  const actor = item.actor;
  const weapon = actor ? dnd4e.utils.getWeaponUse(item.system, actor) : null;
  const rollData = weapon ? item.getRollData({ variance: config.targetOptions?.variance }) : null;
  return {
    itemUuid: item.uuid,
    attackerPlayerOwned: actor?.hasPlayerOwner ?? false,
    keywords: itemKeywords(item),
    abilityKey: item.system.attack?.ability ?? null,
    weapon: weaponBreakdown(weapon?.system.weaponType === "implement" ? weapon.system.attackFormImp : weapon?.system.attackForm, rollData),
    ammoBonus: ammoBonus(item, weapon, config),
    attackerCandidates: [...effectCandidates(actor, ["power", "weapon"], "attack"), ...globalCandidates(actor, "attack")],
    targets: [],
    defences: [],
  };
}

function onPreAttackRoll(item: Dnd4eItemLike | null | undefined, target: Dnd4eTokenLike | null | undefined, config: PreAttackRollConfig | undefined): void {
  if (!item) return;
  const tokenId = target?.id ?? null;
  const startsNewAttack =
    !pending
    || pending.sealed
    || pending.item !== item
    || Date.now() - pending.startedAt > STALE_AFTER_MS
    || pending.snapshot.targets.some((entry) => entry.tokenId === tokenId);
  if (!pending || startsNewAttack) {
    pending = { item, startedAt: Date.now(), sealed: false, snapshot: startSnapshot(item, config ?? {}) };
  }
  pending.snapshot.targets.push({
    tokenId,
    playerOwned: target?.actor?.hasPlayerOwner ?? false,
    commonBonuses: config?.commonAttackBonuses ? foundry.utils.deepClone(config.commonAttackBonuses) : null,
    grantedCandidates: effectCandidates(target?.actor ?? null, ["grants"], "attack"),
  });
}

function onRollAttack(targetData: RollAttackTargetData | undefined): void {
  if (!pending || !targetData) return;
  pending.sealed = true;
  pending.snapshot.defences = (targetData.targets ?? []).flatMap((token, index) => {
    const key = targetData.targDefArray?.[index];
    const value = targetData.targDefValArray?.[index];
    if (!key || typeof value !== "number") return [];
    const sheetValue = token.actor?.system.defences?.[key]?.value;
    const hasSheetValue = typeof sheetValue === "number";
    return [
      {
        tokenId: token.id,
        key,
        value,
        sheetValue: hasSheetValue ? sheetValue : value,
        adjustments: hasSheetValue ? defenceAdjustments(temporaryChanges(token.actor), key) : [],
        immune: Boolean(targetData.targImmArray?.[index]),
      },
    ];
  });
}

/** What this module needs from one Roll of a message; null if it is not a dnd4e expression roll. */
function readRoll(roll: Roll): RollSnapshot | null {
  const options = roll.options as Roll4eOptions;
  if (!Array.isArray(options.expressionArr) || typeof roll.total !== "number") return null;
  // Damage and healing rolls are expression rolls too; they are not attacks.
  if (options.hitTypeDamage || options.hitTypeHealing) return null;
  const d20 = roll.dice.find((die) => die.faces === 20);
  const dieOptions = (d20?.options ?? {}) as { critical?: unknown; fumble?: unknown };
  return {
    expressionArr: options.expressionArr,
    parts: options.parts ?? options.expressionArr,
    formulaInnerData: options.formulaInnerData ?? {},
    natural: typeof d20?.total === "number" ? d20.total : null,
    total: roll.total,
    critRange: numberOf(dieOptions.critical) ?? 20,
    fumbleRange: numberOf(dieOptions.fumble) ?? 1,
    targetTokenId: options.multirollData?.targetID ?? null,
    systemHitState: options.multirollData?.hitstate ?? "",
  };
}

function onPreCreateChatMessage(message: ChatMessage.Implementation, userId: string): void {
  if (!pending || userId !== game.user?.id) return;
  if (Date.now() - pending.startedAt > STALE_AFTER_MS) {
    pending = null;
    return;
  }
  const rolls = message.rolls.map(readRoll);
  if (rolls.length === 0 || rolls.some((roll) => roll === null)) return;
  const snapshots = rolls as RollSnapshot[];
  // Another message created between the rolls and the attack card (an effect notice, say) is left alone.
  if (!matchesSnapshot(pending.snapshot, snapshots)) return;
  const flag = buildAttackFlag(pending.snapshot, snapshots);
  pending = null;
  message.updateSource({ flags: { [MODULE_ID]: { [ATTACK_FLAG]: flag } } } as never);
}

/** Register the hooks that gather an attack's data and store it on its chat message. */
export function registerAttackCapture(): void {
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
    "dnd4e.preAttackRoll" as never,
    guarded("preAttackRoll", (item: Dnd4eItemLike | null | undefined, _attacker: unknown, target: Dnd4eTokenLike | null | undefined, config: PreAttackRollConfig | undefined) => {
      onPreAttackRoll(item, target, config);
    }) as never
  );
  Hooks.on(
    "dnd4e.rollAttack" as never,
    guarded("rollAttack", (_itemData: unknown, targetData: RollAttackTargetData | undefined) => {
      onRollAttack(targetData);
    }) as never
  );
  Hooks.on(
    "preCreateChatMessage",
    guarded("preCreateChatMessage", (message: ChatMessage.Implementation, _data: unknown, _options: unknown, userId: string) => {
      onPreCreateChatMessage(message, userId);
    })
  );
}
