import { localize } from "./i18n.js";

/** Actor type of a dnd4e player character. */
export const PC_ACTOR_TYPE = "Player Character";

/** A dnd4e CONFIG.DND4E entry that carries a localization key in `label`. */
export interface Dnd4eConfigLabelEntry {
  label?: string;
}

export function isPlayerCharacterType(actorType: string): boolean {
  return actorType === PC_ACTOR_TYPE;
}

export function isPlayerCharacter(actor: Actor.Implementation): boolean {
  return isPlayerCharacterType(String(actor.type));
}

/** The actor's level (`system.details.level`), 1 when it is missing or not a number. */
export function readActorLevel(actor: Actor.Implementation): number {
  const system = actor.system as { details?: { level?: unknown } };
  return Number(system.details?.level) || 1;
}

/** The localized label of a CONFIG.DND4E entry; "" when the key or the label is missing. */
export function localizeDnd4eConfigLabel(
  config: Record<string, Dnd4eConfigLabelEntry> | undefined,
  key: string | undefined
): string {
  const label = key ? config?.[key]?.label : undefined;
  return label ? localize(label) : "";
}

export function requireActorId(actor: Actor.Implementation): string {
  if (!actor.id) throw new Error(`Actor "${actor.name}" is missing an id`);
  return actor.id;
}
