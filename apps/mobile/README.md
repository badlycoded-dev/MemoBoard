# MemoBoard

Whiteboards, task boards and notes you can share and edit together, on web, Android and iOS.
Built with Expo (React Native + Expo Router) and a Convex backend.

## Run

```bash
npm install
npx convex dev        # backend (separate terminal)
npx expo start        # then press w (web), a (Android) or i (iOS)
```

Home-screen widgets and some native modules need a development build, not Expo Go:
`npx expo prebuild` then `npx expo run:android`.

## Structure

- `src/app/`: routes only (Expo Router); each file re-exports a screen from `src/features/`
- `src/features/<feature>/`: one folder per feature (`whiteboard`, `tasks`, `notes`, `dashboard`, `collab`, `settings`, `account`), each with its screen(s), `components/` and `hooks/`
- `src/components/`: pieces shared by several features (`ui/`, `ColorPicker`)
- `src/hooks/`: small shared hooks (`useGuard`, `useLatest`, `useLock`, `useHomeWidgets`)
- `src/services/`: settings, routes, platform flags, uploads, errors (`platform.ts` is the only place that checks the OS)
- `src/widgets/`: Android home-screen widgets (see its README)
- `convex/`: schema and server functions (see `access.ts` for permissions, `limits.ts` for limits)

## Backend settings

Set in the Convex dashboard (Settings → Environment Variables):

- `CLEANUP_ENABLED`: set to `false` to pause the daily cleanup of old presence rows and conflict drafts (default: on).
- `USE_PARTIAL_UPDATE_SYSTEM`: set to `false` to turn off conflict drafts on whiteboards (last write wins). Use `EXPO_PUBLIC_USE_PARTIAL_UPDATE_SYSTEM` in `.env.local` for the app.
- Limits (boards per user, people per board, items and tasks per board) are constants in `convex/limits.ts`.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npm test
```

See `TODO.md` for planned work and `AGENTS.md` for coding rules.
