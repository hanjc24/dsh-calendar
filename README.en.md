[简体中文](README.md) · **English**

# Calendar

> **Inspect schedules, find open slots, and verify conflicts before writing to CalDAV calendars.**

Native calendar workbench for DeepSeek Harness (`>=0.2.2-rc.3`): opens in the **DSH native** layout with two toolbar rows (date, then views/refresh) and a mini-calendar date popover; the next event and conflict state sit in the footer; display timezone, week start hour, layouts, 13 visual styles and 8 font pairings switch from Settings → Calendar.

[![npm](https://img.shields.io/npm/v/dsh-calendar)](https://www.npmjs.com/package/dsh-calendar) [![downloads](https://raw.githubusercontent.com/STARDUSTLC666/dsh-suite/npm-downloads/assets/dsh-calendar-downloads.svg)](https://www.npmjs.com/package/dsh-calendar) [![total downloads](https://raw.githubusercontent.com/STARDUSTLC666/dsh-suite/npm-downloads/assets/dsh-calendar-total-downloads.svg)](https://www.npmjs.com/package/dsh-calendar)

**[Features](#features) · [Install](#install) · [Workflow](#start-using-it) · [Full guide](https://github.com/STARDUSTLC666/dsh-calendar/blob/main/docs/REFERENCE.en.md)**

<picture>
  <source media="(prefers-color-scheme: dark) and (max-width: 640px)" srcset="https://raw.githubusercontent.com/STARDUSTLC666/dsh-calendar/main/docs/assets/intro/workflow-en-mobile-dark.svg">
  <source media="(max-width: 640px)" srcset="https://raw.githubusercontent.com/STARDUSTLC666/dsh-calendar/main/docs/assets/intro/workflow-en-mobile-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/STARDUSTLC666/dsh-calendar/main/docs/assets/intro/workflow-en-dark.svg">
  <img src="https://raw.githubusercontent.com/STARDUSTLC666/dsh-calendar/main/docs/assets/intro/workflow-en-light.svg" alt="Calendar workbench: inspect events, find slots, and review before saving. · workflow illustration" width="100%">
</picture>

## Features

| Pillar | Capabilities |
| :--- | :--- |
| **Two toolbar rows + footer status** | Follows the DSH native layout by default; the toolbar carries date navigation, view tabs and refresh, while the next event and conflict state sit in the calendar footer. Layouts (Native / Floating / Spotlight / Bento), week hour height and auto-refresh interval live in Settings |
| **Multi-View Scheduling** | Month / Week / Agenda views (`M`/`W`/`A`), week-view drag-to-reschedule (15-min snap + 5s undo), iCloud auto-discovery & text/screenshot smart drafts |
| **Open-Slot Finder & Share** | Search available times by duration, weekdays & buffers (`F`), then copy formatted slot summaries straight to chat or email |
| **Conflict-Safe Writes & ICS** | Every new draft and `.ics` import checks overlaps and duplicates before saving to CalDAV |
| **Cache & Auto-refresh** | Replays previously loaded events on entry, then refreshes in the background; refreshes every 60s while visible, on window focus, and keeps the manual refresh button; first load shows a spinner instead of skeleton blocks |
| **Tour & Synced Themes** | 4-step `? Tour` spotlight guide (date/views, drag & shortcuts, free slots, smart drafts); 13 visual styles, 4 event palettes, and 8 fonts managed in Settings; DSH native follows the host theme, and the other presets derive dark surfaces/ink while keeping their accents |

<details>
<summary>See a workbench example (older Bento layout; the current version uses two toolbar rows)</summary>

![Calendar workbench example (older Bento layout)](https://raw.githubusercontent.com/STARDUSTLC666/dsh-calendar/main/docs/assets/intro/screen-en.webp)

Calendar running in DeepSeek Harness 0.2.2-rc.3 with sample events; the current version defaults to DSH native and two toolbar rows.

</details>

## Install

Open **Plugins** in the DSH desktop app and install `dsh-calendar`, or use the CLI:

```bash
dsh plugin --profile desktop add dsh-calendar
```

For the web profile, replace `desktop` with `web` and restart DSH. Requires DSH `>=0.2.2-rc.3`. For the Google OAuth refresh token, SSH tunnel and common errors, see the [Google OAuth section](https://github.com/STARDUSTLC666/dsh-calendar/blob/main/docs/USAGE.en.md#google-oauth).

## Start using it

1. **Connect or preview a sample**: Open **Settings → Calendar → Calendar connection**, pick iCloud, Google, Nextcloud, or custom CalDAV, run **Test connection**, and save; then open **Calendar** in the sidebar (DSH native layout by default), or click **See a sample** first.
2. **Switch views & find slots**: Press `M / W / A` for views and `F` for **Find available time**; copy formatted free-slot text or jump straight into a pre-filled draft.
3. **Verify conflicts & save**: Click `+ Quick event` to draft from text/screenshots or preview `.ics` files, and open `? Tour` anytime for ready-made chat prompts.

### Ready-to-copy prompts

- **Find open slots**: `Find two 45-minute free slots this week in the afternoon (13:30–18:00) with a 15-minute buffer, and list the candidates first without creating an event.`
- **Today's agenda**: `Summarize today's meeting agenda in chronological order with locations, and highlight any scheduling overlaps.`
- **Deep-work blocks**: `Read my schedule for next week, identify the busiest day, and list 2-hour uninterrupted blocks for deep work.`

## Before you start

- Bring your own CalDAV account; availability checks cover only connected calendars.
- Full configuration, tools, and troubleshooting: [full reference](https://github.com/STARDUSTLC666/dsh-calendar/blob/main/docs/REFERENCE.en.md).

## Plugin updates

Check updates at the bottom of the workbench or native plugin details. Automatic checks are on by default; **automatic installation is off**. Suite-managed components update with their bundle.

## Documentation & feedback

- [Full usage, configuration and limits](https://github.com/STARDUSTLC666/dsh-calendar/blob/main/docs/REFERENCE.en.md) · [Release notes](https://github.com/STARDUSTLC666/dsh-calendar/blob/main/CHANGELOG.md) · [Validation history](https://github.com/STARDUSTLC666/dsh-calendar/blob/main/docs/VALIDATION.md)
- Stars, [Issues](https://github.com/STARDUSTLC666/dsh-calendar/issues), and [PRs](https://github.com/STARDUSTLC666/dsh-calendar/pulls) are welcome (strip credentials first).

## License

[MIT](https://github.com/STARDUSTLC666/dsh-calendar/blob/main/LICENSE)

<a id="what-it-does"></a>
<a id="requirements-and-configuration"></a>
