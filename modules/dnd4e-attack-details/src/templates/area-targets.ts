/**
 * Pure logic of the area templates: whom a template placed for a power targets, and whether the template stays
 * on the scene after the power's roll.
 */

/** The module setting: where the creatures to target come from. */
export const AREA_TARGETING_VALUES = ["text", "all", "enemies", "off"] as const;
export type AreaTargeting = (typeof AREA_TARGETING_VALUES)[number];

export function isAreaTargeting(value: unknown): value is AreaTargeting {
  return (AREA_TARGETING_VALUES as readonly unknown[]).includes(value);
}

export type AreaTargetGroup = "all" | "allies" | "enemies";

/** Whom a template targets. */
export interface AreaTargetRule {
  group: AreaTargetGroup;
  /** Whether the creature using the power is targeted when it stands in the area. */
  includeSelf: boolean;
}

/** The part of a power the rules below read (its source data is enough). */
export interface AreaPower {
  /** The power's "Target" line: "Each enemy in burst". */
  target?: string | null;
  /** "closeBurst", "closeBlast", "rangeBurst", "rangeBlast", "wall", ... */
  rangeType?: string | null;
  /** The power's effect keywords, by key: zone, conjuration, aura, ... */
  effectType?: Readonly<Record<string, unknown>> | null;
  sustain?: { actionType?: string | null } | null;
}

const ENEMIES = /\benem(?:y|ies)\b|враг|противник/i;
const ALLIES = /\ball(?:y|ies)\b|союзник/i;
/**
 * "You and each ally", "one ally or you", "вы и каждый союзник". "Each enemy you can see" and "other than
 * yourself" do not make the user a target.
 */
const SELF_EN = /^\s*you\b|\byou\s+(?:and|or)\b|\b(?:and|or)\s+you(?:rself)?\b(?!\s+can\b)/i;
const SELF_RU = /^\s*(?:вы|ты)(?![а-яё])|(?:^|[^а-яё])(?:вы|ты)\s+(?:и|или)(?![а-яё])|(?:^|[^а-яё])(?:и|или)\s+(?:вы|ты|себя)(?![а-яё])/i;

/**
 * Whom a power's "Target" line names. A line that names enemies or allies targets that side; one that names
 * both, or neither ("each creature in burst"), targets everyone.
 */
export function readTargetLine(text: string): { group: AreaTargetGroup; namesSelf: boolean } {
  const enemies = ENEMIES.test(text);
  const allies = ALLIES.test(text);
  const group = enemies === allies ? "all" : enemies ? "enemies" : "allies";
  return { group, namesSelf: SELF_EN.test(text) || SELF_RU.test(text) };
}

const CLOSE = new Set(["closeBurst", "closeBlast"]);

/**
 * Whom a power's template targets under the given setting; null when templates target nobody. The user of the
 * power is never its own enemy or ally. A close power leaves out its origin creature unless the Target line
 * names it ("you and each ally in burst"); an area power affects its user like any other creature in the area.
 */
export function areaTargetRule(setting: AreaTargeting, power: AreaPower): AreaTargetRule | null {
  if (setting === "off") return null;
  const line = readTargetLine(power.target ?? "");
  const group: AreaTargetGroup = setting === "text" ? line.group : setting;
  if (group === "enemies") return { group, includeSelf: false };
  if (group === "allies") return { group, includeSelf: line.namesSelf };
  return { group, includeSelf: line.namesSelf || !CLOSE.has(power.rangeType ?? "") };
}

/** dnd4e's own Auto Target modes of a power (CONFIG.DND4E.autoTargetModes) that target somebody. */
export function isOwnTargetMode(value: unknown): value is AreaTargetGroup {
  return value === "all" || value === "allies" || value === "enemies";
}

/**
 * Whom a template targets for a power that has an Auto Target mode of its own. The power's "Include Self" box
 * decides about its user, as in the system; the user is never its own enemy.
 */
export function ownModeRule(mode: AreaTargetGroup, includeSelf: boolean): AreaTargetRule {
  return { group: mode, includeSelf: mode !== "enemies" && includeSelf };
}

/** A token that stands in the template's area. */
export interface AreaCandidate {
  id: string;
  /** Core's token disposition: 1 friendly, 0 neutral, -1 hostile, -2 secret. */
  disposition: number;
  /** The token of the creature using the power. */
  self: boolean;
  dead: boolean;
  /** A token this user cannot see; targeting it would give it away. */
  unseen: boolean;
}

function onSide(group: AreaTargetGroup, disposition: number, source: number): boolean {
  if (group === "all") return true;
  if (group === "allies") return disposition === source;
  // A neutral creature has no opposite side; everyone who is not neutral counts as its enemy
  return source === 0 ? disposition !== 0 : disposition === -source;
}

/** The ids of the tokens a template targets. `source` is the disposition of the creature using the power. */
export function pickAreaTargets(candidates: readonly AreaCandidate[], rule: AreaTargetRule, source: number): string[] {
  return candidates
    .filter((token) => !token.dead && !token.unseen && (token.self ? rule.includeSelf : onSide(rule.group, token.disposition, source)))
    .map((token) => token.id);
}

/** What a placed template leads to besides the targets: the power's attack dialog, a note that nobody is there, or nothing. */
export type AfterTemplate = "attack" | "noTargets" | "nothing";

export interface AfterTemplateState {
  /** The user's setting. */
  enabled: boolean;
  /** The power is on an actor and has an attack roll. */
  hasAttack: boolean;
  /** How many creatures the template targeted. */
  targets: number;
  /** The system rolls the attack itself after this template (a power used with fast-forward). */
  systemRolls: boolean;
  /** An attack dialog is open already; it follows the new targets by itself. */
  dialogOpen: boolean;
}

export function afterTemplate(state: AfterTemplateState): AfterTemplate {
  if (!state.enabled || !state.hasAttack || state.systemRolls || state.dialogOpen) return "nothing";
  return state.targets > 0 ? "attack" : "noTargets";
}

const LASTING_KEYWORDS = ["zone", "conjuration", "aura"] as const;

/**
 * Whether a power's template stays after the roll: the power makes a zone, a conjuration, an aura or a wall, or
 * is sustained, or somebody gave the template's region a behaviour (damage, difficult terrain, ...).
 */
export function templateLasts(power: AreaPower, behaviours: number): boolean {
  if (behaviours > 0) return true;
  if (power.rangeType === "wall") return true;
  if (power.sustain?.actionType) return true;
  return LASTING_KEYWORDS.some((keyword) => power.effectType?.[keyword] === true);
}
