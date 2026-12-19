/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as access from "../access.js";
import type * as account from "../account.js";
import type * as auth from "../auth.js";
import type * as boards from "../boards.js";
import type * as cleanup from "../cleanup.js";
import type * as counts from "../counts.js";
import type * as crons from "../crons.js";
import type * as drafts from "../drafts.js";
import type * as files from "../files.js";
import type * as flags from "../flags.js";
import type * as http from "../http.js";
import type * as kanban from "../kanban.js";
import type * as limits from "../limits.js";
import type * as members from "../members.js";
import type * as notes from "../notes.js";
import type * as objects from "../objects.js";
import type * as presence from "../presence.js";
import type * as strokes from "../strokes.js";
import type * as users from "../users.js";
import type * as widgetOps from "../widgetOps.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  access: typeof access;
  account: typeof account;
  auth: typeof auth;
  boards: typeof boards;
  cleanup: typeof cleanup;
  counts: typeof counts;
  crons: typeof crons;
  drafts: typeof drafts;
  files: typeof files;
  flags: typeof flags;
  http: typeof http;
  kanban: typeof kanban;
  limits: typeof limits;
  members: typeof members;
  notes: typeof notes;
  objects: typeof objects;
  presence: typeof presence;
  strokes: typeof strokes;
  users: typeof users;
  widgetOps: typeof widgetOps;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
