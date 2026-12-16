# Android home-screen widgets

Built with `expo-widgets` (needs a development build or release build, NOT Expo Go).

Rules of the widget runtime (from the Expo docs):

- A component starting with `'widget'` runs in an isolated runtime: no hooks, no async, no imports,
  and it may not use anything declared outside the function. Declare colours/helpers INSIDE it.
- Only `@expo/ui/jetpack-compose` components are available (Box, Column, Row, Text, Spacer, ...).
- Data arrives only through props. The app pushes them with `Widget.updateSnapshot(props)`
  (see `hooks/useHomeWidgets.ts`), so a widget shows the data from the last time the app ran.

Widgets: `MemoBoardNote` (a chosen note), `MemoBoardTasks` (a chosen task board), `MemoBoardBoards`
(list of your boards). Names must match `app.json` → `expo-widgets` plugin → `widgets[].name`.
