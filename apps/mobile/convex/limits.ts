/** Hard limits per user / board, enforced in the mutations that create things. The messages are shown to the person as they are. */
import { ConvexError } from "convex/values";

export const LIMITS = {
  boardsPerUser: 100, // boards a person owns
  membersPerBoard: 50, // owner + editors + viewers
  objectsPerBoard: 1500, // whiteboard items
  tasksPerBoard: 1500, // task cards (including trashed ones)
  invitesPerBoard: 50, // pending invitations to a specific person
  storagePerUserBytes: 500 * 1024 * 1024, // uploaded files of one person (whiteboards, tasks, notes, avatar)
  inviteLinksPerBoard: 20, // invite links (including used up / expired ones)
};

/**
 * Throws a message the client can show when `rows` (a query capped with `.take(max)`) is already full.
 * The cap keeps the check cheap: it never reads more than `max` documents.
 */
export async function ensureRoom(rows: Promise<unknown[]>, max: number, message: string) {
  if ((await rows).length >= max) throw new ConvexError(message);
}
