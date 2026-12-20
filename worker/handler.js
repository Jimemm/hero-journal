// ---- Cloudflare Worker: painted portraits for hero.jimemm.com ----
// Bindings (set in the Cloudflare dashboard, Settings > Bindings):
//   AI      Workers AI
//   LIMITS  a KV namespace (for the per-visitor daily limit; optional but recommended)
// Optional secret: SALT (any random text) used when hashing visitor addresses.

const ALLOWED_ORIGINS = ['https://hero.jimemm.com', 'http://localhost:8765'];
const PER_VISITOR_PER_DAY = 6;
const MODEL = '@cf/black-forest-labs/flux-1-schnell';

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status: status, headers: Object.assign({ 'Content-Type': 'application/json' }, headers) });
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = ALLOWED_ORIGINS.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': allowed ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method === 'GET') return json({ ok: true, service: 'hero portraits', perVisitorPerDay: PER_VISITOR_PER_DAY }, 200, cors);
    if (request.method !== 'POST') return json({ error: 'method' }, 405, cors);
    if (!allowed) return json({ error: 'origin' }, 403, cors);

    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'bad' }, 400, cors); }
    const built = heroPrompt(OPTIONS, (body && body.choice) || {});
    if (built.errors.length) return json({ error: 'bad', fields: built.errors }, 400, cors);

    // Per-visitor daily limit. Only a salted hash of the address is stored, for about a day.
    if (env.LIMITS) {
      const day = new Date().toISOString().slice(0, 10);
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const key = 'v:' + day + ':' + await sha256(ip + '|' + (env.SALT || 'hero-journal') + '|' + day);
      const used = parseInt((await env.LIMITS.get(key)) || '0', 10);
      if (used >= PER_VISITOR_PER_DAY) return json({ error: 'visitor-limit', limit: PER_VISITOR_PER_DAY }, 429, cors);
      await env.LIMITS.put(key, String(used + 1), { expirationTtl: 60 * 60 * 26 });
    }

    const seed = Number.isInteger(body.seed) && body.seed >= 0 && body.seed < 2147483647 ? body.seed : Math.floor(Math.random() * 2147483647);
    try {
      const out = await env.AI.run(MODEL, { prompt: built.prompt, steps: 4, seed: seed });
      if (!out || !out.image) return json({ error: 'failed' }, 502, cors);
      return json({ image: out.image, seed: seed }, 200, cors);
    } catch (e) {
      const msg = String((e && e.message) || e);
      const daily = /4006|neuron|allocation|quota|exceeded/i.test(msg);
      return json({ error: daily ? 'daily-limit' : 'failed' }, daily ? 429 : 502, cors);
    }
  }
};
