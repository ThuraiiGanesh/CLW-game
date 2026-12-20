# CLW Quest — NP Computing with Law (N16) Open House Game

A mobile-first, Pokémon-style 16-bit pixel-art LegalTech web game built for the **Ngee Ann Polytechnic Diploma in Computing with Law (N16)** Open House booth. Visitors scan a QR code on their phone, explore **NP LegalTech Street**, run interactive LegalTech scanners on 6 bite-sized real-world tech-law dilemmas, and unlock an anti-screenshot **Goodie Pass**.

## The 6 Missions on NP LegalTech Street

| # | Station | NPC | NP CLW Pillar | What You Do |
|---|---------|-----|---------------|-------------|
| 1 | **BobaDrop Kiosk** | Barista Mei | PDPA · Data Privacy | Scan a free-boba promo form & block excessive NRIC collection |
| 2 | **PixelForge Arcade** | Dev Kai | Copyright & IP | Run an IP checker on game sprites & swap stolen art for CC0/original |
| 3 | **SG Esports Booth** | Promoter Vance | Contracts & ToS | X-ray a tournament waiver & replace a hidden likeness-rights trap |
| 4 | **KopiGo Server Room** | SysAdmin Priya | Cybercrime & Breach | Inspect leaked JSON DB fields & trigger mandatory 3-day PDPC notice |
| 5 | **LexiBot AI Desk** | LexiBot v2 | AI & Law | Verify AI-drafted legal citations & catch the hallucinated statute |
| 6 | **CLW HQ Terminal** | Prof. Tan | LegalTech Automation | Wire an `IF [Contains NRIC] → THEN [Mask & Block]` safeguard rule |

## Controls

- **Mobile / Touch:** Tap any glowing `[ ! ]` station or ground tile to auto-walk (A\* pathfinding), or toggle the on-screen **D-Pad + A** button in the top-right HUD.
- **Desktop:** Click to walk/interact, or use `WASD` / `Arrow Keys` + `Enter` / `Space` to talk (`Esc` closes modals).
- **Map Guide:** Tap the `0/6` progress pill at the top-left to view all 6 stations and auto-walk directly to any of them.

## Tech Stack

- **Vite 6 + TypeScript + Vanilla HTML5 Canvas 2D** (~32 KB gzipped total production bundle)
- **Procedural 16-bit Pixel Art:** Hand-tuned offscreen-baked sprites, 4-direction walk cycles, animated storefronts, live 6-LED HQ status board, ambient foliage, fountain ripples, confetti, and compliance shockwaves
- **Zero-dependency Web Audio Chiptune SFX** (with mute toggle)
- **Client-side Persistence (`localStorage`)** — no login, no backend required; Goodie Pass includes a live ticking clock, shimmering pixel trophy, unique pass code, and 2-step **Booth Staff: Tap to Redeem** stamp

## Local Development

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest unit tests (pathfinding + progress state)
npm run build    # Type-check with tsc and build production bundle to dist/
npm run preview  # Preview the production build locally
```

## Deploying for Open House QR Code

This repo ships with `vite.config.ts` (`base: './'`) and `vercel.json` ready for instant static hosting:

1. **Vercel:** Import `https://github.com/ThuraiiGanesh/CLW-game` and deploy — zero extra config needed.
2. **GitHub Pages:** Serve the built `dist/` folder via GitHub Actions.
3. Generate a QR code pointing to your live URL and display it at the NP CLW booth!
