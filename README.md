# Claude Page Builder

A lightweight, Elementor-style **visual page builder** that runs entirely in your
browser — with **Claude built in**. No WordPress, no plugins, no build step, no
lock-in: open `index.html` and start dragging.

> Why not a copy of Elementor? Elementor is commercial WordPress software — its
> code can't be scraped or cloned. This is an original builder inspired by the
> same workflow (widgets → canvas → inspector), designed to be simpler and to
> work hand-in-hand with Claude.

## Run it

Double-click `index.html`, or serve the folder:

```
python -m http.server 8200
```

then open http://localhost:8200.

## What it does

| Area | Features |
|---|---|
| **Canvas** | Click to select, double-click headings/text/buttons to edit inline, per-element toolbar (move ▲▼, duplicate ⧉, delete ✕), desktop/tablet/mobile preview widths, preview mode |
| **Widgets** | Section, Heading, Text, Button, Image, Divider, Spacer — click or drag onto the canvas |
| **Inspector** | Right panel edits every property of the selected element (colors, sizes, spacing, alignment, background images with dark overlay, links…) with live updates |
| **Pages** | Autosaves to the browser; Save/Load as plain JSON; undo/redo (Ctrl+Z / Ctrl+Y) |
| **Templates** | Blank, Simple landing, and **Snap on scroll** — 4 fullscreen slides that snap while scrolling (the effect from the Nicolai Palmkvist tutorial, rebuilt with pure CSS `scroll-snap`, zero JavaScript in the exported page) |
| **Export** | One clean, self-contained HTML file — inline styles, no dependencies, host anywhere |

## The Claude connection

### 1. Built-in AI (in the app)

Open **🤖 Claude → API settings** in the left panel, paste an Anthropic API key
(get one at https://platform.claude.com), pick a model
(default: `claude-opus-4-8`), then:

- **✨ Generate section** — describe a section ("dark hero for a coffee brand,
  big headline, one CTA") and Claude designs it: palette, copy, layout. It uses
  the API's *structured outputs* so the response is always valid section JSON
  that drops straight onto your canvas.
- **✍ Improve selected text** — select any heading/text/button and Claude
  rewrites the copy in context.

Your key is stored only in this browser's localStorage and sent only to
`api.anthropic.com` (the call uses Anthropic's official browser-access header).
Don't enter your key on a shared or public computer.

### 2. Claude Code (outside the app)

Everything the builder produces is **plain JSON** (`Save JSON`) with an obvious
shape:

```json
{
  "title": "My Page",
  "settings": { "fontFamily": "...", "snapScroll": false },
  "sections": [
    { "type": "section", "props": { "bgColor": "#101828", ... },
      "children": [
        { "type": "heading", "props": { "text": "...", "fontSize": "58px", ... } }
      ] }
  ]
}
```

So your workflow with Claude Code is:

1. `Save JSON` in the builder,
2. ask Claude Code to edit it ("make the hero darker, add a pricing section
   with three tiers"),
3. `Load JSON` back in the builder — done.

You can also ask Claude Code to add new templates: they live in
[templates.js](templates.js) as the same JSON shape.

## Files

- `index.html` — app shell
- `app.css` — editor UI styles
- `app.js` — editor core: state tree, rendering, drag & drop, inspector, undo, JSON I/O, HTML export
- `claude.js` — Claude API calls (section generation via structured outputs, copy rewriting) and AI panel wiring
- `templates.js` — starter pages as plain JSON
