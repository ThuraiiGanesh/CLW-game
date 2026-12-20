# CLW Quest — NP Computing with Law (N16) Open House Game

A mobile-first, Pokémon-style 16-bit pixel-art LegalTech web game built for the **Ngee Ann Polytechnic Diploma in Computing with Law (N16)** Open House booth. Visitors scan a QR code, sign in with PDPA-compliant check-in, read the quick **Town Noticeboard**, race through **6 timed tech-law missions**, compete for the **Top 3 Grand Prize**, and claim their **Goodie Pass**.

## How It Works

1. **Check-In (PDPA-Compliant):** Visitors enter **Name / Nickname** (required), **School** (optional), and **Phone Number** (optional — only for contacting Top 3 Grand Prize winners) with a clear **PDPA consent checkbox**. Phone numbers are **never** shown on the public leaderboard.
2. **Town Noticeboard:** Auto-opens once right after sign-in with 3 visual icon cards (re-openable via `?` in the HUD).
3. **25s Per-Mission Speed Timer:** After tapping **Scan with LegalTech**, a `25.0s` timer starts:
   - **1st-try correct:** `100` base + up to `100` speed bonus (`100–200 pts` per mission; max `1,200 pts`).
   - **Wrong answer or timeout:** `0 pts` for that mission — players can still retry to clear the badge and unlock their Goodie Pass!
   - **Tie-breaker:** Ranked by highest score, then fastest total answer time.
4. **Anti-Farming:** Each phone number gets **1 official ranked entry** on the leaderboard (replays run in Practice Mode).
5. **Goodie Pass & Staff Winners Panel:** At `6/6`, visitors get a live ticking Goodie Pass with a 2-step **Booth Staff: Tap to Redeem** stamp. Booth staff can unlock **`🔒 Staff Winners`** inside the Leaderboard modal using the booth PIN to view private phone numbers and **Export CSV**.

## The 6 Missions on NP LegalTech Street

| # | Station | NPC | NP CLW Pillar | What You Do |
|---|---------|-----|---------------|-------------|
| 1 | **BobaDrop Kiosk** | Barista Mei | PDPA · Data Privacy | Scan a free-boba promo form & block excessive NRIC collection |
| 2 | **PixelForge Arcade** | Dev Kai | Copyright & IP | Run an IP checker on game sprites & swap stolen art for CC0/original |
| 3 | **SG Esports Booth** | Promoter Vance | Contracts & ToS | X-ray a tournament waiver & replace a hidden likeness-rights trap |
| 4 | **KopiGo Server Room** | SysAdmin Priya | Cybercrime & Breach | Inspect leaked JSON DB fields & trigger mandatory 3-day PDPC notice |
| 5 | **LexiBot AI Desk** | LexiBot v2 | AI & Law | Verify AI-drafted legal citations & catch the hallucinated statute |
| 6 | **CLW HQ Terminal** | Prof. Tan | LegalTech Automation | Wire an `IF [Contains NRIC] → THEN [Mask & Block]` safeguard rule |

## Activate the Free Live Cross-Phone Leaderboard (Vercel + Upstash Redis)

The app includes **Vercel Functions** (`api/leaderboard.ts`, `api/scores.ts`, `api/staff-winners.ts`) and seamlessly falls back to `localStorage` (`LOCAL DEVICE` mode) when no database is attached. To enable the real shared **LIVE BOARD** across every visitor's phone for **$0**:

1. Open your project on **Vercel** → **Storage** tab → **Browse Marketplace** → choose **Upstash Redis** (**Free** tier) → connect it to your project (auto-sets `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`).
2. *(Recommended before Open House)* Go to **Settings → Environment Variables** and add:
   - `STAFF_PIN` = your custom secret booth PIN (defaults to `CLW2026` if unset)
   - `PHONE_HASH_SALT` = any random string (used to SHA-256 hash phone numbers for deduplication)
3. **Redeploy** from the Deployments tab — the Leaderboard badge automatically switches to **`● LIVE BOARD`**!

> **PDPA Reminder:** After Open House prizes are awarded, open **`🔒 Staff Winners`**, export winners if needed, and click **Clear Board → Confirm Clear** to delete all stored visitor phone numbers.

## Controls

- **Mobile / Touch:** Tap any glowing `[ ! ]` station or ground tile to auto-walk (A\* pathfinding), or toggle the on-screen **D-Pad + A** button in the top-right HUD.
- **Desktop:** Click to walk/interact, or use `WASD` / `Arrow Keys` + `Enter` / `Space` to talk (`Esc` closes modals).

## Local Development

```bash
npm install
npm run dev      # Start local dev server (leaderboard runs in Local Device mode)
npm test         # Run all Vitest unit tests (scoring, API privacy, progress, pathfinding)
npm run build    # Type-check src/ + api/ with tsc and build production bundle to dist/
npm run preview  # Preview production build locally
```
