export interface Dnd4eActorRole {
  primary?: string;
  secondary?: string;
}

export interface Dnd4eActorDetails {
  exp?: number;
  level?: number;
  role?: Dnd4eActorRole;
  race?: string;
  class?: string;
  paragon?: string;
  epic?: string;
}

export interface Dnd4eActorSystem {
  details?: Dnd4eActorDetails;
}

/** Single documented cast point for dnd4e actor system data. */
export function getDnd4eSystem(actor: Actor.Implementation): Dnd4eActorSystem {
  return actor.system as Dnd4eActorSystem;
}

export function readActorXp(actor: Actor.Implementation): number {
  const exp = getDnd4eSystem(actor).details?.exp;
  return Math.max(0, Math.floor(Number(exp ?? 0)));
}

export function isPolymorphedActor(actor: Actor.Implementation): boolean {
  return Boolean((actor as Actor.Implementation & { isPolymorphed?: boolean }).isPolymorphed);
}
