import { getPartyMembers as findPartyMembers, isPartyMember as matchesParty } from "@sigiller/foundry-kit/dnd4e/party";
import { getPartyFolder } from "./party-store.js";
import { isStashActor } from "./stash-actor.js";

/** Party member: a player character in the Party folder (or player-owned without one), never the stash. */
export function isPartyMember(actor: Actor.Implementation, partyFolderId?: string | null): boolean {
  return matchesParty(actor, { folderId: partyFolderId ?? getPartyFolder()?.id ?? null, exclude: isStashActor });
}

/** Party members for a given Party folder (opened sheet) or the world setting's folder. */
export function getPartyMembers(partyFolderId?: string): Actor.Implementation[] {
  return findPartyMembers({ folderId: partyFolderId ?? getPartyFolder()?.id ?? null, exclude: isStashActor });
}
