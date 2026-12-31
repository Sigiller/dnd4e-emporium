import {
  findPartyFolder,
  getPartyMembers as findPartyMembers,
  isPartyMember as matchesParty,
} from "@sigiller/foundry-kit/dnd4e/party";
import { getOwnPartyFolderName } from "../settings.js";

/** The party folder: the dnd4e-party-sheet setting while it is active, else this module's setting. */
export function getPartyFolder(): Folder.Implementation | undefined {
  return findPartyFolder(getOwnPartyFolderName());
}

export function isPartyMember(actor: Actor.Implementation, partyFolderId?: string | null): boolean {
  return matchesParty(actor, { folderId: partyFolderId ?? getPartyFolder()?.id ?? null });
}

export function getPartyMembers(partyFolderId?: string): Actor.Implementation[] {
  return findPartyMembers({ folderId: partyFolderId ?? getPartyFolder()?.id ?? null });
}
