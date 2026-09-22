# Menura Plume Studio — landing page

Single-page marketing site for Menura Plume Studio (apps, websites, brand/motion/sound identity, devices, and ad campaigns). Static, no framework, no build step.

## Stack

| Layer | Choice | Notes |
|---|---|---|
| Markup | HTML5 | Semantic sections, no templating |
| Styling | CSS3 | Custom properties as design tokens, Grid + Flexbox, no preprocessor |
| Behavior | Vanilla JS (ES6) | Two small functions, zero dependencies |
| Fonts | Google Fonts (Fraunces, Inter) | Loaded via `<link>`, not self-hosted |
| Build tooling | None | Open `index.html` directly, or serve statically |

Nothing here requires Node, npm, or a bundler. That's deliberate for a single page — see **"Stack for growth"** below for when that stops being true.

## File structure

```
menura-plume-studio/
├── index.html       Markup + copy
├── css/
│   └── style.css    All styling: tokens, layout, responsive rules
├── js/
│   └── main.js       Wordmark-ring generator + intake form handler
└── README.md         This file
```

## Design tokens (`css/style.css` → `:root`)

| Token | Value | Role |
|---|---|---|
| `--bg` | `#12160F` | Page background (dark, default) |
| `--panel` | `#191E14` | Raised/alternate section background |
| `--ink` | `#ECE7DA` | Primary text |
| `--ink-dim` | `#C9C3B2` | Secondary text (ledes, body copy) |
| `--muted` | `#8B9483` | Tertiary text (tags, footer) |
| `--line` | `#2A3122` | Hairline borders |
| `--copper` | `#C17A3D` | Accent — links, buttons, the quill line |

All tokens are re-defined under `@media (prefers-color-scheme: light)` for a light variant; there's no manual toggle UI, it follows the OS setting. `:root[data-theme="dark"]` is left as an empty hook in case a manual switch gets added later.

**Type:** Fraunces (variable, optical size 9–144, weights 300–600) for headings and manifesto copy; Inter (weights 400–600) for everything else.

## Components

- **Nav** (`header`) — sticky, blurred backdrop, quill-tick mark + wordmark text, in-page anchors (hidden below 860px).
- **Hero** (`.hero`) — two-column grid: copy + CTAs left, animated circular wordmark right.
- **Wordmark ring** (`#ringLetters`) — reconstruction of the studio's hand-drawn logo: 10 letters (`M E N U R A P L U M`) placed at 36° increments around a circle (r = 92) inside a 240×240 SVG, computed in `js/main.js → drawWordmarkRing()`. The whole ring rotates via `@keyframes spin-ring` (60s, linear, infinite), disabled under `prefers-reduced-motion: reduce`.
- **Capabilities** (`#work`) — three pillars (Build / Brand / Reach), each a CSS grid row (title / description / tag list).
- **Manifesto** (`#about`) — alternate "panel" background, serif paragraphs.
- **Contact** (`#contact`) — `.intake` form that composes a `mailto:` link client-side via `sendIntake()`; no backend, no data leaves the browser. Secondary link row (LinkedIn, GitHub, email) below it.
- **Footer** (`.bottom`) — copyright + location.

## Responsive behavior

One breakpoint, `860px`. Below it: nav links hide, the hero stacks with the wordmark moved above the copy (`order: -1`), capability rows and the contact grid collapse to a single column.

## Accessibility

- `prefers-reduced-motion` respected for the ring rotation.
- `:focus-visible` outlines on nav links and buttons.
- `aria-label` / `aria-hidden` set on informative vs. decorative SVGs.
- Both palettes (dark default, light via `prefers-color-scheme`) are built for AA text contrast.

## Known limitations / TODO

- **`hello@menuraplume.studio` is a placeholder.** Replace it in two places: `index.html` (footer link) and `js/main.js` (`STUDIO_EMAIL` in `sendIntake`).
- **The ring lettering is a reconstruction from a JPG**, not a vector trace of the original artwork. Check it against the source logo; adjust `LETTERS` / `RADIUS` / font-size in `main.js` + `style.css` if it drifts.
- **The "Send" button only opens the visitor's own email client.** It doesn't submit anywhere or store anything, and silently does nothing useful if they have no mail client configured. That's the natural spot for a real backend (see below) — and a prerequisite for ever making the intake AI-assisted, since an API key can't live in client-side code.
- No meta tags for social link previews (Open Graph / Twitter Card), no `favicon.ico`/`.svg`, no `robots.txt` / sitemap, no analytics, no dedicated 404 page.

## Running locally

No server required — open `index.html` in a browser. If you want one anyway (e.g. to test relative paths the same way a host would): `npx serve` or `python3 -m http.server`.

## Deploying

- **GitHub Pages** — simplest option given you're already on GitHub: push, enable Pages on `main`. Static only — no serverless functions.
- **Netlify / Vercel / Cloudflare Pages** — same drag-and-drop or git-connect simplicity, but also give you serverless functions for free, which you'll want the moment the intake form or an AI agent needs a real backend.

---

## Stack for growth

What each pillar needs beyond this landing page, roughly in the order you'd reach for it:

**Build**
- More pages / case studies: a static-site generator (Astro or Eleventy) rather than hand-written HTML per page — Astro in particular ships zero JS by default and layers in interactivity only where needed, which fits this page's current style.
- Apps: React Native or Flutter for cross-platform; Swift/Kotlin if a project specifically warrants native. React Native reuses the JS you already have in `main.js`.
- Devices: your Webserv network-engine work (epoll, connection state machines in C++) is real backend/firmware groundwork. For actual embedded hardware, the common low-cost path is an ESP32 or Raspberry Pi Pico with PlatformIO; C/C++ carries over directly.

**Brand**
- Motion authored in After Effects doesn't need to become a video file for the web: export it with the (free) Bodymovin plugin as Lottie JSON, and play it in-browser with the lightweight `lottie-web` library. That's the direct bridge between Adobe Suite motion work and this site.
- More complex in-page animation than CSS keyframes can do: GSAP (industry-standard, free core library).
- Sound: Web Audio API or Tone.js if you want interactive/generative audio in the browser; otherwise produced audio just ships as static files.

**Reach**
- Analytics: a privacy-friendly option (Plausible, Fathom) if you'd rather not run Google Analytics; GA4 otherwise.
- Ad platforms (Meta Ads Manager, Google Ads) are operational tools, not code dependencies — no stack decision needed there.

**The intake form → AI agent path**
This is the one piece that needs real infrastructure. An LLM API key can only be called from a server, never from a page's own JavaScript. The lightest path:
- A small Node/Express (or similar) service with one endpoint that receives the form data and calls an AI API.
- Given you're already deploying via Docker for Inception, containerizing that service and running it wherever (Fly.io, Railway, a small VPS) is a straight extension of a tool you already use — serverless functions (Vercel/Netlify/Cloudflare Workers) are the other common option and need no Docker at all.

**Version control**
Already covered — Git + GitHub. Worth adding GitHub Actions later to auto-deploy on push once hosting is chosen.

**Design handoff**
Figma for interface/app mockups before code, especially once "Build" extends to native or cross-platform apps — free tier is enough for solo work.
