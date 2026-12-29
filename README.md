# 🎙️ Lingo · VoiceDesk AI

**Speak. Sell. Grow.**

Voice-first records for small businesses that run on voice, not typing. A busy trader says *"I just sold five bags of rice"* — Lingo records the sale, multiplies it by the saved price list (5 × ₦10,000 = ₦50,000), updates today's sales total, and reads the confirmation back out loud. Hands-free wake word: **"Hey Lingo"**.

Built solo for the **Sarvam Year-End Hackathon** (25–29 Dec 2026), Open Initiative track.

## 🔗 Live app

**https://sarvam-voicedesk.pages.dev** — open it on any phone, tap the mic, speak.

## ▶️ Demo video

**https://youtu.be/g2L6z-H1sno** — 2:41 walkthrough: voice sale, credit, inventory, invoices, reports and the Sarvam Saaras + Sarvam-105B + Bulbul workflow.

## 🇮🇳 Built with Sarvam AI — 3 products

| Sarvam product | What it does in Lingo | Integration in code |
|---|---|---|
| 🎧 **Saaras** speech-to-text | Hears the trader's spoken sale/order in English and Indian languages | `POST https://api.sarvam.ai/speech-to-text`, multipart audio, `model=saaras:v3`, `language_code` per selected language |
| 🧠 **Sarvam-105B** | Understands messy speech into a structured record: type, product, quantity, amount, customer | `POST https://api.sarvam.ai/v2/chat/completions`, `model=sarvam-105b`, JSON extraction with local-parser fallback |
| 🔊 **Bulbul** text-to-speech | Reads the confirmation back in the trader's own language and chosen gender | `POST https://api.sarvam.ai/text-to-speech`, `model=bulbul:v3`, recommended male/female speaker per Indian language |

Auth: `api-subscription-key` header. **Judges need no key:** the live app calls Sarvam through a server-side Cloudflare Pages Function (`functions/api/sarvam.js`) with the key held as an encrypted Cloudflare secret — never in this repo or the browser. A user-pasted key (stored only in that browser) is still supported, and without any key the app falls back to browser speech + local parser + neural readback, so it never dead-ends.

## 🌐 10 Indian languages (+ 7 more)

Hindi हिन्दी · Bengali বাংলা · Tamil தமிழ் · Telugu తెలుగు · Marathi मराठी · Gujarati ગુજરાતી · Kannada ಕನ್ನಡ · Malayalam മലയാളം · Punjabi ਪੰਜਾਬੀ · Odia ଓଡ଼ିଆ

Plus English (India), English (Nigeria), Spanish, French, Russian, Portuguese and Arabic. One language switch moves listening (Saaras), parsing (Sarvam-105B), confirmation text and readback voice (Bulbul / neural voices, male or female, pace adjustable) together.

## ✨ Features

- **Voice records** — sales, orders, invoices, reminders, messages, notes from one spoken sentence
- **Hands-free "Hey Lingo"** — wake word for traders whose hands are busy with customers; listens only while the page is open, on/off toggle, spoken greeting (optionally your own recorded voice sample, stored on-device only)
- **Price list** — save goods + unit price once; "I sold five bags of rice" auto-multiplies quantity × price and shows the maths
- **Today's sales total** — accumulated total on screen and in every sale readback
- **Invoices** — share sheet / WhatsApp text / print-to-PDF per sale, order or invoice
- **Forgiving speech handling** — Nigerian-English mishear corrections (sought/sort → sold, cartoons → cartons), quantity is never mistaken for money, duplicate-fragment guard, 4-second pause tolerance
- **Private by design** — records, prices, voice sample and API key stay on the device (localStorage / IndexedDB)
- **Light/dark theme toggle** — moon/sun in the top bar, saved on device
- **Daily profit voice summary** — Reports (or say "Daily profit summary") reads estimated profit, cash sales, payments, expenses, loss, credit owed and low stock aloud, with the same summary shown on screen; profit is labelled an estimate
- **Low-stock WhatsApp alert** — Inventory button opens WhatsApp with items at 5 or fewer prefilled (copy option too); you pick the recipient, nothing is sent automatically
- **Customer payment reminder** — beside anyone who owes you in Customers & Credit: WhatsApp reminder / copy reminder with their exact outstanding balance prefilled; you pick the customer and send
- **Repeat last sale** — one-tap button in Voice Assistant and Sales & Orders, or hands-free "Hey Lingo, repeat last sale": the same sale (product, quantity, customer, amount) is saved again instantly with a fresh invoice number and stock check
- **Clear all + recycle bin** — Sales & Orders has **Clear all records**; cleared records (and single deletes) move to the recycle bin first, can be restored one-by-one or all within **30 days**, and are automatically permanently deleted after 30 days when Lingo is opened (price list/settings are kept; encrypted backup includes the bin)
- **Tutorial guide in every app language** — round **?** button on every page (plus Tutorial in the sidebar / mobile More menu) opens a plain-language guide to every feature with "try saying" examples; the guide language switcher mirrors the voice language list (English India/Nigeria, 10 Indian languages, Spanish, French, Russian, Portuguese, Arabic with right-to-left), translations prepared with Sarvam-105B and built into the page
- **Simple command guide** built into the app: *"I just sold five bags of rice."*

## 🧪 Try it in 30 seconds

1. Open https://sarvam-voicedesk.pages.dev
2. Tap **Use example: bag of rice — ₦10,000** in *My price list*
3. Tap the mic and say: **"I just sold five bags of rice"**
4. Hear back: *"Recorded, five bags of rice, 50,000 naira. Today's sales total is 50,000 naira."*
5. Switch the language to हिन्दी / বাংলা / தமிழ் and repeat — or paste a Sarvam API key in the app to switch on Saaras + Sarvam-105B + Bulbul.

## 🛠️ Tech

Single-file web app (`index.html`, no build step) + two Cloudflare Pages Functions: `functions/api/sarvam.js` (Saaras / Sarvam-105B / Bulbul proxy, rate-limited) and `functions/api/tts.js` (neural readback relay). Premium dashboard, 9 workspaces: Overview, Voice Assistant, Sales & Orders, Customers & Credit, Inventory, Invoices & Payments, Reports & Analytics, Tutorial, Settings. Deployed on Cloudflare Pages. Records in localStorage (`vd_records`, device-local); voice sample in IndexedDB.

## ✅ Tests

```bash
node test-voicedesk.mjs   # 549 checks: parsing, money, price list, readback gender, key handling, 10 Indian languages, 3 Sarvam products
node test-wake.mjs        # 11 checks: Hey Lingo wake-word collector
```

Tests extract and run the real logic from `index.html`, including a whole-script parse guard.

## 📈 Progress

- **Started / Building / Shipped:** live link above, improving daily through the hackathon
- Checkpoints 2, 3 and 4 submitted; TTS feedback submitted
- Demo video (2:41): https://youtu.be/g2L6z-H1sno · 15s Checkpoint 2 clip in `checkpoint2/`
- 29 Dec: clear-all-records button + 30-day recycle bin (restore one/all, delete forever, auto-purge at 30 days). Tests: 436 VoiceDesk + 11 wake checks
- 29 Dec: daily profit voice summary, low-stock WhatsApp alert, customer payment reminders, repeat last sale (button + "Hey Lingo, repeat last sale"). Tests: 476 VoiceDesk + 11 wake checks
- 29 Dec: tutorial guide — floating ? button on every page + sidebar Tutorial, plain-language breakdown of every feature, guide language switcher matching all 17 app languages. Tests: 549 VoiceDesk + 11 wake checks

---

## Changelog (build diary)

## v2 (24 Dec 2026)
- Sarvam-105B parsing when key present (Bearer, JSON schema, 12s timeout, local fallback, ✦ AI parsed tag)
- Invoice dialog per sale/order/invoice: Web Share, clipboard/WhatsApp fallback, Print/Save PDF
- Edit/delete records inline; XSS-escaped rendering; customer capture

## v3 (24 Dec 2026)
- Recording stops on mic tap or 4s silence after speech; browser sessions auto-restart through pauses, interim/final words merged, fragments under 3 words ignored
- Language switch persisted: en-NG, en-IN, hi-IN, es-ES, fr-FR, ru-RU, pt-PT, ar-SA; recognition + native readback voice match selection
- Sarvam STT/Bulbul language_code used for English (en-IN) and Hindi (hi-IN); Sarvam does not support the other listed languages for STT, so browser recognition handles them and Sarvam-105B still parses when a key is present

## v4 (24 Dec 2026 evening)
- Hands-free bug fixed: wake collector gathers interim+final segments per recognition segment, debounces 1-2s after speech pauses, auto-saves once with readback; debug Heard -> Saving -> Saved; duplicates within 10s ignored; wake listening suspends during greeting/readback so Lingo does not hear itself. Logic tests: test-wake.mjs (11 checks, extracts real logic from index.html)
- My voice sample: consent checkbox, record "Yes, I am listening", stored only on device in IndexedDB, preview/play/delete, plays as wake greeting (toggleable). Playback only, no cloning; record details still read by Nigerian voice

## v5 (24 Dec 2026 evening)
- Nigerian-English corrections in sale context: sought/sort/sowed -> sold, bags of price -> bags of rice, cartoons -> cartons, plus packs/crates/litres, naira/thousand variants and common customer-name mishears. Genuine "sort the rice" / "sought a supplier" is left unchanged
- Quantity is never money: amount requires naira/₦/NGN, k, thousand or million, in both local parsing and Sarvam-105B sanitisation. "I sold 10 bags of rice" records amount 0, then the price list can fill 10 × unit price
- Readback is one uninterrupted utterance/audio file at rate 1.0 (old slow 0.92 migrated), prior readback cancelled, slow/stale network audio abandoned after 3.5s instead of arriving as a delayed fragment, and wake listening stays held until parsing + full readback finish
- TTS endpoint returns promptly on audio idle/turn end instead of waiting up to 15s, and never truncates long text into a fragment
- Tests: test-voicedesk.mjs (38 checks) + test-wake.mjs (11 checks)

## v6 (24 Dec 2026 evening)
- Duplicate-fragment guard: voice fragments that are contiguous substrings of a record saved in the last 15s are suppressed ("bags of rice" after "I sold 10 bags of rice" no longer saves a second NOTE); exact repeats also covered. A voice NOTE now requires a verb or an amount, otherwise it is ignored as a recognition fragment with a clear status message
- Readback gender choice: Male Abeo / Female Ezinne Nigerian voices (en-NG), persisted on device, preview plays on change; device-voice fallback prefers matching gender names
- Pace slider 0.9x-1.4x with live label, faster 1.15x default, one-time migration from old slow 0.92/1.0 defaults; pace change previews; TTS relay clamp widened to 1.4x
- TTS relay repaired: Sec-MS-GEC v2 token (adapted from node-edge-tts, MIT), binary frame header-length parsing, Blob message handling. Verified live: Abeo and Ezinne return different Nigerian audio; pace 0.9x/1.15x/1.4x measurably changes duration. Generic en-NG fallback remains only if Edge returns no audio, with pace applied at playback
- Gender + pace for ALL languages (24 Dec 20:30 WAT): male/female neural voice per language — en-NG Abeo/Ezinne, en-IN Prabhat/Neerja, hi-IN Madhur/Swara, es-ES Álvaro/Elvira, fr-FR Henri/Denise, ru-RU Dmitry/Svetlana, pt-PT Duarte/Raquel, ar-SA Hamed/Zariyah. Relay /api/tts allowlists all 16, SSML lang + pace per voice, generic fallback in selected language. Gender, pace, pitch and device-voice choice persist per language (vd_*_<lang>, legacy global fallback). Changing language/gender/pace/pitch/device voice previews in that language. Bulbul speaker follows gender (abhilash/anushka) with pace at playback. Tests: 97 + 11 checks.

## v7 Sarvam 403 fix (24 Dec 2026 20:50 WAT)
- Official docs (docs.sarvam.ai/api-reference/authentication, /api/token-factory/chat-completions): auth is `api-subscription-key: <key>` header, preferred everywhere; `Authorization: Bearer <key>` is only an alternative for OpenAI-compatible tooling on speech/text/translation/chat. Chat: use V2 `POST /v2/chat/completions` for new integrations (serves sarvam-105b), V1 `POST /v1/chat/completions` is legacy. 403 on chat/STT/TTS = missing/malformed/unknown key (`invalid_api_key_error`) or key not allowed for resource.
- App previously sent BOTH headers on chat and stripped punctuation from pasted keys (corrupting them). Now: chat sends `api-subscription-key` only, V2 primary with V1 fallback (stops on invalid_api_key_error with re-copy guidance); key sanitising preserves the exact value, only removing paste artefacts (quotes, Bearer/header label, whitespace, zero-width); masked keys rejected.
- Save-key now verifies against `GET /v2/models` with api-subscription-key: verified / rejected (403, not saved) / unverified (network/CORS, saved anyway).
- Tests: 97 + 11 wake + 12 key/auth checks.

## v8 command guide + filler fix (24 Dec 2026 23:45 WAT)
- "I just sold five bags of rice" now parses SALE Rice 5 bags (filler just/I sold/record a sale of stripped from product, local + Sarvam product), price list multiplies bag-of-rice price ×5, readback exactly "Recorded, five bags of rice, 50,000 naira."
- In-app Simple commands guide: sale/order/invoice/reminder/message/price-list examples. Explicit command type wins (message containing "order" stays message).
- Tests: 121 VoiceDesk + 11 wake checks.

## Server Sarvam proxy (28 Dec 2026)
`functions/api/sarvam.js` lets judges use Saaras + Sarvam-105B + Bulbul
with no personal key. Set `SARVAM_API_KEY` in Cloudflare Pages >
sarvam-voicedesk > Settings > Environment variables (Production), then
redeploy. Without it the app falls back to browser voice + local parsing.
Also added: English (India) + ₹ default, confirmation card with Undo,
credit balances ("Rahul owes me ₹5,000" / "Rahul paid ₹2,000"),
"How much did I sell today/this week?", CSV export, Settings section.
Tester-requested (28 Dec): loss recording ("I lost ₹5,000" / "loss of
3 bags of rice", with today's loss total) and inventory counting
("I have 20 bags of rice in stock" / "stock count 20 bags rice" —
matching sales and stock losses reduce the count, a fresh count resets it).

## Judge polish (28 Dec 2026)
- Cash vs credit KPI split: cash sales today excludes credit; credit owed shows outstanding balances.
- End-of-day reconciliation: cash, credit given, payments, credit owed, stock items/units, loss, cash-minus-loss, with Copy WhatsApp/text summary + WhatsApp share.
- Sequential invoice IDs (INV-0001…) on sale/order/invoice records, invoice dialog/share text and CSV.
- Negative-stock warning on confirmation card + readback when a sale/loss exceeds counted stock.
- Voice/text corrections: "Undo last" and "Change that to ₹6,000".
- Encrypted JSON backup export/import with passphrase (PBKDF2-SHA256 + AES-GCM-256, WebCrypto) alongside CSV.
- Tutorial collapsed by default, title visible.

## Final safe subset (28 Dec 2026)
- Expense recording: "I paid ₹2,000 for transport" / "Expense rent ₹5,000".
- Dashboard: expenses today + estimated net today (cash + payments − expenses − loss, labelled estimate).
- Low-stock alerts at ≤5 units in inventory, reconciliation and WhatsApp summary.
- Customer balance question: "How much does Rahul owe me?"
- Privacy note: records/prices/sample stay on device; audio/transcript may go to Sarvam/browser speech only when voice/AI is used.
- Currency selector INR/NGN/USD, independent of language, persisted on device.

## Final audit additions (28 Dec 2026)
- Kirana mode seed button: bag of rice ₹900/bag, dal ₹120/kg, atta ₹45/kg, sugar ₹45/kg, milk ₹30/litre (editable in price list).
- Hinglish sale: "Rahul ko five bags rice sell kiya, total four thousand five hundred" → sale, Rice, 5 bags, Rahul, ₹4,500.
- Profit question: "Aaj mera kitna profit hua?" / "How much profit did I make today?" → estimated net with cash/payments/expenses/loss breakdown, labelled estimate.
- Reconciliation + WhatsApp summary: best seller this week (Monday-start, by sales amount).

## Dashboard v2.0 redesign (28 Dec 2026)
Premium SaaS frontend: emerald design system (#087F5B/#064E3B/#E8F5EF), fixed sidebar (Overview, Voice Assistant, Sales & Orders, Customers & Credit, Inventory, Invoices & Payments, Reports & Analytics, Settings) with inline SVG icons, sticky top header with record search, welcome overview, metric cards, weekly-sales bar chart computed from actual sale records, mobile bottom navigation. All existing IDs, business logic, localStorage/IndexedDB data and Sarvam Saaras/105B/Bulbul integrations preserved; no demo data.

## Dashboard v2.1 (28 Dec 2026)
250px sidebar, welcome + business date + metric cards first (sales, cash, credit, loss, orders, estimated net), overview top products / low stock / outstanding from real records, voice state pill (Ready/Listening/Processing/Saved/Needs attention), recent-transactions table styling, emoji-free headings. Logic, data and Sarvam proxy unchanged.

## Dashboard V3 (28 Dec 2026)
View-switching workspaces (Overview default; Voice, Sales, Customers, Inventory, Invoices, Reports, Settings show one at a time), Inter/Manrope stack, metric sparklines from real 7-day records, right insights rail on Overview, dedicated voice workspace. All logic/IDs/data/Sarvam preserved. Version v2026.12.28-11:10 WAT.

## V4 reference Overview (28 Dec 2026)
Reconstructed Overview to Tobex reference: dark sidebar+profile, top search/bell/language/export, 6 metric cards with real trends/sparklines, sales line chart, dark voice panel (functional mic), insights, recent transactions, top products, alerts. All data real records; logic/Sarvam preserved.

- v2026.12.28-11:25 WAT: mobile correction — sidebar hidden <=900px, bottom nav, full-width, 2-col metrics, expenses/records cards, no overflow.

- v2026.12.28-11:30 WAT: mobile corrections — Total Sales amount colour fix (was white-on-white), compact metric cards, More menu (Customers/Invoices/Reports/Settings) in bottom nav, extra bottom padding so fixed nav never covers content/voice panel.

## Final release candidate (28 Dec 2026)
- Overview design approved (desktop + mobile screenshots); all 8 workspaces verified switching.
- Regression: 411 VoiceDesk + 11 wake checks pass. Sarvam proxy live: `/api/sarvam` configured (Saaras v3, Sarvam-105B, Bulbul v3).
- Security review 28 Dec: no real API keys in repo/code (only fake test fixtures); server key only as Cloudflare secret; `.env*`/`.dev.vars`/`.wrangler/` gitignored; encrypted backup PBKDF2-SHA256 + AES-GCM-256.
- Feature freeze for final submission.
- v2026.12.28-13:10 WAT: light/dark theme toggle in top bar (moon/sun, persisted on device via `vd_theme`, approved light design remains default, dark emerald variant). Tests: 411 + 11 checks.

## Final layout refresh (29 Dec 2026)
- ReactBits + AffectUI-inspired premium layout: aurora animated emerald hero, glass agent-run chips (Saaras listening · Sarvam-105B understanding · Bulbul speaking · 10 Indian languages), premium gradient sidebar, voice card and buttons, hover-lift cards, reduced-motion respected.
- All 8 workspaces, Sarvam Saaras/105B/Bulbul integrations, local-first data and logic preserved. Tests: 411 VoiceDesk checks pass.
- Deployed live 29 Dec 2026: https://sarvam-voicedesk.pages.dev
