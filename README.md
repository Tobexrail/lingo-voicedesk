# 🎙️ Lingo · VoiceDesk AI

**Speak it. It's recorded.**

Voice-first records for small businesses that run on voice, not typing. A busy trader says *"I just sold five bags of rice"* — Lingo records the sale, multiplies it by the saved price list (5 × ₦10,000 = ₦50,000), updates today's sales total, and reads the confirmation back out loud. Hands-free wake word: **"Hey Lingo"**.

Built solo for the **Sarvam Year-End Hackathon** (25–30 Dec 2026), Open Initiative track.

## 🔗 Live app

**https://sarvam-voicedesk.pages.dev** — open it on any phone, tap the mic, speak.

## 🇮🇳 Built with Sarvam AI — 3 products

| Sarvam product | What it does in Lingo | Integration in code |
|---|---|---|
| 🎧 **Saaras** speech-to-text | Hears the trader's spoken sale/order in English and Indian languages | `POST https://api.sarvam.ai/speech-to-text`, multipart audio, `model=saaras:v3`, `language_code` per selected language |
| 🧠 **Sarvam-105B** | Understands messy speech into a structured record: type, product, quantity, amount, customer | `POST https://api.sarvam.ai/v2/chat/completions`, `model=sarvam-105b`, JSON extraction with local-parser fallback |
| 🔊 **Bulbul** text-to-speech | Reads the confirmation back in the trader's own language and chosen gender | `POST https://api.sarvam.ai/text-to-speech`, `model=bulbul:v3`, recommended male/female speaker per Indian language |

Auth: `api-subscription-key` header (Sarvam's preferred scheme). The key is pasted by the user in the app and stored **only in that browser's localStorage** — never in this repo, never on a server. Without a key, browser speech recognition + a smart local parser + neural readback voices still work, so the app never dead-ends.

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
- **Simple command guide** built into the app: *"I just sold five bags of rice."*

## 🧪 Try it in 30 seconds

1. Open https://sarvam-voicedesk.pages.dev
2. Tap **Use example: bag of rice — ₦10,000** in *My price list*
3. Tap the mic and say: **"I just sold five bags of rice"**
4. Hear back: *"Recorded, five bags of rice, 50,000 naira. Today's sales total is 50,000 naira."*
5. Switch the language to हिन्दी / বাংলা / தமிழ் and repeat — or paste a Sarvam API key in the app to switch on Saaras + Sarvam-105B + Bulbul.

## 🛠️ Tech

Single-file web app (`index.html`, no build step) + one Cloudflare Pages Function (`functions/api/tts.js`, neural readback relay with exact-voice confirmation). Deployed on Cloudflare Pages. Records in localStorage; voice sample in IndexedDB.

## ✅ Tests

```bash
node test-voicedesk.mjs   # 246 checks: parsing, money, price list, readback gender, key handling, 10 Indian languages, 3 Sarvam products
node test-wake.mjs        # 11 checks: Hey Lingo wake-word collector
```

Tests extract and run the real logic from `index.html`, including a whole-script parse guard.

## 📈 Progress

- **Started / Building / Shipped:** live link above, improving daily through the hackathon
- Demo video: coming before final submission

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
