import { findPartyFolder, getPartyMembers as findPartyMembers } from "@sigiller/foundry-kit/dnd4e/party";
import { DEFAULT_PARTY_FOLDER_NAME } from "../constants.js";

/**
 * Player characters directly in the party folder (the dnd4e-party-sheet setting, else
 * "Party"). Without such a folder: every player character a Player or Trusted user owns.
 */
export function getPartyMembers(): Actor.Implementation[] {
  return findPartyMembers({ folderId: findPartyFolder(DEFAULT_PARTY_FOLDER_NAME)?.id ?? null });
}
