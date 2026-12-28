/* Lingo Sarvam proxy — judges need no personal API key.
   The key lives ONLY in Cloudflare Pages env var SARVAM_API_KEY
   (Settings > Environment variables). Never put a key in this file.
   If the env var is absent, GET reports configured:false and POST
   returns 503, so the client falls back to browser voice + local
   parsing exactly as before.
   Actions: chat (Sarvam-105B parse), tts (Bulbul), stt (Saaras).
   Basic per-IP rate limit (per isolate; enough for a demo). */
const LANGS = new Set(['en-IN','hi-IN','bn-IN','ta-IN','te-IN','mr-IN',
  'gu-IN','kn-IN','ml-IN','pa-IN','od-IN']);
const hits = new Map(); // ip -> [timestamps]
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 30; // 30 requests/minute/IP
}
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: {'Content-Type': 'application/json'}});

export async function onRequestGet({env}) {
  return json({configured: Boolean(env.SARVAM_API_KEY),
    products: ['saaras:v3', 'sarvam-105b', 'bulbul:v3']});
}

export async function onRequestPost({request, env}) {
  const key = env.SARVAM_API_KEY;
  if (!key) return json({error: 'not_configured'}, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (rateLimited(ip)) return json({error: 'rate_limited'}, 429);
  const auth = {'api-subscription-key': key};
  const ctype = request.headers.get('content-type') || '';

  /* Saaras speech-to-text: multipart passthrough, size-capped. */
  if (ctype.includes('multipart/form-data')) {
    const form = await request.formData().catch(() => null);
    if (!form) return json({error: 'bad_form'}, 400);
    const file = form.get('file');
    const lang = String(form.get('language_code') || 'en-IN');
    if (!file || typeof file === 'string' || file.size > 5 * 1024 * 1024)
      return json({error: 'bad_audio'}, 400);
    if (!LANGS.has(lang)) return json({error: 'bad_language'}, 400);
    const out = new FormData();
    out.append('file', file, 'audio.webm');
    out.append('model', 'saaras:v3');
    out.append('language_code', lang);
    const r = await fetch('https://api.sarvam.ai/speech-to-text',
      {method: 'POST', headers: auth, body: out});
    return new Response(await r.text(), {status: r.status,
      headers: {'Content-Type': 'application/json'}});
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({error: 'bad_json'}, 400);

  if (body.action === 'chat') {
    const messages = Array.isArray(body.messages) ? body.messages.slice(0, 4) : null;
    if (!messages || JSON.stringify(messages).length > 6000)
      return json({error: 'bad_messages'}, 400);
    /* Model is fixed server-side so the proxy cannot be reused as a
       general LLM endpoint. */
    const r = await fetch('https://api.sarvam.ai/v2/chat/completions', {
      method: 'POST',
      headers: {...auth, 'Content-Type': 'application/json'},
      body: JSON.stringify({model: 'sarvam-105b', temperature: 0,
        max_tokens: 800, reasoning_effort: null, messages})});
    return new Response(await r.text(), {status: r.status,
      headers: {'Content-Type': 'application/json'}});
  }

  if (body.action === 'tts') {
    const text = String(body.text || '');
    const lang = String(body.target_language_code || 'en-IN');
    const speaker = String(body.speaker || '');
    if (!text || text.length > 500) return json({error: 'bad_text'}, 400);
    if (!LANGS.has(lang) || !/^[a-z]{3,20}$/.test(speaker))
      return json({error: 'bad_voice'}, 400);
    const r = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {...auth, 'Content-Type': 'application/json'},
      body: JSON.stringify({text, target_language_code: lang,
        speaker, model: 'bulbul:v3'})});
    return new Response(await r.text(), {status: r.status,
      headers: {'Content-Type': 'application/json'}});
  }

  return json({error: 'bad_action'}, 400);
}
