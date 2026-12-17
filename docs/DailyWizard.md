# DailyWizard — Tool Context

Per-building **daily chore lists** plus that day's calendar events, as a tablet floor view. CropLabourWizard covers the big crop jobs; DailyWizard covers the small daily ones (watering, mixing fertilizer, scouting rooms, stocking paper towels, uniforms, glove holders…).

- **Planning (floor manager):** pick a building, unlock ✏️ edit mode with their PIN, then add, edit and reorder its daily tasks and write their steps ("🔒 Edit Mode and Floor Manager PINs").
- **Floor (staff, tablet):** open it from SitkaTools (a tab), pick the building or All Buildings, and work down the list.
- For any date (default today) it shows the building's tasks for that day, then that building's calendar events for the day (CropLabourWizard, CropProjection, EquipmentWizard, GeneralEvent).
- **🏢 In the building** at the top of the list: a badge scan signs people in to the building and out again, with their names and time in shown until they leave; still in at midnight, they're signed out at midnight for a floor manager to check ("🏢 In the building").
- Ticks save per day ("Check-offs — Saved Per Day"); **＋ Start task** on every row and a badge scan sign people in and out, logging their hours by themselves ("🪪 Sign-ins"); **🧰 Miscellaneous labour**, at the end of every building's list, takes hours on anything that isn't on it ("🧰 Miscellaneous labour"); **⏱ Log** records hours ("⏱ Hours"); past crop and equipment tasks stay under **⏰ Still open** until the floor manager signs them off ("⏰ Still open and ✅ Mark done"); **🌐 Language** switches the screen and the chore text ("🌐 Language").

## What It Reads and Writes

- **`_DailyWizard`:** only DailyWizard writes it (task lists, chore hours, check-offs, sign-ins, time in the building, timers left from before, adjustments), and SitkaTools when it files a floor manager's closing time on a forgotten sign-in (root `CLAUDE.md` → "Shared Database"). EmployeeWizard's Reports and Labour Log read the chore hours, sign-ins and time in the building.
- **Calendar events:** never created, edited, moved or deleted, and nothing is appended. On a crop or equipment event it writes only the floor fields `labour_map` ("⏱ Hours") and `completed` / `completedBy` ("✅ Mark done").
- **Reads:** events' `date`, `endDate`, `title`, `sourceTool`, `lotId`, `roomId`, `roomPhase`, `taskType`, `completed` / `completedBy`, `estStaff` / `estMinutes`; `rooms`, `buildings`, `lots` (attribution); `_EmployeeWizard.employees` (names for hours, `floorManager` for Mark done, `pin` for edit mode and deletions, `badge` for scans, `crew` for temp crews).
- No network calls (🗣️ Talk only opens a link). No browser storage of its own. Emoji data is embedded.

## Task Model

| Field | Type | Rules |
|---|---|---|
| `code` | 4 chars | Random from `abcdefghjkmnpqrstuvwxyz23456789`. **Unique across all buildings** (regenerate on collision), immutable. Shown as a monospace chip; names step pictures ("Step Pictures"). |
| `emoji` | string | One emoji from the picker. Default 📋. |
| `name` | string | Required. The English master. |
| `minutes` | int | Estimated duration. Min 5, step 5. |
| `staff` | int | Staff needed. Min 1. |
| `days` | int[] 0–6 | Weekdays, JS `getDay()` (`0`=Sun). Default all seven. |
| `monthDays` | int[] 1–31 | Extra days of the month (e.g. `[1, 15]`). Default `[]`. |
| `steps` | `{ text, translations? }[]` | Ordered instructions for the detail view. No picture data in the DB. |
| `translations` | object, optional | The name in other languages (`{ es: 'Regar las plantas' }`); see "🌐 Language". |
| `roomId` | string, optional | 🚪 One of this building's rooms: a **room chore** ("🚪 Room Chores"). Absent = a whole-building chore. |
| `dryTrim` | `'drying'` \| `'trimming'`, optional | 🍂 / ✂️ In a room designated **Dry/Trim**: a drying or a trimming chore ("🍂 Dry/Trim Rooms"). Absent = either. Ignored while the room isn't Dry/Trim. |

Task order is the **array order** (no sort field); moving a task rewrites its position.

### 🚪 Room Chores

- **What it means:** the Labour & Cost Wizard's Reports give a room chore's hours to the lots in that room on the day the hours were logged (where their grow log puts them; their schedule before it starts), split by their plants that day when lots share the room (the way a room's electricity is split). That share is the lot's own labour: its labour cost, cost per gram, crop Gantt and summary carry it. Whole-building chores, and room-chore hours on a day the room held no crop, stay shared over every crop harvested in the period. Root `CLAUDE.md` → "Total Cost per Gram"; `docs/REPORTS.md` §6.
- **DailyWizard writes only `task.roomId`.** It never works out the split or writes to lots; the hours entries are unchanged.
- **Editor:** **Room** — "— Whole building (no room) —", then the building's rooms (`id — name`). Saving with the first option removes `roomId`.
- **Shown as** a `🚪 {room}` chip on the task row, a line in the detail view's summary, and a note in the hours view.
- **Only while a lot is in the room** (user decision 2026-10-23): a room chore is listed only while some open lot's current room (`lots.<id>.currentRoom`) is that room, so "Water Grow 2" isn't asked for an empty Grow 2, and "Check the trim room" only while a lot is in it (`choreForEmptyRoom`, `choresToShow`).
  - A chore already ticked, with hours logged, someone signed in or a timer going that day stays listed. Whole-building chores, and chores whose room is gone, always show.
  - **🚪 Show N chores for empty rooms** under the list reveals them, dimmed (until DailyWizard closes; "Hide the chores for empty rooms" puts them away). All Buildings has the same button per building.
  - The status bar and the building's ✅ count leave them out. Edit mode lists every chore, so the floor manager can still edit or reorder them (and the tasks for other days, "Recurrence Rules").
  - It reads the lots' current room as it is now, for any date shown.
- **🍂 Dry/Trim rooms** (user request 2026-10-29): in a room designated **Dry/Trim** (SitkaTools' Room Manager), a chore is a **🍂 drying** chore, a **✂️ trimming** chore, or either (`dryTrim`). A drying chore is listed while a lot in the room is drying; a trimming chore once a lot in the room has moved from drying to trimming — its current daily log is its ✂️ trim log (the page's `lotTrimming`, the rule the lot dropdowns' ✂️ uses); either, while any lot is in the room. A lot in the room with no trim log yet is drying. Two lots at different stages show both kinds. The row and the detail view tag it `🍂 Drying` / `✂️ Trimming`; the rest is as for any room chore (kept when ticked or with hours, 🚪 Show to reveal, edit mode lists all). The editor's **Drying or trimming** choice shows only while the room picked is Dry/Trim; saving with another room drops it. A room no longer designated Dry/Trim makes them ordinary room chores again.
- **A room that's gone** (deleted, or moved to another building): the chip shows `🚪 ⚠️ {room}` and the editor lists it as "no longer in this building" until someone picks another. Reports treat the chore as whole-building.
- **Changing the room** re-attributes the chore's past hours too (Reports read the room from the task). A closed-out lot keeps the share saved in its summary.

### 🧰 Miscellaneous labour

A built-in row in every building's list (user decision 2026-10-25), for hours on anything that isn't on the list.

- **Where:** first, above the building's chores (user request 2026-10-30: it was after them), every day, in the building view and in each building's section of All Buildings, for every building in `DB.buildings` (one with no daily tasks too). Edit mode doesn't move, edit or delete it.
- **The row:** 🧰 and the name (translated: `UI_TEXT['Miscellaneous labour']`), a "📝 say what you did" chip, **⏱ Log** and **＋ Start task**, like a chore. No tick box (a spacer keeps it in line), no estimate, no detail view; it isn't in the ✅ count.
- **Not a task:** it isn't in `tasks`, so opening the DB changes nothing. Its hours and sign-ins save like a chore's under the code **`misc`** (`MISC_CODE`; task codes never hold an `i`, so it can't clash): `labour[<day>].misc`, a sign-in's `item: 'misc'`. A building with no entry yet gets a bare `{ tasks: [] }` when it first logs Misc hours.
- **A note is needed:** ⏱ Log asks "What were you doing? (needed)" and won't add the hours without it ("Say what you were doing"); ＋ Start task asks "What are you working on? (needed)" at sign-in, so signing out never stops to ask. Every other row has the box in ⏱ Log, optional ("⏱ Hours").
- **Elsewhere:** the Labour & Cost Wizard names it "🧰 Miscellaneous labour" (Reports, Labour Log) and counts its hours like a whole-building chore's: shared over the crops harvested in the period.

### Recurrence Rules

A task appears on a date when its weekday is in `days` **or** its day of month is in `monthDays`, and, for a room chore, a lot is in its room ("🚪 Room Chores"). Saving needs at least one weekday or one month-day.

- **✏️ Edit mode lists every task** the building has (user report 2026-10-30: a task saved for Thursdays only vanished from the list on any other day, so it couldn't be found to edit). One that doesn't run on the date shown is dimmed and dashed, with a **📅 Not today · Thu** chip (its days, `describeRecurrence`), and has no tick box, ⏱ Log or timer for that day (`makeTaskRow`'s `offDay`); it can still be opened, edited, deleted and moved with ▲ ▼ (which now swap neighbours in the whole list). Out of edit mode the list is the date's again.

### Labour Display

- Task rows show `👥 {staff}` and `⏱ {minutes}m`; the detail view adds `≈ N.N h labour` (`staff × minutes / 60`).
- Crop tasks (CropLabourWizard / CropProjection) show the same chips from `estStaff` / `estMinutes` when the event has them — the per-day figure, on each day of a multi-day task. Long times read as hours (`⏱ 8h`, `⏱ 1h 30m`). No estimate, no chips.

## Database Key — `_DailyWizard`

```json
"_DailyWizard": { "buildings": { "<buildingId>": {
  "tasks": [ { "code": "j234", "emoji": "💧", "name": "Water plants", "minutes": 30, "staff": 1,
               "days": [0,1,2,3,4,5,6], "monthDays": [], "translations": { "es": "Regar las plantas" },
               "steps": [ { "text": "Check drip lines…", "translations": { "es": "…" } } ] } ],
  "labour": { "2026-10-12": { "j234": [ { "id": "le_k3m9qa2xtd", "employee": "Kasia", "hours": 1.25,
               "initials": { "name": "Kasia", "strokes": [[0.2, 0.6, 0.3, 0.4]] }, "at": "<ISO>", "by": "B6" } ] } },
  "checks": { "2026-10-12": { "j234": { "at": "<ISO>", "by": "B6" }, "ev:<event id>": { "at": "<ISO>", "by": "B6" } } },
  "signIns": { "si_k3m9qa2xtd": { "item": "j234", "title": "💧 Water plants", "employee": "Kasia", "crewSize": 5, "since": "<ISO>", "by": "B6", "badge": "0417", "note": "…" } },
  "attendance": { "2026-10-12": { "at_p4k8wz2mxa": { "employee": "Kasia", "crewSize": 5, "in": "<ISO>", "out": "<ISO>", "badge": "0417", "by": "B6",
               "auto": "midnight", "checked": { "name": "Lee", "badge": "0102", "at": "<ISO>", "by": "B6", "was": "<ISO midnight>" } } } },
  "timers": { "j234": { "1": { "label": "KN", "ms": 0, "since": "<ISO>" }, "2": { "ms": 310000 } }, "ev:<event id>": { … } },
  "adjustments": [
    { "at": "<ISO>", "by": "B6", "date": "2026-10-12", "code": "j234", "entry": { "…": "the removed entry" }, "approvedBy": "Kasia" },
    { "at": "<ISO>", "by": "B6", "date": "2026-10-11", "eventId": "ev_…", "title": "…", "entry": { "…": "…" }, "approvedBy": "Kasia" },
    { "at": "<ISO>", "by": "B6", "date": "2026-10-12", "code": "k7m2", "deletedTask": { "…": "the deleted task" }, "approvedBy": "Kasia" },
    { "at": "<ISO>", "by": "office", "date": "…", "eventId": "ev_…", "title": "…", "reopened": { "…": "the sign-off" } }
  ]
} },
  "adjustments": [ { "…": "the office's removals of crop and equipment hours (same shape), saved in Main.json" } ] }
```

- **Labour entry** (chores here; crop and equipment tasks use the same shape in the event's `labour_map[<day>]`):
  - `id` — `le_` + 10 characters (`newLabourId()`). Office and building hours on an event merge entry by entry by it (root `CLAUDE.md` → "Split Database"). Entries without one get a content-derived id when SitkaTools opens the file.
  - `employee` (roster name, a 👥 temp crew's too), or `temp` (typed name) with optional `wage`.
  - `crewSize` (👥 temp crews only): how many were on it. `hours` are then person-hours (each person's time × the size), costed at the crew's rate per person.
  - `hours` (decimal); `initials` — a signature: drawn (`{ name, strokes }`, each stroke `[x0, y0, x1, y1, …]` with 3 decimals, simplified when the pen lifts — `FloorPin.slimStroke`, review H2 — so a set of initials is small) or 🪪 a badge scan (`{ name, badge: '<number>' }`, no strokes); `at` (ISO time logged); `by` (device: building id or `office`).
  - `scan: { in, out }` (ISO): the times of a badge sign-in it came from ("🪪 Sign-ins"). `closedBy: { name, strokes | badge, at, by }`: the floor manager who set its closing time (it was forgotten).
  - `note` (optional, up to 200 characters, spaces tidied): what they were doing, in their words. Always there on 🧰 Miscellaneous labour (`labour[<day>].misc`).
  - EmployeeWizard's own `labour_map` entries have no `initials` / `at` / `by`.
- **`adjustments`** is the record of removals and corrections: removed hours (`entry`, with the floor manager who approved it in `approvedBy`), deleted tasks (`deletedTask`) and office reopens of sign-offs after their day (`reopened`). Records without `entry` are skipped by the hours view and the Labour Log. Nothing reads it for totals.
  - It goes in the file the change is saved in: a building device's own building; for the office (crop and equipment tasks only, since it can't change a building's chores with split files) the top-level `_DailyWizard.adjustments` in Main.json — its removals of hours and its late reopens of sign-offs alike.
- Buildings are keyed by building id. An absent entry means no daily tasks. A building with no tasks gets a bare `{ tasks: [] }` the first time it needs one (a tick on one of its event rows, an office removal or reopen).
- The whole building entry saves in that building's `Building-<ID>.json` (root `CLAUDE.md` → "Split Database").
- **Orphans:** a `_DailyWizard` building missing from `DB.data.buildings` still appears in the selector with ⚠️ so its list can be reviewed and deleted. It is left out of All Buildings (and of the selector on a building device).

## Step Pictures

Pictures bind to steps by **filename only**; nothing is stored in the DB.

- **Name:** `pics/{code}_{n}.{ext}`, `n` = the step's 1-based position (`j234_1`, `j234_2`); `pics/` sits next to `SitkaTools.html` (`SitkaTools/pics/`; kept out of git, user decision 2026-10-27). A page opened from a local file on Android can't reach it, nor a picture right next to it (checked 2026-10-29, Chrome 133 on Android 16: opened from the Files app the page is a `content://…/document/<id>` address with no folder, and a typed `file://` path is refused): use the uploads there. 📁 Picture folder works in Chrome on Android (the same check: Android's folder picker, subfolders included); like every upload, it lasts until the tab closes or reloads. Probe `.png` → `.jpg` → `.webp`, first that loads wins.
- **Video:** `pics/{code}_{n}.mp4`, probed with a metadata-only `<video>`; plays with browser controls, `playsinline`, no autoplay. Picture shows first, then video. Neither → `🖼 j234_1.png / .mp4 not found`.
  - Use **H.264**; an undecodable video (e.g. HEVC) probes as missing. Keep files short (GitHub refuses > 100 MB; every tablet streams them).
- **Language versions:** a name prefixed with a language code (`es_j234_1.jpg`, `fr_j234_1.mp4`; codes as in "🌐 Language") is that language's version.
  - Lookup order: the language's version (uploaded, then `pics/`), then English (uploaded, then `pics/`). Picture and video are looked up separately. English never looks at prefixed files.
- **Loading:** plain `<img>` / `<video>` tags, which work on http and on `file://` (a PC's local file). Never `fetch()` — detect missing files with `Image()` + `onerror`, and show a muted chip with the expected filename.
- **🔄 Refresh images** re-probes every step (cache-busting query string; browsers cache failed loads), for the language on screen and English.
- **Positional:** reordering or deleting steps shifts which picture shows; rename files to remap.
- **Placement:** the page can't write into `pics/`. The manager copies files in by hand, then hits Refresh. Suggest ~1280 px JPGs to keep the repo lean.
- **📷 Take picture · 🎥 Take video · 🖼 Upload picture · 🎞 Upload video** (user requests 2026-10-29, 2026-11-11): in ✏️ edit mode every step has the four buttons.
  - **Take, on a laptop** (a device with a mouse, and `getUserMedia`): the webcam opens in DailyWizard (`openCam`, the `camAsk` dialog): a live view, then **📸 Snap** (the frame as the camera gives it), or **⏺ Record** with a running time and **⏹ Stop** (at most 5 minutes). Video is recorded as MP4 with H.264 (`CAM_VIDEO_TYPES`, as Chrome and Edge record it); a browser that can't says so ("use Chrome or Edge, or 🎞 Upload video") and opens nothing. A camera refused says so, with Upload to use instead; no microphone records the picture alone. Cancel, Esc, and DailyWizard closing let the camera go.
  - **Take, on a touch device** (a tablet): its camera app, as before (a file input with `accept="image/*"` / `"video/*"` and `capture="environment"`; `startCapture`).
  - **Upload**: a file picked (the same file input without `capture`).
  - What comes back shows on the step at once, in this window, like an upload (`uploadedPics` / `uploadedVids`, kept while SitkaTools is open; nothing goes in the database).
  - A picture is saved as a JPEG of at most 1280 px on its long side, the right way up (`captureJpeg`). A video is kept as it is: one this device can't play is flagged ("This device can't play this video. DailyWizard plays MP4 (H.264)…"), so is one that isn't `video/mp4`; its size shows ("keep training videos short").
  - A dialog names the file — `{code}_{n}.jpg` / `.mp4`, or, with a language other than English on screen and "This is the {language} version" ticked, `es_{code}_{n}`. A webcam capture has **↺ Retake** (off the step, and the webcam again).
  - **In 📁 folder mode, 💾 Save to Media** writes it straight into the database folder's **Media** folder (`Hub.folderSave`, made when missing), which OneDrive syncs to SharePoint, and removes the step's old versions there: the same name as another picture type (png would outrank the new jpg), or with leading zeros (`j234_02.jpg`), anywhere in Media, a building's subfolder included; the other language versions and steps stay. "✅ Saved Media/wat1_2.jpg — OneDrive takes it to SharePoint · replaced …". The other laptops get it with their next Media load (DailyWizard opening, or 🔄 Refresh images).
  - **Out of folder mode** (and beside 💾 Save to Media) the dialog says to put it in the database folder's **"Media"** folder on SharePoint (`MEDIA_FOLDER`; it was "Pictures and Videos", next to the database folder, until 2026-11-11). **📤 Save {file}** is a link: on a tablet it opens the share sheet (OneDrive → the folder; a cancelled share says so), on a PC it downloads, or takes right-click Save Link As…. Done or Esc closes it; the capture stays on its step. What it replaced there in this window is let go only then (ticking the language version puts it back).
- **📁 From the database folder** (user request 2026-11-11: laptops open the database in 📁 folder mode): the pictures and videos in the database folder's **Media** subfolder (any capitals; its own subfolders too, e.g. one per building) load by themselves, as 📁 Picture folder would pick them (`loadFolderMedia`, through `Hub.folderFiles`): when DailyWizard opens, when a database folder opens while it's open, and with 🔄 Refresh images. They're read from the folder each time: a file already loaded and unchanged (name, size, time) keeps its link and nothing is said; otherwise "📁 Media folder — pictures: N, videos: M", with the names that fit no task and the files skipped. Out of folder mode nothing is read; the pickers below work as before.
- **Uploading** (for a copy not next to its `pics/`, e.g. the online one), for every building at once from the **main screen** (the status bar's **📁 Picture folder** and **🖼 Picture files**, with a count "🖼 N pictures · M videos (this window)"), or from a task's steps view (**📁 Upload image pack** / **🖼 Upload images / videos**). Both use the same two pickers (`packInput`, `imagesInput`):
  - a folder (`webkitdirectory`; Chrome for Android picks folders from version 143) — keep one folder per building and pick each in turn, since task codes are unique across buildings;
  - or files, several at once (the fallback where a folder can't be picked).
  - Only the file name counts: `{code}_{n}.png|jpg|jpeg|webp` or `.mp4`, optional language prefix. Subfolders and leading zeros (`j234_01.jpg`) are fine. Within one pick png beats jpg beats webp; a later pick replaces an earlier file for the same step.
  - Held as object URLs in `uploadedPics` / `uploadedVids`, kept by SitkaTools while it stays open (`DailyWizardKept`: closing DailyWizard keeps them, user request 2026-10-27; never stored or sent); they win over `pics/` (`stepMediaSrc`). A reload of SitkaTools needs the pack picked again.
  - A toast reports how many loaded, names that don't fit, and codes that match no task; a note in the steps view counts those in use.

## Calendar Event Attribution (Building Resolution)

Events show on every day of `[date, endDate]`. `buildingForEvent(ev)` resolves an event's building:

1. `ev.roomId` in `DB.rooms` → that room's `buildingId` (CropProjection and EquipmentWizard events).
2. `ev.lotId` in `DB.lots` → the lot's room for this task, by name, then its `buildingId`:
   - `ev.roomPhase` first (`clwRoomPhase`; CropLabourWizard writes it on every task, user decision 2026-10-25): `cloning` → `cloningRoom`, `veg` → `vegRoom`, `flower` → `destRoom`, `dry` → `dryRoom`, `trim` → `trimRoom` (else `dryRoom`), either falling back to `destRoom` (`clwPhaseRoomName`);
   - an event without one (generated before): `CLW_CLONE_ROOM_TYPES` (`clone_cut_prep`, `clone_room_clean`) → cloning; `CLW_VEG_ROOM_TYPES` (`planting`, `ipm_spray_veg_early`, `topping`, `order_ipm`, `veg_room_clean`) → veg; `trim`, `trim_room_prep`, `machine_trim` → trim; `dry_room_clean` → dry; everything else (transplant onward, unknown types) → flower;
   - if that room doesn't resolve but the lot has exactly one distinct room across the three fields, use it.
3. A room-id prefix at the start of the title (`🧼 B66DG2-Strain#123, …`, `💡 B66DG2#123, …`), only if it is a real room in `DB.rooms` — covers events whose lot was deleted.
4. Otherwise `null`.

- An event shows under exactly one building; a lot spanning buildings is split per task.
- Unattributable events (no lot/room, unresolvable, or a room with no building) never show in a single-building view. All Buildings collects them in a muted **📌 Unassigned / General** section at the bottom.

## Check-offs — Saved Per Day

- **Where:** `_DailyWizard.buildings[<id>].checks[<YYYY-MM-DD>][<item>] = { at, by }`. `item` is the task `code` or `ev:<event id>`; `at` is the ISO tick time, `by` the device (building id or `office`).
- One tap by anyone, no signature. Untick deletes the record (empty days and maps are tidied). Both call `notifySitkaTools()`.
- Ticks are per day: each new day starts blank.
- On a crop or equipment row a tick means today's part is done; it never changes `completed` — ✅ Mark done finishes the task.
- An event with no building (📌 Unassigned / General) has no file, so its tick stays in the page only (`sessionChecks`).
- Ticked rows stay in place, with an accent check, muted text and a struck-through name.
- Progress: `✅ done/total` in the status bar; `done/total` per section header in All Buildings.

## 🏢 In the building

User request 2026-12-17: who is in the building, and for how long, with their time in the building counted as labour even when it's on no task.

- **At the top of the list** (above 🧰 Miscellaneous labour, in each building's section in All Buildings): "🏢 In {building} now · N", **＋ Sign in to the building**, then a chip for everyone in (`Kasia · 3:42:10`, `👥 Crew A × 5 · …`, ticking), then "Signed out today:" with each stay (`Kasia 7:02 AM–4:31 PM · 9h 29m`), then the 🌙 midnight sign-outs waiting for a check. On another day it reads "🏢 In {building} on {day}", read only (no ＋ and no chips), with each stay and "🌙 checked by …". ＋ and the chips show only where ＋ Start task does (`timersShown`: today, a building this device can change).
- **Signing in:** a badge scanned on the list, when the person is on no task and not in yet, signs them in to the building this device is (its own; on a single file or the office, the building on screen; "Pick your building first" in All Buildings). ＋ Sign in to the building does the same from a dialog; a 👥 temp crew's badge asks how many, as ＋ Start task does. **＋ Start task signs them in to the building too** when they aren't in yet ("… signed in to {building} too"). Signing in at one building signs them out of another this device changes.
- **Signing out:** a scan of someone in and on no task asks "Sign {who} out of {building}?" (in since, time so far) and signs them out by itself after 5 s, as a task sign-out does; tapping their chip waits for their own badge. Someone on a task gets the task's sign-out dialog with **🏢 Sign out of the building** beside it, which signs them out of both. **Leaving the building signs them out of their task** in that building first (its hours logged, to the minute). In and out under a minute apart is dropped ("not kept").
- **🌙 Still in at midnight** (forgot to sign out at 4:30, or worked late): a stay from an earlier day still open is signed out at that day's midnight (`out` = midnight, `auto: 'midnight'`) as DailyWizard opens or the day rolls over, on the building's own device only (`canEditBuilding`), and the change is saved. Overtime is kept as worked: nothing caps the day before midnight. **Still working after midnight:** before 4 AM, a scan of someone signed out at midnight by itself (not checked yet, not in today) signs them out of yesterday's stay at the scan's time and drops its 🌙 flag, instead of signing them in again (`leaveAfterMidnight`). It's listed under the bar ("🌙 Signed out at midnight — a floor manager checks the time they left") until a floor manager checks it: **✓ Midnight is right**, or a time and **Save this time** (the time on that day; not before they signed in, not after midnight), each with their PIN or badge (`FloorPin.ask`). That writes `checked: { name, badge?, at, by, was? }`; with a time, `out` moves to it and `was` keeps the midnight it replaced. The Labour & Cost Wizard's 📜 Labour Log flags the unchecked ones.
- **Where they're kept:** `_DailyWizard.buildings[<id>].attendance[<day signed in>][<at_…>] = { employee, crewSize?, in, out?, badge, by, auto?, checked? }`, saved in the building's own file with the rest of its list. A task sign-in is separate (`signIns`) and unchanged.
- **The hours** (`docs/REPORTS.md` → "In the building"): for each person and day, their time in the building less the hours they logged on anything that day is shared labour, spread like a whole-building chore over the grams shipped. Nothing is taken from the roster's scheduled days, so a no-show costs nothing and extra time counts.

## 🪪 Sign-ins

User decision 2026-10-28: a badge scan replaced the four ⏲ timers. Each employee and 👥 temp crew can have a badge, made and printed in the Labour & Cost Wizard (`docs/EmployeeWizard.md` → "🪪 Badges and 👥 Temp Crews"), and a barcode scanner on the tablet reads it.

- **On every row that has ⏱ Log** (chores, 🧰 Miscellaneous labour, crop and equipment tasks under Scheduled today and Still open), a second line inside the row: **＋ Start task**, then a chip for everyone signed in to it (`Kasia · 42:10`, `👥 Crew A × 5 · 42:10`; accent border). Shown only while the date on screen is today, and only for buildings the device can change (`timersShown` = today and `canEditBuilding`). Other days, other buildings on a building device, projections, general events and Upcoming rows get none. Tapping it never opens the detail view.
- **＋ Start task** opens "🪪 Scan your badge to start this task". The scan signs them in:
  - a 👥 temp crew's badge first asks "How many on {crew} today?" (− / + and the number), filled in with that crew's last size today (`lastCrewSize`);
  - 🧰 Miscellaneous labour asks "What are you working on? (needed)";
  - someone already on this task is asked whether to sign out instead (no countdown);
  - a badge not recognized, or replaced, says so (and points to ⏱ Log); Cancel signs nobody in.
- **One task at a time:** signing in to another task signs them out of the one they were on in this building first (its hours logged, "Kasia: 💧 Water plants 1h 5m logged — now on 🔎 Scout rooms"). They can sign back in to the first one later. A sign-in shown at another building (as this device last opened its file, which it can't change) gets a note only; the Labour Log flags any overlap.
- **Signing out — a scan anywhere:** with the list on screen and no dialog open, a scan of someone signed in asks "Sign {who} out of this task?" (when they signed in, the time so far) with **⏹ Sign out** and **Stay signed in**, and signs them out by itself after 5 s (`SCAN_AUTO_S`). Tapping a chip waits for that person's own badge ("Scan {who}'s badge to sign out"; someone else's is refused). A scan of someone signed in to no task signs them in to the building, or out of it when they're in ("🏢 In the building").
- **The hours:** signing out logs an ordinary hours entry (`closeSignIn`) where ⏱ Log would put it — the chore's `labour[<day>][<code>]` or the event's `labour_map[<day>]` — on the day they signed in, **to the minute** (`Math.round`), signed with the badge (`initials: { name, badge }`) and with `scan: { in, out }`. A crew's are person-hours with `crewSize`. In and out under a minute apart logs nothing ("Under a minute — nothing logged").
- **⏰ Forgotten:** a sign-in from an earlier day, or running 16 hours or more (`signInForgotten`). Its chip turns amber ("⏰ since Mon 3:00 p.m. · forgot to sign out") and stops counting. Their own badge can't close it: a scan says a floor manager sets the closing time in the Labour & Cost Wizard (📜 Labour Log → ⏰ Still signed in, `docs/EmployeeWizard.md`). They can still start another task; the forgotten one stays. A row with a sign-in stays listed (`choreForEmptyRoom`).
- **Never dropped silently:** a sign-in whose task was deleted closes into 🧰 Miscellaneous labour, its note naming the task ("Task removed: …").
- **Where they're kept:** `_DailyWizard.buildings[<id>].signIns[<si_…>] = { item, title, employee, crewSize?, since, by, badge, note? }` (`item`: a chore's code, `misc` or `ev:<event id>`). Saved in the building's own file, so a sign-in survives a reload or a sleeping tablet. Start and sign-out call `notifySitkaTools()`.
- **✅ Mark done** with people still signed in asks whether to sign them out now ("Kasia is still signed in to this task. Sign them out now?"); OK logs their hours.

### Scanning

- **A scan** is the scanner typing 16 digits in a burst, each within 100 ms of the last (`BadgeScan.GAP_MS`), then Enter or Tab. Nobody types that fast, so typing by hand is never taken for one. The shared `BadgeScan` snippet (with `FloorPin`, the same in the Labour & Cost Wizard) listens on the tool's document (capture phase, only while it's open) and hands each scan to the newest handler: the dialog on top (the scan dialog, ⏱ Log, ✅ Mark done, the floor manager dialog), else the list (signing out).
- The Enter or Tab is swallowed (no button pressed, no focus moved); digits outside a text box are swallowed too (a scan can't pick an option in a focused list); a scan that went into a text box (a PIN, a note, a date) is taken back out of it.
- **Checking a badge:** `FloorPin.verifyBadge(code)` looks up its 4-digit number on the roster and checks the 12 secret digits against the salted hash; a replaced badge says so. A badge made or replaced at the office reaches a tablet when it reopens the files (like PINs).
- **Setting up the scanner:** USB or Bluetooth keyboard (HID) mode, US English keyboard, Enter after each scan (most Nuten scanners ship this way; their manual has the setup barcodes). On Android a Bluetooth scanner counts as a physical keyboard, which hides the on-screen keyboard: turn on "Show on-screen keyboard while physical keyboard is active" (Settings → Keyboard, or Gboard's settings) so notes can still be typed.

### ⏲ Timers left from before

- No timer can be started any more. One that was in use (`_DailyWizard.buildings[<id>].timers[<item>][<1–4>] = { label?, ms, since? }`) stays on its row as a grey chip after ＋ Start task — running from `since`, or paused — with **✕** to clear it (asks first when it has time on it), until it's cleared.
- **In ⏱ Log** (today only, while the row has one): **Time from a timer** lists them with label, time and what they'd log (`→ 25m`), plus **None — type the time**. Picking one fills Hours and Minutes with its time rounded to the **nearest 5 minutes, at least 5** (`timerLogMinutes`), without pausing or clearing it.
- **Tidy:** every timer change drops empty slots and the timers of chores that were deleted and of events that are gone, or done with their last day past.

## ⏱ Hours

Each entry is the person's name, the hours and minutes they type (or fill from a timer left from before), and their own drawn initials — or their 🪪 badge. Signing out with a badge logs hours by itself ("🪪 Sign-ins"); ⏱ Log is for anyone without one, temps, and corrections.

- **The button:** on every daily-task row and every CropLabourWizard / EquipmentWizard row (Scheduled today and Still open) whose building is known. Projections, general events and Upcoming rows get none. It reads `⏱ Log`, or the selected day's total (`⏱ 1h 15m`, accent colour). Disabled for future dates; tapping it never opens the detail view.
- **The hours view** (full-screen overlay):
  - the row's entries for that day: name, hours, initials thumbnail, time logged. Labour & Cost Wizard entries say they were entered there, and by which floor manager, with that floor manager's initials (`enteredBy`). An entry later changed in its Tasks tab keeps `signedHours` / `editedAt` / `editedBy` / `editedSignoff`, and the view shows what it was signed for and who approved the change;
  - the day's total against the estimate (chore: staff × minutes; crop task: `estStaff` × `estMinutes`); a room chore adds "🚪 {room}: hours count toward the lots in this room";
  - the form: **Who** (roster names, 👥 temp crews marked, plus "Someone else (not on the roster)…" with a name box and optional **hourly wage** for temps), for a crew **How many were on the crew?** (the hours typed are each person's), **Time from a timer** (today, a timer left from before), **Hours**, **Minutes**, **Note** ("Note (optional) — what you were doing"; on 🧰 Miscellaneous labour "What were you doing? (needed)"), **initials pad**. Entries show their note (📝) under the name, a crew's size and each person's time, and 🪪 and the badge number for an entry signed with a badge (a sign-in's in and out times on the line below).
  - **🪪 A badge scanned here** sets Who to that person or crew and signs the entry instead of the initials pad ("🪪 Badge #0417 scanned — Kasia signs with it"; **Draw initials instead** goes back to the pad). A crew's size is filled in with today's.
- **Add hours** needs a name, more than 0 and at most 16 hours, at least one stroke (or the badge of whoever is picked), a crew's size, and on 🧰 Miscellaneous labour a note.
- **Where they go:** chores → `_DailyWizard.buildings[<id>].labour[<day>][<code>]`. Crop or equipment task → the event's `labour_map[<day>]`, the same field EmployeeWizard's Tasks tab edits (it marks these "✍️ signed"), CropLabourWizard and EquipmentWizard carry over, and the Reports read. A building device saves it in its own file as an overlay.
- **Removing** needs a floor manager's PIN or badge on every device ("🔒 Edit Mode and Floor Manager PINs"): ✕ on any entry in a building the device may change, anyone's and any day's, including Labour & Cost Wizard ones. The entry leaves the hours and goes in `adjustments` with `approvedBy` (and `approvedWith: 'badge'` when a badge approved it); the hours view shows it struck through ("removed …, approved by …").
- **Live updates:** an open hours view re-renders its list on `sitkaGit_db` / `sitkaGit_db_update`, leaving the form and the initials being drawn alone.
- **A tablet that sleeps:** DailyWizard lives in SitkaTools' page, so there's one tab; if Android discards it, SitkaTools restores the session on reload with DailyWizard open again (root `CLAUDE.md` → "Working Copy").
- **Elsewhere:** EmployeeWizard's 📜 Labour Log lists every entry (office: all buildings; building device: its own), with a room chore's room and the lots its hours went to that day. Its Reports read chore hours (`rptChoreLabour`) and `labour_map`. A temp's typed wage is used for cost; a temp with no wage counts in hours only, and a crop with such hours is left out of $ figures (the missing-wage rule).

## 🔒 Edit Mode and Floor Manager PINs

Each floor manager has their own PIN, set by the office in the Labour & Cost Wizard's employee editor (`docs/EmployeeWizard.md`) and kept in Main.json only as a salted SHA-256 hash (`_EmployeeWizard.employees[name].pin = { salt, hash, setAt }`). The `FloorPin` snippet (checking a PIN and the PIN dialog) is the same in DailyWizard and the Labour & Cost Wizard. It uses Web Crypto, or its own small SHA-256 where a page has no Web Crypto.

- **The PIN dialog:** pick a floor manager (only those ticked Floor manager with a PIN; preselected when there's one) and type the PIN. A wrong PIN says so; after 5 wrong in a row, even the right one waits a minute. With no PIN set anywhere it says the office sets them, with only Close.
  - `FloorPin.ask(why, { initials: true })` adds an initials pad ("✍️ Floor manager sign-off") and resolves `{ name, initials: { name, strokes } }`. The Labour & Cost Wizard uses it when hours are added or changed in its Tasks tab and for closing times; DailyWizard doesn't use it yet.
  - **🪪 A floor manager's badge** (user decision 2026-10-28) stands in for both the PIN and the initials wherever the dialog is asked: "🪪 Scan your badge — or pick your name and type your PIN". A scan resolves at once as `{ name, badge }` (with initials: `initials: { name, badge }`). Someone else's badge is refused ("Only a floor manager can approve this — {name} isn't one"); a badge not recognized or replaced counts toward the 5-wrong wait. `FloorPin.managers()` lists floor managers with a PIN or a badge; the name list next to the PIN box only those with a PIN (`pinManagers`).
- **✏️ Edit mode** (`EditMode`, `canEditTasks(bid)` = `canEditBuilding(bid)` and edit mode on): needed to add, edit, reorder and delete tasks, and to write, move or delete steps and translations. Every entry point checks it (`openTaskEditor`, `saveTaskFromEditor`, `moveTask`, step edits, `deleteCurrentTask`), not just the buttons.
  - **✏️ Edit tasks** asks for the PIN. Then the bar shows "✏️ Editing as {name}", the footer **✅ Done editing** (left of Close Tool) and **+ Add Task** (right; user request 2026-10-29, like the other tools' footer actions), the rows show ▲ ▼, and the detail view shows Edit Task, Delete Task and step editing. + Add Task shows only for a building this device may change; ✅ Done editing whenever editing is unlocked (All Buildings and a view-only building too).
  - It ends with ✅ Done editing, or after 10 minutes without an edit (checked every 15 s; never while the task editor is open or a step is being typed). It lasts until DailyWizard closes and is never stored.
- **Deletions ask every time:** removing an hours entry, and deleting a whole task even in edit mode. Each goes in `adjustments` with `approvedBy` (see "Database Key"). Deleting a step in edit mode needs no extra PIN.
- **Applies on every device**, the office included. Ticks, ⏱ Log and sign-ins need no PIN; ✅ Mark done takes the floor manager's PIN with their initials, or their badge (below).
- **Limits:** a PIN or a badge slows people down but can't stop someone with the files or the browser's developer tools; the signatures and the records are the real control. A badge is a card anyone holding it can scan: a lost one is replaced in the Labour & Cost Wizard. A PIN or badge set or changed at the office reaches a tablet when it reopens the files.

## ⏰ Still open and ✅ Mark done

### ⏰ Still open

`appendStillOpenSection`, between the daily tasks and Scheduled today, in a single building's view and in each building's section of All Buildings.

- Lists the building's (`buildingForEvent`) CropLabourWizard and EquipmentWizard events that have an `id`, whose last day (`endDate || date`) is before the selected date, and that aren't `completed`. Never projections or general events.
- Oldest first, each with a `due Mon 12 Oct · 1 day overdue` chip and a warning-coloured left edge. The 10 oldest show (`OPEN_SHOWN`); **+ N more** unfolds the rest for the session.
- No check-off box; has **⏱ Log** and **✍️ Mark done**.
- Hours logged here go on the **selected day** (`labour_map[<selected day>]`), outside the task's dates — EmployeeWizard's "+ Add day" convention, so every total counts them. The estimate shown is still per day.

### ✅ Mark done

- **The button** (`makeDoneButton`): on every crop and equipment row whose building is known (Still open, and Scheduled today in both views). Reads **✍️ Mark done**, or **✅ Done** once completed (tooltip names who signed). Disabled for future dates.
- **The view:** the task, its building and due dates; **Floor manager** — roster employees with `floorManager` ticked in EmployeeWizard **and a PIN** (`FloorPin.pinManagers()`; with no floor manager with a PIN or badge, a note says the office sets them and the button is off); the floor manager's **initials pad**; their **PIN**. **🪪 A floor manager's badge scanned** here signs it off at once, with no PIN or initials (`completedBy.initials = { name, badge }`); someone else's is refused. Its **✅ Mark done** needs a name, at least one stroke and that floor manager's PIN (user decision 2026-10-25, review Q5: `FloorPin.check`, with FloorPin's one-minute wait after 5 wrong PINs; one check at a time), then sets `completed: true` and `completedBy` on the task as it is after the check, and `notifySitkaTools()`.
- **`completedBy`** = `{ name, initials: { name, strokes } | { name, badge }, at, by, day }` — the floor manager, their initials (PaperWizard stroke format) or badge, ISO time, device, and the day the view was on.
  - A floor field: a building device saves it in its own file (root `CLAUDE.md` → "Split Database"). CropLabourWizard and EquipmentWizard carry it over on regeneration. SitkaTools' event panel shows "Completed — signed off by …".
  - Unticking Completed in SitkaTools or reopening in EmployeeWizard's Tasks tab deletes it. Ticking Completed there asks for no signature; such tasks show as done but not signed.
- **Reopen** (Mark done view of a done task): a building device may reopen its own sign-off, on the day it was made; the office may reopen any. It clears `completed` and `completedBy`. An office reopen after the sign-off's day is kept in `adjustments` as `{ at, by, date, eventId, title, reopened }`.

## 🌐 Language

Translations cover daily chores only, not crop or equipment task names; the screen's own text translates too.

- **The picker** is the first header control: English, Français, Español, Tiếng Việt, 中文（简体）, each in its own language. Opens in English; the choice lasts while SitkaTools stays open, closing DailyWizard included (`DailyWizardKept`, user request 2026-10-27), and is never stored. It sets `lang` on DailyWizard's own root, not the page's.
- **English is the master.** `name` and step `text` stay English, and other tools read only those. Translations sit beside them and only change what DailyWizard shows: `task.translations[<lang>]`, `step.translations[<lang>]`, codes `fr`, `es`, `vi`, `zh`. An empty translation is removed, and an empty map with it. They save with the task list in the building's file.
- **Missing translations:**
  - a name shows the English with a small dashed **EN** tag ("Not translated yet — showing English");
  - a step shows **blank**, so the floor only ever reads a real translation. Its number, picture and ▲ ▼ 🗑 stay; the dashed empty line is where you tap to paste one;
  - pictures and videos fall back to the English file ("Step Pictures").
- **Writing them** (pick the language first):
  - Add / Edit Task shows **Name (<language>)** (blank = English); the first field becomes "Name in English", still required.
  - In the detail view, tapping a step edits its translation, with the English shown under the box. Clearing makes it blank again. ▲ ▼ 🗑 act on the step in every language.
  - **+ Add Step** is off outside English: write steps in English first.
  - A step being typed when the language changes is saved in the language it was started in.
- **Screen text** comes from `UI_TEXT` (end of the script), keyed by the English text with `fr` / `es` / `vi` / `zh` beside it; `T(english, vars)` looks it up and fills `{placeholders}`. Missing strings show in English. Dates, weekdays and times follow the language (`toLocaleDateString`; `1 h 30 min`, `1小时30分钟`). English output must stay unchanged.
- **🗣️ Talk:** header button beside the picker, shown only outside English. Opens `https://translate.google.com/?sl=en&tl=<fr|es|vi|zh-CN>&op=translate` in a window of its own over DailyWizard, the same size (a tab on phones and tablets, or the Translate app), with no link back to DailyWizard (`opener` cleared). Closing it, or Back on a tablet, comes back to DailyWizard as it was. Tapping Talk again brings that window forward, switched to the language on screen; a closed one is opened afresh. Blocked pop-ups get a toast. A toast says to tap **Conversation**, which a link can't open by itself. It needs internet, and speech goes to Google; DailyWizard itself sends nothing. An in-page voice translator is deferred (ROADMAP → Phase 2, "Voice translator").
- **Stays English:** crop and equipment titles, building / room / staff names, task codes, emoji search keywords (the placeholder says so), the lost-link cover.
- Translations weren't written by native speakers: have each checked on the floor and fix `UI_TEXT`.
- **Adding a language:** add it to `LANGS` (code, own name, date locale) and a column to every `UI_TEXT` entry.

## SitkaTools Link

- **Where its code is:** in `SitkaTools/SitkaTools.html`, under the `═══ TOOL DailyWizard` markers (root `CLAUDE.md` → "Tool Overlays"). It opens over SitkaTools, one tool at a time, and starts afresh each time.

The database comes and goes as for every tool (root `CLAUDE.md` → "Tool Overlays"); on every device, tablets included, it opens over SitkaTools.

- `notifySitkaTools()` after every task or step change, every hours entry added or removed, every tick or untick, every Mark done or reopen, every sign-in and sign-out, and every timer cleared.
- **Live `sitkaGit_db_update`:** refresh the selector, status bar and list without disturbing ticks or an open editor. An open task detail view refreshes too, except while a step is being typed: it refreshes when the edit ends, and the edit is written into the fresh DB. Step buttons (▲ ▼ 🗑, + Add Step) look their task up again by building + code when tapped; if it is gone they only re-render (the view closes).

## UI

Follows the root `CLAUDE.md` UI Standards. Order: header → status bar → **✏️ Edit tasks**, or in edit mode "✏️ Editing as {name}" (single building only) → 🏢 In the building → 🧰 Miscellaneous labour → daily task rows → ⏰ Still open → **Scheduled today** → **Upcoming** → footer (in edit mode **✅ Done editing** · Close Tool · **+ Add Task**).

### Header

- `📋 DailyWizard`, then **🌐 Language**, **Building**, and the date.
- **Building:** `— All Buildings —`, then every `DB.data.buildings` entry (`{id} — {name}`), then orphans with ⚠️. On a building device see "Other Buildings on a Building Device".
- **Date** (`<input type="date">`): defaults to today and follows today while it still shows the date it set itself, so a tablet left overnight moves on (checked on focus, when the tab is shown, and each minute — `rollToToday`). A hand-picked date is left alone. A tick, ⏱ Log or ✍️ Mark done made past midnight before that check ran rolls the list over first ("It's a new day — here's today's list", `newDayPending`), so nothing lands on yesterday (review H3). A step being typed is saved to the step that still says what it said, even if a live update reordered the steps (review H4); saving a task deleted elsewhere says so and saves nothing (review H5).

### Status Bar

`🏢 3 buildings · 📝 12 tasks today · ✅ 4/12 done`; `.loaded` border once a DB is present. In All Buildings the task count is the total across buildings, events excluded. On the right: **📁 Picture folder** and **🖼 Picture files** ("Step Pictures").

### Task Rows

Left to right: **checkbox** (≥ 48×48 px touch target, ~32 px box; toggles the tick only) · emoji (~1.5 rem) · name (tapping the row elsewhere opens the detail view) · code chip · 🚪 room chip (room chores) · labour chips · **⏱ Log** · **▲ ▼** (single building, edit mode only; disabled at the ends of the shown list; swaps with the shown neighbour, so tasks not running that day keep their places).

Event rows: same without code chip and moves; emoji from the title; labour chips only on crop tasks with an estimate ("Labour Display").

Below them, inside the row, **＋ Start task** and the signed-in chips ("🪪 Sign-ins"), wrapping onto more lines as needed. Tapping them never opens the detail view.

### Upcoming

**Upcoming (N)**: the next **5** events starting after the selected date — that building's in single-building mode, all (including unassigned) in All Buildings. Skips events already in Scheduled today; multi-day events dedupe by `sourceTool + lotId/roomId + title`. Ordered by start date, then title. Read-only rows (no checkbox) with a date chip (`Fri 25 Sep`). Omitted when empty.

### All Buildings View

- One section per building, in `DB.data.buildings` order: header with name and `done/total`, its task rows, its ⏰ Still open, its Scheduled today.
- A building with no tasks that day shows "No daily tasks for this date." (its events still show).
- Then 📌 Unassigned / General, then one Upcoming list for all buildings.
- No Add Task or move controls.

### Other Buildings on a Building Device (view only)

A building device opens on its own building and stays there until someone picks another (`pickedBuilding`), also through live DB updates. It can look at any building and at All Buildings but changes only its own.

- **The rule:** `canEditBuilding(bid)` — a building's own data (its list, ticks, chore hours, timers) is changed by the device's own building, and on the office only with a single-file DB. With split files the office views every building's list without changing it (user decision 2026-10-25: only a building's own device saves its file — "👀 {building}'s daily list is view only on the office — open SitkaTools as {building} to change it…"; the selector says `· 👀 daily list view only`).
- **Crop and equipment tasks** are the calendar events', which live in Main: `canWorkEvents(bid)` lets the office log and remove their hours and ✍️ Mark done on every building, and a building device on its own (`canLogOn(ctx)` picks the rule for an hours row). The entry points check it too (`setChecked`, `openHours`, `openDone`, `openTaskEditor`, step and task moves and deletes), not just the buttons. Changing tasks also needs edit mode (`canEditTasks`, "🔒 Edit Mode and Floor Manager PINs").
- In the selector, other buildings are marked `· 👀 view only`; orphans are left out.
- **Another building:** a note **👀 Viewing {building} — view only** with **Back to {own building}**; no + Add Task or ▲ ▼. Ticks show but can't change; ⏱ Log shows the total but doesn't open; Mark done / ✅ Done don't open. Still open, Scheduled today and Upcoming all show.
- **Its detail view:** steps, pictures and videos (any language, uploaded too) to read; no Edit Task, Delete Task, ▲ ▼ 🗑, + Add Step or step editing.
- **All Buildings:** a note **👀 All buildings — only {building} can be changed here**; the own building's rows work, the other sections are marked 👀.

### Task Detail View

Full-screen overlay:

- Header: large emoji + name, code chip, ← back.
- Summary: labour (`👥 staff · ⏱ minutes · ≈ N.N h labour`), the room (room chores), and recurrence in plain words ("Every day", "Mon, Wed, Fri", "1st & 15th of each month", combined with "and").
- **Steps:** ordered; tap to edit inline; + Add Step, delete, ▲ ▼. Each shows its picture / video or the not-found chip ("Step Pictures"); **🔄 Refresh images** and the upload buttons sit at the top.
- Footer (edit mode only): **Edit Task** (editor pre-filled), **Delete Task** (floor manager PIN again, then `notifySitkaTools()`). Out of edit mode the summary says "🔒 To change this task, tap ✏️ Edit tasks on the list (floor manager PIN)", and steps can't be tapped, moved, deleted or added.

### Task Editor (Add / Edit)

- Emoji picker; **Name** (required); **Estimated time** (min 5, step 5); **Staff required** (min 1); **Room** (optional, "🚪 Room Chores"); **Drying or trimming** (a Dry/Trim room only: either, 🍂 drying, ✂️ trimming).
- **Weekdays:** seven pill toggles Mon → Sun (values `1,2,3,4,5,6,0`), all on by default.
- **Also on day(s) of month:** comma list of 1–31, validated and deduplicated on save; preset chips `1st & 15th`, `1st only`, `Clear`.
- **Save** validates: name, at least one weekday or month-day, minutes ≥ 5, staff ≥ 1. New tasks get a fresh unique `code` and are appended.

### Emoji Picker

Full picker, all inline (no library, no network), the same in GeneralEvent and CropLabourWizard's recipe editor (`EmojiKit`, SitkaTools' page-wide snippet: the emoji, the drawable check and the picker's search, tabs and grid; each tool keeps its own markup and styles): the current-emoji button opens a panel with a keyword **search** (English), category tabs in Unicode's groups (Smileys · People · Animals & Nature · Food & Drink · Travel & Places · Activities · Objects · Symbols · Flags) and a scrollable grid. Picking one fills the field and closes the panel.

- **Every emoji** (user request 2026-10-28): all 1,923 in Unicode 18.0 (`emoji-test.txt`, fully-qualified), without the skin-tone variants, embedded as `EmojiKit.CATEGORIES` (`[emoji, 'name|search words']`; DailyWizard's `EMOJI_CATEGORIES`). The tooltip is the Unicode name; search matches the name and CLDR's English keywords, plus the picker's earlier keywords (gloves, stock…) and grow words for the phase emoji (🌱 clone, 🪴 veg, 🌿 mother, 🌸 bloom, 🍂 drying, ✂️ trim).
- **Only what this device can draw:** an emoji newer than the device's font (an empty box, or a sequence drawn as its parts) is left out (`EmojiKit.drawable`: drawn on a small canvas in two text colours; a colour emoji looks the same both times, and an old symbol such as ♀️ may be drawn plain at an emoji's width). If the check can't run (canvas blocked), everything shows. SitkaTools keeps the answers in memory while it's open (`EmojiKit.ok`), for every tool's picker.

### Footer and Empty States

- **Close Tool** (centred: Reset Day was removed, user request 2026-10-27) closes DailyWizard (`Hub.close()`). In ✏️ edit mode **✅ Done editing** is on its left and **+ Add Task** on its right (user request 2026-10-29: `.foot-actions`, the same shape as the other tools' footer actions; `renderFootActions`).
- No tasks in the building: "No daily tasks defined for {building} yet." (+ Add Task is in the footer in edit mode).
- Tasks but none that day: "No daily tasks scheduled for this date." (events still show).

### Tablet

Touch only: no hover-dependent UI, every target ≥ 48 px. Usable in portrait at ~768–1024 px; chips wrap on narrow screens.
