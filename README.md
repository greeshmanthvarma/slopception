# Slopception

> Auto-track reels/shorts doomscrolling while your coding agent does the work.

## Features

- **Auto tracking (no manual counter)** from a companion browser extension
- **Live session telemetry** in VS Code: platform, reels/videos viewed, watch time
- **Lifetime stats** persisted in extension storage (total reels, total time, sessions, best session)
- **Per-platform tracking** for Instagram, TikTok, and YouTube Shorts
- **Guilt meter** that escalates based on auto-tracked session behavior

## Usage

1. Open the command palette (`Cmd+Shift+P` / `Ctrl+Shift+P`)
2. Run **`Slopception: Start Slacking`**
3. Click one of the platform buttons in the panel (`Instagram`, `TikTok`, `YouTube Shorts`)
4. Keep the page open in your browser and let auto tracking stream into VS Code

## Architecture (MVP)

- VS Code extension hosts a local WebSocket server at `ws://127.0.0.1:4769`
- Browser extension detects content transitions/watch time and sends events
- Extension aggregates events into sessions + lifetime totals and updates webview in real time

## Companion Browser Extension Setup

1. Open Chrome/Edge extensions page (`chrome://extensions` or `edge://extensions`)
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `browser-extension` folder from this repository
5. Keep Slopception running in VS Code so the WebSocket bridge is available

## Event Types

- `session_start`
- `session_end`
- `item_view`
- `watch_time`
- `heartbeat`

## Limits / Notes

- This is heuristic tracking, not an official platform integration.
- Instagram/TikTok/YouTube can change DOM behavior anytime, which may affect accuracy.
- Use this as a fun side-project analytics tool, not compliance-grade telemetry.

## Development

1. `npm install`
2. Press `F5` in VS Code to launch the Extension Development Host
3. In the Extension Development Host, run `Slopception: Start Slacking`
