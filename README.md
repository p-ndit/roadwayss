# Roadways Journey

A full-screen Roadways travel experience built with Next.js. It combines a looping bus journey video, real-time status information, and a custom music player powered by a YouTube playlist.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000` in a browser. Use `npm.cmd run build` to create and validate the production build.

## Implemented features

- Full-screen Roadways visual with a locally hosted looping MP4 background.
- Static image poster fallback while the video loads.
- Responsive hero title, transport label, and Hindi journey tagline.
- Live clock and a server-tracked active Roadways Yatri count.
- Spotify link and a YT Music link that opens the configured Roadways playlist.
- Glass-style custom player bar with animated album art, track title, artist, seek bar, play/pause, previous, next, and mute controls.
- YouTube IFrame Player API integration using playlist `PLeatb7hupNV_AWUl_7ttbsKeCQh8tF5N4`.
- Playlist looping, live track metadata, playback duration, and playback progress updates.
- Loading state that prevents repeated previous/next requests while YouTube buffers a new track.
- Player buttons remain disabled until YouTube finishes initializing, preventing early-click errors.
- Custom Roadways SVG site icon.

## Responsive behavior

- **Desktop:** Wide centered hero, full music controls, and top navigation spread across the page.
- **Tablet (621–1024px):** Adjusted title, player width, top spacing, and player placement for portrait and landscape screens.
- **Mobile (up to 620px):** Compact top controls, readable Hindi type, a shorter player panel, and simplified music controls.
- **Narrow phones (up to 390px):** Platform labels and nonessential player text are hidden to keep controls uncluttered.
- **Short desktop/tablet screens:** Hero and player move vertically to avoid overlap.

## Project structure

```text
app/
  globals.css              Responsive styling and visual design
  icon.svg                 Site favicon
  layout.js                Root document metadata
  page.js                  Page UI, video loop, and YouTube player logic
public/assets/
  roadways-bus.png         Video fallback image
  roadways-journey.mp4     Background journey video
```

## Notes

- YouTube playback requires a user click before sound can start because browsers block audible autoplay.
- Switching a YouTube track can take a moment because the YouTube player must request and buffer the next stream.
- Some browser console messages from YouTube advertising or analytics are third-party iframe messages and do not originate in this project.
- The active Yatri counter uses in-memory presence heartbeats. It counts distinct active browsers on one Next.js server instance; use Redis or a database-backed presence service when deploying across multiple server instances.
