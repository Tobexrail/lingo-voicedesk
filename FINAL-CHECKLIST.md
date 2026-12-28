# VoiceDesk AI — Final Release Checklist (28 Dec 2026)

Live: https://sarvam-voicedesk.pages.dev (v2026.12.28-13:10 WAT)
Repo: https://github.com/Tobexrail/lingo-voicedesk

## Done ✅
1. Overview design approved by Tobex (desktop + mobile screenshots)
2. All 8 workspaces verified switching (Overview, Voice, Sales, Customers, Inventory, Invoices, Reports, Settings)
3. Regression: 411 VoiceDesk + 11 wake checks pass
4. Sarvam proxy live: /api/sarvam configured:true (Saaras v3, Sarvam-105B, Bulbul v3); judges need no key
5. Security review: no real API keys in code/repo (only fake test fixtures); server key only as Cloudflare secret; .env*/.dev.vars/.wrangler gitignored; backup PBKDF2-SHA256 + AES-GCM-256; proxy rate-limited
6. Public repo synced 28 Dec: index.html, README, functions/api/sarvam.js+tts.js, tests, screenshots
7. README updated: server Sarvam, Speak. Sell. Grow., 411+11 tests, checkpoints submitted
8. Checkpoints 2, 3, 4 submitted; TTS feedback submitted
9. Local-first data: vd_records device-local, Settings notice + encrypted backup guidance
10. Feature freeze — no redesign/new features
11. Light/dark theme toggle live (v13:10), repo re-synced with theme version
12. Final demo video built (2:41, demo data labelled) — NOT uploaded, awaiting Tobex approval

## Remaining ⏳ (before 29 Dec 19:30 WAT final)
1. Tobex approve + upload final demo video (built, 2:41) — no upload without approval
2. Watch Gmail/Discord for final checkpoint/submission form 29 Dec
3. Submit final form only on Tobex go-ahead, well before deadline; screenshot confirmation
4. Optional: real-device Hindi speech test + backup restore test on second browser
5. Daily commit 29 Dec (scored)
