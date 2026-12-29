import { FLAG_VERSION } from "../constants.js";
import { buildModifiers, type CommonBonus, type EffectCandidate, type WeaponBreakdown } from "./modifiers.js";
import type { AttackDefence, AttackFlag, AttackRollFlag, DefenceAdjustment, KeywordTag } from "./types.js";

/** What the capture hooks learned about one target of an attack before its roll was made. */
export interface TargetSnapshot {
  /** Null for a roll without a target. */
  tokenId: string | null;
  playerOwned: boolean;
  commonBonuses: Record<string, CommonBonus> | null;
  /** Effects on the target that grant attackers a bonus. */
  grantedCandidates: EffectCandidate[];
}

/** The defence dnd4e compared one roll with (from its `dnd4e.rollAttack` hook). */
export interface DefenceSnapshot {
  tokenId: string;
  key: string;
  /** The value the roll was compared with. */
  value: number;
  /** The defence on the target's sheet, which already includes its temporary effects. */
  sheetValue: number;
  /** What the target's temporary effects add to that defence. */
  adjustments: DefenceAdjustment[];
  immune: boolean;
}

function defenceFlag(defence: DefenceSnapshot): AttackDefence {
  const base = defence.sheetValue - defence.adjustments.reduce((total, adjustment) => total + adjustment.value, 0);
  const flag: AttackDefence = { key: defence.key, value: defence.value, base };
  if (defence.adjustments.length > 0) flag.adjustments = defence.adjustments;
  return flag;
}

/** Everything gathered about an attack between its first roll and the creation of its chat message. */
export interface AttackSnapshot {
  itemUuid: string | null;
  attackerPlayerOwned: boolean;
  keywords: KeywordTag[];
  abilityKey: string | null;
  weapon: WeaponBreakdown | null;
  ammoBonus: number;
  /** The attacker's own effects that may add to attack rolls. */
  attackerCandidates: EffectCandidate[];
  targets: TargetSnapshot[];
  defences: DefenceSnapshot[];
}

/** What is read off one Roll of the chat message being created. */
export interface RollSnapshot {
  expressionArr: readonly (string | number)[];
  parts: readonly (string | number)[];
  formulaInnerData: Record<string, string | number>;
  natural: number | null;
  total: number;
  critRange: number;
  fumbleRange: number;
  /** multirollData.targetID; null for a roll without a target. */
  targetTokenId: string | null;
  systemHitState: string;
}

/** Whether a message's rolls are the ones the snapshot was gathered for: same count, same targets, same order. */
export function matchesSnapshot(snapshot: AttackSnapshot, rolls: readonly RollSnapshot[]): boolean {
  if (rolls.length === 0 || rolls.length !== snapshot.targets.length) return false;
  return rolls.every((roll, index) => roll.targetTokenId === (snapshot.targets[index]?.tokenId ?? null));
}

export function buildAttackFlag(snapshot: AttackSnapshot, rolls: readonly RollSnapshot[]): AttackFlag {
  const rollFlags = rolls.map((roll, index): AttackRollFlag => {
    const target = snapshot.targets[index];
    const defence = roll.targetTokenId === null ? undefined : snapshot.defences.find((entry) => entry.tokenId === roll.targetTokenId);
    return {
      target: target?.tokenId ? { tokenId: target.tokenId, playerOwned: target.playerOwned } : null,
      defence: defence ? defenceFlag(defence) : null,
      immune: defence?.immune ?? false,
      natural: roll.natural,
      total: roll.total,
      critRange: roll.critRange,
      fumbleRange: roll.fumbleRange,
      systemHitState: roll.systemHitState,
      modifiers: buildModifiers({
        expressionArr: roll.expressionArr,
        parts: roll.parts,
        formulaInnerData: roll.formulaInnerData,
        abilityKey: snapshot.abilityKey,
        weapon: snapshot.weapon,
        commonBonuses: target?.commonBonuses ?? null,
        ammoBonus: snapshot.ammoBonus,
        effectCandidates: [...snapshot.attackerCandidates, ...(target?.grantedCandidates ?? [])],
        natural: roll.natural,
        total: roll.total,
      }),
    };
  });
  return {
    v: FLAG_VERSION,
    itemUuid: snapshot.itemUuid,
    attackerPlayerOwned: snapshot.attackerPlayerOwned,
    keywords: snapshot.keywords,
    rolls: rollFlags,
  };
}

/** The flag as stored on a message, or null if it is missing or written by another version of the shape. */
export function readAttackFlag(value: unknown): AttackFlag | null {
  if (typeof value !== "object" || value === null) return null;
  const flag = value as Partial<AttackFlag>;
  if (flag.v !== FLAG_VERSION || !Array.isArray(flag.rolls) || !Array.isArray(flag.keywords)) return null;
  return flag as AttackFlag;
}
