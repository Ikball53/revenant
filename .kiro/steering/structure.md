# Structure — Revenant

```
revenant/
├── index.html              # Single-page app shell
├── css/
│   └── styles.css          # All styling, skins via [data-skin] on <html>
├── js/
│   └── app.js              # Player, playlist, visualizer, demo-track engine
├── .kiro/
│   ├── steering/           # product.md, tech.md, structure.md
│   └── specs/revenant/     # requirements.md, design.md, tasks.md
├── README.md               # What it is, how to run, how to use
├── LICENSE                 # MIT
└── .gitignore              # Must NOT exclude .kiro/
```

## Conventions
- One responsibility per module section inside `app.js`, separated by
  clear comment banners: `PLAYER`, `PLAYLIST`, `VISUALIZER`, `SKINS`,
  `DEMO ENGINE`, `UI BINDINGS`.
- IDs in HTML use `data-` hooks where JS binds (`data-action` attributes
  for buttons), so markup and logic stay decoupled.
- Skins are pure CSS: `html[data-skin="classic"]`, `html[data-skin="crypt"]`,
  `html[data-skin="midnight"]`.
- Keep `app.js` under ~900 lines. If it grows past that, split the demo
  engine into `js/demo-engine.js`.
