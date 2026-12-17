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

- `src/app/`: thin route screens (Expo Router)
- `src/components/`: UI per feature (`whiteboard/`, `tasks/`, `dashboard/`, `collab/`, ...)
- `src/hooks/`: data and behaviour hooks (`useNote`, `useItemActions`, `useGestures`, ...)
- `src/services/`: settings, routes, platform flags (`platform.ts` is the only place that checks the OS)
- `src/widgets/`: Android home-screen widgets (see its README)
- `convex/`: schema and server functions (see `access.ts` for permissions)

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
