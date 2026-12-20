# CLW Quest — NP Computing with Law (N16) Open House Game

A mobile-first, Pokémon-style 16-bit pixel-art LegalTech route adventure set in a **Snowy Frost Campus** winter wonderland, built for the **Ngee Ann Polytechnic Diploma in Computing with Law (N16)** Open House booth. Visitors scan a QR code, sign in with just their **Name** (and optional **School**), follow a winding snowy trail across **6 sequential stops** using a floating finger joystick, scan traps with scrambled answer choices under a **25s speed timer**, climb the **Top 3 Leaderboard**, and claim their **Goodie Pass**.

## What Makes It Fun

1. **Simple Check-In:** Only **Name / Nickname** (required) and **School** (optional) — zero phone number or login friction. Includes a direct link to the official **NP Diploma in Computing with Law (N16)** page.
2. **Christmas Snowy Frost Campus (`22 × 54` Trail):** Explore crisp powder-blue snowfields lit by **2-layer parallax falling snowfall** & twinkling ground frost glints, lined with **grand Christmas trees**, **Santa sleighs**, **Rudolph reindeer**, **gingerbread stalls**, **wrapped gift piles**, **peppermint candy canes**, **fairy-light hedges**, **scarf-wearing snowmen**, **frozen ice ponds with footbridges**, **candy-cane gate pylons**, and **twinkling holiday lights & wreaths** on all 6 buildings! Clear each stop to burst open the security gate ahead.
3. **Floating Finger Joystick Controls:** Press, slide, and hold anywhere on screen to walk smoothly with your finger (zero tap-to-teleport!). Also includes an optional on-screen **D-Pad + A** toggle and desktop `WASD` / `Arrow Keys` + `Enter` / `Space`.
4. **Scrambled Options Every Attempt:** Answer choices (Missions 1–5) and `IF / THEN` rule blocks (Mission 6) are shuffled randomly on every open & replay so players can't memorize positions or copy off friends.
5. **25s Per-Mission Speed Timer & Streak Combo Bonus:** Countdown starts after the LegalTech scanner reveals the choices:
   - **1st-try correct:** `100` base + up to `100` speed bonus (`100–200 pts`).
   - **Streak Combo Bonus:** Consecutive 1st-try clears add `+25 pt` per streak tier (`2× = +25`, `3× = +50`, `4× = +75`, `5× = +100`, `6× = +125` — **max `1,575 pts`**!) with floating pixel combo popups & a pulsing `🔥` HUD badge.
   - **Wrong answer or timeout:** `0 pts` & resets streak to `0` — players can still retry to unlock the next gate and claim their Goodie Pass!
   - **Tie-breaker:** Ranked by highest score, then fastest total answer time.
6. **Ambient 16-Bit Chiptune Music + SFX:** Zero-dependency Web Audio Pokémon-town loop (pauses automatically when the tab is hidden), toggled alongside SFX via the HUD mute button.
7. **Live Top-3 Leaderboard & Anti-Screenshot Goodie Pass:** Gold/Silver/Bronze pixel podium + Top 50 list. At `6/6`, visitors get a live ticking Goodie Pass with a shimmering pixel trophy, best streak badge, and 2-step **Booth Staff: Tap to Redeem** stamp.

## The 6 Sequential Route Stops

| Stop | Station | NPC | NP CLW Pillar | What You Do |
|------|---------|-----|---------------|-------------|
| 1 | **BobaDrop Kiosk** | Barista Mei | PDPA · Data Privacy | Scan a free-boba promo form & block excessive NRIC collection |
| 2 | **PixelForge Arcade** | Dev Kai | Copyright & IP | Run an IP checker on game sprites & swap stolen art for CC0/original |
| 3 | **SG Esports Booth** | Promoter Vance | Contracts & ToS | X-ray a tournament waiver & replace a hidden likeness-rights trap |
| 4 | **KopiGo Server Room** | SysAdmin Priya | Cybercrime & Breach | Inspect leaked JSON DB fields & trigger mandatory 3-day PDPC notice |
| 5 | **LexiBot AI Desk** | LexiBot v2 | AI & Law | Verify AI-drafted legal citations & catch the hallucinated statute |
| 6 | **CLW HQ Terminal** | Prof. Tan | LegalTech Automation | Wire an `IF [Contains NRIC] → THEN [Mask & Block]` safeguard rule |

## Activate the Free Live Cross-Phone Leaderboard (Vercel + Upstash Redis)

The app includes **Vercel Functions** (`api/leaderboard.ts`, `api/scores.ts`) and seamlessly falls back to `localStorage` (`LOCAL DEVICE` mode) when no database is attached. To enable the shared **LIVE BOARD** across every visitor's phone for **$0**:

1. Open your project on **Vercel** → **Storage** tab → **Browse Marketplace** → choose **Upstash Redis** (**Free** tier) → connect it to your project (auto-sets `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`).
2. **Redeploy** from the Deployments tab — the Leaderboard badge automatically switches to **`● LIVE BOARD`**!

## Local Development

```bash
npm install
npm run dev      # Start local dev server (leaderboard runs in Local Device mode)
npm test         # Run all Vitest unit tests (route gates, shuffle, scoring, API)
npm run build    # Type-check src/ + api/ with tsc and build production bundle to dist/
npm run preview  # Preview production build locally
```
