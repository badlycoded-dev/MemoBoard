# MemoBoard – User Notes

MemoBoard has three kinds of boards: **Whiteboards** (free drawing and shapes), **Task boards** (columns of tasks) and **Notes** (a markdown page). Everything syncs live between your devices and the people you share with.

## Getting started
- Sign up or log in with email and password. Your session is remembered on the device.
- The dashboard lists all your boards. Use the **Create new** tiles (Whiteboard, Task board, Note) to make one.
- Search boards by name, and filter by **All / Mine / Shared with me** and by type.
- Tap the **⋮** on a board to rename, share, delete (owner) or leave (shared boards).
- Deleting a board needs a **press and hold** and removes it for everyone.
- If the connection drops, a banner appears. Wait for it to reconnect before editing.

## Whiteboards
- Draw with pens, and add shapes, text, hints, code snippets, links, emoji and files.
- Select an item to edit it (text, colors, border, text size, show file content).
- Undo only removes **your own** latest stroke, so collaborators never erase each other.
- Links and files can show their content on the board or stay as a small chip.

## Task boards
- **Progress** mode: To do / Doing / Done. Claiming a task moves it to Doing, finishing moves it to Done.
- **Multi-list** mode: 3–5 custom columns you can add, rename, color, reorder and delete.
- Tasks have a title, description, markdown content, importance and color.
- Every change is written to the task log with your name (set it in Task board settings).
- Deleted tasks go to the trash bin first. You can restore them, or delete forever.
- Each board can use its own style, or your default.

## Notes
- A note is one page of text written in markdown: headings, bold/italic, lists, task lists (tap a box to tick it), tables, quotes, code, links, images, video/audio, embeds and galleries.
- Everyone with access reads the rendered page. Editors and the owner press the **pencil** to edit and the **check** to finish. Viewers cannot edit.
- The editor has a formatting toolbar and a Write / Preview switch; the paperclip and gallery buttons attach files and media.
- Text is saved automatically a moment after you stop typing.
- While you edit, the note is locked for others, who see that you are editing. The lock frees itself after about 45 seconds of inactivity.

## Sharing
Open **Share & access** from the board menu (owner only).
- **Members only**: only invited people can open it.
- **Anyone with the link / Public**: signed-in people can **view** it (read-only).
- **Invite a person** by exact email, as Editor or Viewer. They accept or decline from the person icon on their dashboard.
- **Invite link**: choose a role and expiry (1 day, 7 days, never). The link is copied for you and can be revoked at any time.
- Roles: **Owner** (everything), **Editor** (change content), **Viewer** (read only).

## Working together
- While you edit an item it is **locked** for others, and they see who is editing. A lock frees itself after about 45 seconds without activity.
- If two people change the same whiteboard item at once, the later edit is saved as a **draft** instead of overwriting. Open **Your drafts** to apply or discard it. At most 5 drafts per whiteboard.

## Settings
- **Whiteboards**: header style, toolbar position/orientation, full toolbar, screen orientation, light/dark theme, accent color.
- **Task boards**: your name, default style, trash bin column.
- **Account**: name, photo, change password (other devices are signed out), sign out, delete account.
- Deleting your account suspends your boards for a limited time, then removes them.

## Tips
- Boards are online-only. Changes are not saved while offline.
- Use Viewer links for sharing with people who should not edit.

---
## For developers
- `USE_PARTIAL_UPDATE_SYSTEM` is in `.env.local` (default `true`). The current whiteboard code already uses partial patches (`objects.patch` with a base version and drafts); the flag is not wired to code yet.
- Expo only exposes `EXPO_PUBLIC_*` variables to the app. To make the flag readable on the client, rename it `EXPO_PUBLIC_USE_PARTIAL_UPDATE_SYSTEM`. For Convex use `npx convex env set`.
