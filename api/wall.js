// Shared "Chapter 4 idea wall" — a serverless function backed by Vercel KV.
// Anyone can POST an idea; everyone who opens the mailbox sees the same list.
// Until KV is connected (env vars present) this returns 503 and the game falls back to a
// device-only mailbox, so nothing breaks before the storage is set up.
import { createClient } from '@vercel/kv';

const KEY = 'pcph:wall:v1';
const MAX = 300; // keep the newest 300 ideas
// Delete auth: the owner's WALL_ADMIN_KEY if set, otherwise the game's vault code.
const DEFAULT_CODE = '88334';

// Find the storage REST URL + token under whatever names the integration created
// (Vercel KV, Upstash for Redis, or a prefixed variant like STORAGE_KV_REST_API_URL).
function resolveKv() {
  const env = process.env;
  let url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || env.REDIS_REST_API_URL;
  let token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || env.REDIS_REST_API_TOKEN;
  if (!url || !token) {
    for (const [k, v] of Object.entries(env)) {
      if (!v) continue;
      if (!url && /rest_api_url$/i.test(k) && /^https:\/\//.test(v)) url = v;
      else if (!url && /url/i.test(k) && /^https:\/\/[^ ]*upstash\.io/i.test(v)) url = v;
      if (!token && /rest_api(_read_only)?_token$/i.test(k)) token = v;
      else if (!token && /token/i.test(k) && /(kv|redis|upstash)/i.test(k)) token = v;
    }
  }
  return { url, token };
}
let _kv;
function kvClient() {
  if (!_kv) { const { url, token } = resolveKv(); _kv = createClient({ url, token }); }
  return _kv;
}
function kvReady() {
  const { url, token } = resolveKv();
  return !!(url && token);
}
// Names only (never values) of storage-related env vars, for setup debugging.
function storageEnvNames() {
  return Object.keys(process.env).filter((k) => /(kv|redis|upstash)/i.test(k)).sort();
}
function clean(v, max) {
  return String(v == null ? '' : v).replace(/\s+$/, '').slice(0, max);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Key');
  if (req.method === 'OPTIONS') return res.status(200).end();

  // Setup check: /api/wall?debug=1 shows whether storage was found and which env names exist
  // (names only, never the secret values).
  if (req.method === 'GET' && req.query && req.query.debug) {
    const { url, token } = resolveKv();
    return res.status(200).json({
      configured: !!(url && token),
      foundUrl: !!url,
      foundToken: !!token,
      storageEnvNames: storageEnvNames(),
    });
  }

  if (!kvReady()) return res.status(503).json({ error: 'wall-not-configured' });

  try {
    if (req.method === 'GET') {
      const items = (await kvClient().get(KEY)) || [];
      return res.status(200).json({ items });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      // reply to an existing idea — everyone (incl. the original poster) sees it
      if (body.action === 'reply') {
        const text = clean(body.text, 1000);
        const id = Number(body.id || 0);
        if (!text) return res.status(400).json({ error: 'empty' });
        const items = (await kvClient().get(KEY)) || [];
        const it = items.find((m) => m.id === id);
        if (!it) return res.status(404).json({ error: 'not-found' });
        it.replies = Array.isArray(it.replies) ? it.replies : [];
        it.replies.push({ text, at: Date.now() });
        if (it.replies.length > 50) it.replies = it.replies.slice(-50);
        await kvClient().set(KEY, items);
        return res.status(200).json({ items });
      }
      const scene = clean(body.scene, 500);
      const dialogue = clean(body.dialogue, 2000);
      const name = clean(body.name, 40);
      if (!scene && !dialogue) return res.status(400).json({ error: 'empty' });
      const items = (await kvClient().get(KEY)) || [];
      const item = { id: Date.now() + Math.floor(Math.random() * 1000), scene, dialogue, name, at: Date.now(), replies: [] };
      items.unshift(item);
      if (items.length > MAX) items.length = MAX;
      await kvClient().set(KEY, items);
      return res.status(200).json({ items, id: item.id });
    }
    if (req.method === 'DELETE') {
      // Deleting requires the vault code (or a stronger WALL_ADMIN_KEY if the owner set one).
      const admin = process.env.WALL_ADMIN_KEY || DEFAULT_CODE;
      if (req.headers['x-admin-key'] !== admin) return res.status(403).json({ error: 'forbidden' });
      const id = Number((req.query && req.query.id) || 0);
      const items = ((await kvClient().get(KEY)) || []).filter((m) => m.id !== id);
      await kvClient().set(KEY, items);
      return res.status(200).json({ items });
    }
    return res.status(405).json({ error: 'method' });
  } catch {
    return res.status(500).json({ error: 'server' });
  }
}
