// Shared "Chapter 4 idea wall" — a serverless function backed by Vercel KV.
// Anyone can POST an idea; everyone who opens the mailbox sees the same list.
// Until KV is connected (env vars present) this returns 503 and the game falls back to a
// device-only mailbox, so nothing breaks before the storage is set up.
import { createClient } from '@vercel/kv';

const KEY = 'pcph:wall:v1';
const MAX = 300; // keep the newest 300 ideas

// Accept whatever names the storage integration used (Vercel KV or Upstash Redis).
const URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || process.env.REDIS_REST_API_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.REDIS_REST_API_TOKEN;
let _kv;
function kvClient() {
  if (!_kv) _kv = createClient({ url: URL, token: TOKEN });
  return _kv;
}
function kvReady() {
  return !!(URL && TOKEN);
}
function clean(v, max) {
  return String(v == null ? '' : v).replace(/\s+$/, '').slice(0, max);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Key');
  if (req.method === 'OPTIONS') return res.status(200).end();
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
      return res.status(200).json({ items });
    }
    if (req.method === 'DELETE') {
      // Deleting from the shared wall requires the owner's admin key (set WALL_ADMIN_KEY in Vercel).
      const admin = process.env.WALL_ADMIN_KEY;
      if (!admin || req.headers['x-admin-key'] !== admin) return res.status(403).json({ error: 'forbidden' });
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
