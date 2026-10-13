<!-- # GT-9000 — Global Market Terminal

A black-background, CRT-style, drag-and-drop dashboard for watching global markets.
Offline-first, installable as a PWA, no build step, no dependencies, no CDN links.

```
 ██████╗ ████████╗  ██╗  ██╗ ██████╗  ██████╗  ██████╗
 ╚═██╔═╝ ╚══██╔══╝  ╚██╗██╔╝ ╚═██╔═╝ ██╔═████╗ ╚═██╔═╝
   ██║      ██║      ╚███╔╝    ██║   ██║██╔██║   ██║
   ██║      ██║      ██╔██╗    ██║   ████╔╝██║   ██║
   ██║      ██║     ██╔╝╚██╗ ╔═██╔═╗ ╚██████╔╝ ╔═██╔═╗
   ╚═╝      ╚═╝     ╚═╝  ╚═╝ ╚═══╝╝  ╚═════╝  ╚═══╝╝
        G L O B A L   M A R K E T   T E R M I N A L
```

---

## Quick start

```bash
# option 1 — just open it
open gt9000-terminal/index.html

# option 2 — serve it (needed for the service worker and the install prompt)
cd gt9000-terminal
python3 -m http.server 8080      # then visit http://localhost:8080
```

The terminal boots straight into the demo feed, so it works with no network at all.
Opening it from disk over `file://` produces no console errors: storage calls are
guarded, network probes fail silently, and the service worker only registers over
`http(s)`.

Press `?` for the in-app reference, and `` ` `` for the command prompt.

---

## Project layout

Version 1 was a single 1,000-line `index.html`. Version 2 splits along the seams the
code already had: markup, presentation, data, and behaviour each live in their own
place, and every panel is a self-contained file.

```
gt9000-terminal/
├── index.html              markup only — the shell and twelve empty panel frames
├── manifest.json           PWA metadata
├── sw.js                   service worker (cache-first shell, quotes bypass cache)
├── assets/
│   └── icon.svg
├── css/
│   ├── tokens.css          variables + the six phosphor palettes
│   ├── base.css            reset, shell chrome, tape, toasts, a11y floor
│   ├── panels.css          panel frame, tables, heat tiles, clock rows
│   └── components.css      forms, chart toolbar, wire items, help overlay
└── js/
    ├── core/
    │   ├── util.js         namespace root, formatters, seeded PRNG
    │   ├── store.js        guarded localStorage + snapshot export/import
    │   ├── bus.js          pub/sub — the only link between engine and panels
    │   ├── audio.js        WebAudio alert tones (no sound files)
    │   ├── achievements.js badge table and unlocks
    │   └── panels.js       panel registry: mount / update / resize
    ├── data/
    │   ├── universe.js     the instrument table — edit this to add symbols
    │   └── engine.js       demo walk, live adapter, OHLC bars, tick loop
    ├── ui/
    │   ├── notify.js       status line and toasts
    │   ├── charts.js       canvas primitives: sparkline, frame, line, candles
    │   ├── theme.js        palette switching and the scanline toggle
    │   ├── layout.js       drag, resize, snap, collapse, hide, persistence
    │   ├── tape.js         ticker marquee
    │   ├── commands.js     operator prompt, history, completion
    │   └── help.js         keyboard/command reference overlay
    ├── panels/
    │   ├── indices.js  heatmap.js  quotes.js  chart.js  clocks.js
    │   └── movers.js   news.js     watchlist.js  alerts.js  portfolio.js
    └── app.js              boot sequence and top-bar wiring
```

### How the pieces talk

Nothing imports a panel. The engine emits on the bus, the registry fans it out:

```
engine ──emit('tick')──▶ bus ──▶ panels.updateAll() ──▶ each panel's update()
panels ──emit('cmd:chart')──▶ bus ──▶ chart panel loads that symbol
```

So a panel can be deleted by removing one `<section>` and one `<script>` tag, and
a new one needs no changes anywhere else:

```js
GT.panels.register({
  id: 'w-mypanel',
  mount:  function () { /* build DOM once */ },
  update: function () { /* called per tick */ },
  resize: function () { /* called on resize/drag */ }
});
```

**Why classic scripts and not ES modules?** Modules are fetched with CORS, which
`file://` refuses — the page would die on load when opened from disk. Classic scripts
in dependency order keep the "double-click the file and it runs" promise. Everything
attaches to one global, `window.GT`.

---

## What's new in v2

### New panels

| Panel | What it does |
|---|---|
| **Portfolio** | Paper holdings with quantity and average cost, marked live. Buying more blends the average cost; the header shows total open P&L. Persisted. |
| **Movers** | Session leaders and laggards ranked across the whole universe every tick, with bars scaled to the biggest mover on screen and a breadth count in the header. |
| **Wire** | A synthetic headline feed generated from what the board is actually doing, so it stays consistent with the prices and needs no network. Click a headline to chart the symbol. |

### Rebuilt chart

The old panel was hard-wired to AAPL. It now takes any symbol in the universe, from
a picker or from clicking a row in almost any other panel.

- line or candlestick, with real OHLC bars kept per symbol by the engine
- 30 / 60 / 80 bar windows
- toggleable moving average
- crosshair with an OHLC readout under the pointer

### Better board

- Defaults are a 12-column grid computed from the board size, not fixed pixels, so it
  tiles properly on a laptop, an ultrawide, or a phone (one column under 900px)
- The board scrolls, so panels dragged past the edge stay reachable
- 8px snap grid, with Alt to move freely
- Collapse a panel (double-click its header), hide it (×), bring it back from the
  help overlay or `panel show <id>`

### Everything else

- Two more palettes: **mono** and **violet**
- Scanline overlay can be turned off
- WebAudio alert tones, off by default — synthesised, so no audio files ship
- `?` opens a full reference: keyboard map, every command, panel switches, badge progress
- Command prompt gained history (arrow keys), Tab completion, and a live argument hint
- Export and import your whole terminal as a JSON snapshot (`save` / `load`)
- Rendering is coalesced into one animation frame per tick and pauses on a hidden tab
- Five more achievements, focus rings, ARIA labels, and `prefers-reduced-motion` respected

---

## Panels

| Panel | Contents |
|---|---|
| Global indices | SPX · NDX · DJI · FTSE · DAX · N225 · HSI · VIX with an advance/decline tally |
| Sector heatmap | 27 tiles across AI/semis, energy and financials, shaded by move |
| Chart | Any symbol, line or candles, moving average, crosshair readout |
| Movers | Top six leaders and laggards, ranked live |
| Metals | Gold, silver, platinum, palladium, copper with sparklines |
| FX majors | Eight pairs with pip-aware formatting and a dollar proxy |
| Crypto | BTC · ETH · SOL · XRP · BNB · DOGE |
| Wire | Synthetic headlines driven by the live board |
| Session clocks | Five centres with open/closed state over a 24-hour UTC overlap timeline |
| Watchlist | Any symbol, including unknown tickers, which get a seeded synthetic feed |
| Price alerts | Above/below levels that trip once and re-arm when price comes back |
| Portfolio | Paper holdings marked against the feed |

Every panel drags by its header, resizes from the corner, and remembers where you left it.

---

## Commands

Open the prompt with `` ` `` or `/`. Tab completes, arrow keys walk history, Esc closes.

| Command | Action |
|---|---|
| `help` | Open the reference overlay |
| `watch SYM` / `unwatch SYM` | Add or drop a watchlist symbol |
| `alert SYM above\|below PRICE` | Arm a price alert |
| `chart SYM` | Load a symbol into the chart |
| `style line\|candle` | Switch chart style |
| `buy SYM QTY [PRICE]` | Open or add to a holding (price defaults to market) |
| `sell SYM [QTY]` | Reduce or close a holding (quantity defaults to all) |
| `theme green\|amber\|cyan\|red\|mono\|violet` | Switch palette |
| `crt` / `sound` | Toggle the scanline overlay / alert tones |
| `panel show\|hide ID` | Show or hide a panel |
| `demo` / `live` | Switch data adapter |
| `tile` | Reset the board to the default grid |
| `save` / `load` | Export or restore a JSON snapshot |
| `badges` | Show achievement progress |
| `clear` | Wipe all stored data and reload |
| `time` / `whoami` | Print the local time / operator clearance |

### Keyboard

| Key | Action |
|---|---|
| `` ` `` or `/` | Open the prompt |
| `?` | Open or close the reference |
| `T` | Cycle palette |
| `L` | Toggle live and demo feeds |
| `Esc` | Close the prompt or the overlay |
| double-click header | Collapse a panel |
| hold `Alt` while dragging | Ignore the snap grid |

---

## Data adapters

| Adapter | Source | Behaviour |
|---|---|---|
| **Demo** (default) | Seeded random walk — mulberry32, deterministic per symbol | Steps every 1.5s, rolls a new OHLC bar every six steps. Fully offline. |
| **Live** | Stooq free CSV quotes | Polls every 15s for all mapped symbols and applies the result over the demo microstructure. |

Failure handling is silent by design. One quiet probe at boot decides whether live is
reachable; three consecutive failed polls stand live down to demo with a status flash.
Metals have no free live source, so they stay demo-driven either way.

---

## Storage

| Key | Contents |
|---|---|
| `gt9000_layout_v2` | Panel positions, sizes, collapsed state |
| `gt9000_visible_v2` | Which panels are hidden |
| `gt9000_watch_v1` | Watchlist symbols |
| `gt9000_alerts_v2` | Armed alerts |
| `gt9000_portfolio_v1` | Holdings |
| `gt9000_badges_v1` | Unlocked achievements |
| `gt9000_theme_v1` | Active palette |
| `gt9000_prefs_v1` | Sound and scanline preferences |
| `gt9000_cmdhist_v1` | Command history |
| `gt9000_drags_v1` | Drag counter for one of the badges |

Every read and write is wrapped. Where `localStorage` is unavailable the terminal falls
back to defaults on each load, still without errors. `save` downloads all of it as one
JSON file; `load` puts it back.

---

## Achievements

Fourteen badges, stored locally, checked with `badges` or the `?` overlay: moving and
resizing panels, switching themes, attaching the live feed, using the prompt, arming an
alert, watching a symbol, opening a holding, switching to candles, re-tiling the board,
exporting a snapshot, turning the scanlines off, and trading between midnight and 05:00.

---

## Customising

**Add a symbol.** One row in `js/data/universe.js` — ticker, name, sector, base price,
volatility, and a Stooq code or `null`. It appears on the tape, in the chart picker, in
alerts, and in the portfolio with no other edits.

**Add a palette.** A `body[data-theme="name"]` block in `css/tokens.css` overriding the
variables (including `--glow`, the `r,g,b` triplet the bloom uses), then add the name to
`THEMES` in `js/ui/theme.js`.

**Change the default board.** The `GRID` table at the top of `js/ui/layout.js` — each
entry is `[column, row, colSpan, rowSpan]` on a twelve-column grid.

**Change the tick speed.** `STEP_MS` in `js/data/engine.js`.

**Add a panel.** A `<section class="widget" id="w-yours">` in `index.html`, a file in
`js/panels/` that calls `GT.panels.register(...)`, one `<script>` tag, and one entry in
the `GRID` table. Add it to `SHELL` in `sw.js` so it caches offline.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Live keeps falling back to demo | The endpoint is unreachable or CORS-blocked. Demo is the designed fallback. |
| A panel vanished | You hid it. Press `?` and click it back, or run `panel show <id>`. |
| Layout looks cramped | `tile` or the Tile button re-flows to the default grid for your screen. |
| Install prompt never appears | The page must be served over `http(s)` with a PWA-capable browser. |
| Changes to a file don't show up | The service worker caches the shell. Bump `CACHE` in `sw.js`, or hard-reload. |
| Want a fresh start | Run `clear`. |

---

## Roadmap

- [ ] WebSocket live adapter for crypto
- [ ] Real RSS wire adapter with the synthetic feed as fallback
- [ ] Volume sub-pane and drawing tools on the chart
- [ ] Multiple named layout presets
- [ ] Realised P&L and a trade blotter alongside the portfolio

---

## Changelog

**v2.0** — Split the single file into CSS and JS modules with a panel registry and an
event bus. New portfolio, movers and wire panels. Rebuilt multi-symbol chart with
candles, ranges, moving average and crosshair. Responsive grid defaults, scrollable
board, snap, collapse and hide. Two new palettes, alert tones, help overlay, command
history and completion, snapshot export/import, coalesced rendering, accessibility pass.

**v1.1** — FX majors, crypto, watchlist, price alerts, ticker tape, command palette,
four themes, session-overlap timeline, achievements, PWA support.

**v1.0** — Indices, heatmap, AAPL chart, metals, session clocks, drag-and-drop layout,
demo/live adapters, layout persistence.

---

GT-9000 is a monitoring toy for demonstration. Demo data is synthetic and live data is
delayed public-tier. Nothing here is investment advice. -->
