# MemoBoard – TODO

## Architecture rework (planned, not started)
Goal: make the codebase easy to read and maintain. Only go "one code base for mobile + standalone + web" further if testing shows it is worth the risk.

1. **Decide the scope.** Either (a) one architecture that behaves the same on mobile, standalone (Electron) and web, or (b) keep the current shared code and only clean it up. Prefer (b) if (a) breaks any platform.
2. **Readable code.** Add short comments to every file, remove dead code, and give long one-liners proper line breaks. Many `convex/*.ts` files and big screens (`board/[id].tsx`, `Toolbar.tsx`, `Shape.tsx`, `useGestures.ts`) are dense.
3. **Types instead of `any`.** `useItemActions(deps: any)`, `m: any`, `it: any` etc. Use Convex `Doc<>`/`Id<>` types. Fix the existing implicit-any errors in `hooks/useGestures.ts`.
4. **Folder structure.** One folder per feature (`whiteboard/`, `tasks/`, `notes/`, `dashboard/`, `collab/`, `account/`), screens in `src/app/` only as thin wrappers.
5. **Data layer.** Wrap Convex calls in small hooks per feature (e.g. `useNote(boardId)`), so screens do not call mutations directly.
6. **Platform layer.** Keep every `Platform.OS` check in `services/platform.ts`; add platform-specific files (`.web.tsx`, `.native.tsx`) only where needed.
7. **Partial update system.** Wire `USE_PARTIAL_UPDATE_SYSTEM` (see `.env.local`; client needs the `EXPO_PUBLIC_` prefix) to the patch/draft logic, and decide whether tasks and notes should use it as well. Notes currently send the whole text and rely on the edit lock.
8. **Quality gates.** Fix lint/type errors, add basic tests for `convex/access.ts` and the markdown parser.

## Smaller items
- Notes: show a "saved" indicator; allow renaming from the note screen.
- Fix `"orientation": "defualt"` in `app.json`.
- Replace default Expo README with project docs.
