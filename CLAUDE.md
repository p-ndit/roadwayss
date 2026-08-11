# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Windows/PowerShell — use `npm.cmd`:

```bash
npm.cmd run dev
```

```bash
npm.cmd run build
```

There is no test suite, linter, or type checker configured. `npm.cmd run build` is the only automated validation available — run it after non-trivial changes.

## Architecture

Single-page Next.js App Router site (JavaScript, no TypeScript, no CSS modules or Tailwind). Essentially all UI and behavior lives in one client component, [app/page.js](app/page.js), styled by one global stylesheet, [app/globals.css](app/globals.css).

Three subsystems in `page.js`, each self-contained:

1. **Presence/clock effect** — mints a UUID into `localStorage` under `roadways-visitor-id`, then polls `GET /api/presence?visitorId=…` every 20s (plus on `visibilitychange`). [app/api/presence/route.js](app/api/presence/route.js) keeps a `Map` on `globalThis.roadwaysActiveVisitors` (survives dev hot-reload) and evicts entries older than 45s. This is per-server-instance in-memory state — it will undercount behind multiple instances; a shared store is needed for real multi-instance deploys.

2. **YouTube IFrame player** — the audio source is a YouTube playlist, not local audio files. The `languages` array at the top of `page.js` maps each language to its own playlist id; a language with an empty `playlistId` renders as a disabled chip rather than loading an empty player. The saved choice resolves from `localStorage` (`roadways-language`) *before* the player is constructed, gated on `languageResolved` — so a returning listener never hears the default playlist start and then get swapped. Switching language calls `loadPlaylist` when audio is already playing and `cuePlaylist` when it isn't, so changing language never starts unrequested sound. The API script is injected imperatively into `<head>` and the player is constructed via `window.onYouTubeIframeAPIReady`; a 700ms interval polls `getCurrentTime`/`getDuration` for the seek bar. Controls stay `disabled` until `playerReady`, and prev/next additionally gate on `changingTrack` (set on BUFFERING, cleared on PLAYING/CUED) so clicks can't stack while YouTube buffers. Preserve both gates when touching the controls — early or repeated calls throw inside the iframe API.

3. **Dual-video background loop** — two `<video>` elements share the same MP4 and crossfade via the `is-active` class. `prepareBackgroundLoop` fires on `onTimeUpdate` and hands off ~0.35s before the end so the loop has no visible seam; `backgroundSwitching` guards re-entrancy and `onEnded` is only the fallback. Do not simplify this to a single `<video loop>` — that reintroduces the stutter this exists to avoid.

Assets are served from `public/assets/`. The duplicate copies at repo root (`assets/`) belong to the legacy prototype below.

## Legacy static prototype

`index.html`, `app.js`, `styles.css`, and root `assets/` are the pre-Next.js static mockup, with a hardcoded fake track list and a randomized "online" counter. They are **not** part of the Next.js build and are not imported by anything. Change `app/` for real work; leave these alone unless explicitly asked.

## Conventions

- Responsive design is breakpoint-driven in `globals.css`, keyed to specific device classes (≤390, ≤620, 621–1024, and a `max-height: 650px` short-screen case). New layout work should extend those existing blocks rather than add new breakpoints.
- User-facing copy is Devanagari Hindi (`रोडवेज़ सफ़र`) with English UI labels — match that mix.
- Guard every YouTube player call with a `typeof player?.method === "function"` check, as the existing code does; the player object is populated asynchronously.
