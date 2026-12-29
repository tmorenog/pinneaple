// A tiny "help me make Chapter 4" mailbox. Players type a scene + dialogue; it's saved to
// localStorage and shown in an in-game inbox with a red badge counting unread submissions.
export interface MailItem {
  id: number;
  scene: string;
  dialogue: string;
  at: number;
  read?: boolean;
  name?: string;
  /** A reply the dev typed back to this idea (device-only fallback). */
  reply?: string;
  /** Shared replies on the idea wall — everyone (incl. the original poster) sees these. */
  replies?: { text: string; at: number }[];
}

const KEY = 'pcph-mailbox-v1';

/* ---- spoiler lock: the mailbox is gated behind a code the owner chooses ---- */
const VKEY = 'pcph-vault-code';
const DEFAULT_VAULT = '88334';
export function getVaultCode(): string {
  try { return localStorage.getItem(VKEY) || DEFAULT_VAULT; } catch { return DEFAULT_VAULT; }
}
export function setVaultCode(code: string): void {
  try { localStorage.setItem(VKEY, code); } catch { /* ignore */ }
}
// Unlock lasts for the current session only: enter the code once per page load, then the
// mailbox stays open until you refresh. (In-memory on purpose — a refresh asks again.)
let vaultUnlocked = false;
export function isVaultUnlocked(): boolean { return vaultUnlocked; }
export function setVaultUnlocked(): void { vaultUnlocked = true; }

/* ---- shared idea wall (optional Vercel KV backend; falls back to device-only) ---- */

/** True once we know the shared wall isn't available, so the UI can stop retrying. */
let wallOff = false;

/** Fetch the shared wall. Returns null if the wall isn't configured / is unreachable. */
export async function fetchWall(): Promise<MailItem[] | null> {
  if (wallOff) return null;
  try {
    const r = await fetch('/api/wall', { method: 'GET' });
    if (!r.ok) { if (r.status === 503) wallOff = true; return null; }
    const data = await r.json();
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return null;
  }
}

/** Post an idea to the shared wall. Returns {items, id} with the new idea's id, or null. */
export async function postWall(scene: string, dialogue: string): Promise<{ items: MailItem[]; id: number } | null> {
  if (wallOff) return null;
  try {
    const r = await fetch('/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scene, dialogue, name: getNick() || undefined }),
    });
    if (!r.ok) { if (r.status === 503) wallOff = true; return null; }
    const data = await r.json();
    const items = Array.isArray(data.items) ? data.items : [];
    const id = typeof data.id === 'number' ? data.id : (items[0] && items[0].id) || 0;
    if (id) addMyIdeaId(id);
    return { items, id };
  } catch {
    return null;
  }
}

/* ---- "my ideas": each player remembers the ids of ideas they themselves sent, so they can
   check the dev's replies to their own ideas without seeing anyone else's. ---- */
const MINE = 'pcph-my-ideas-v1';
export function getMyIdeaIds(): number[] {
  try { const v = JSON.parse(localStorage.getItem(MINE) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function addMyIdeaId(id: number): void {
  try {
    const v = getMyIdeaIds();
    if (!v.includes(id)) { v.unshift(id); localStorage.setItem(MINE, JSON.stringify(v.slice(0, 200))); }
  } catch { /* ignore */ }
}
/** An optional nickname the player can set, shown on their ideas so the dev knows who's who. */
const NICK = 'pcph-nick';
export function getNick(): string { try { return localStorage.getItem(NICK) || ''; } catch { return ''; } }
export function setNick(v: string): void { try { localStorage.setItem(NICK, v.slice(0, 40)); } catch { /* ignore */ } }

/** Add a reply to an idea on the shared wall (everyone sees it). Returns the new list or null. */
export async function postReply(id: number, text: string): Promise<MailItem[] | null> {
  if (wallOff) return null;
  try {
    const r = await fetch('/api/wall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reply', id, text }),
    });
    if (!r.ok) { if (r.status === 503) wallOff = true; return null; }
    const data = await r.json();
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return null;
  }
}

/** Delete an idea from the shared wall (owner only; needs the admin key). */
export async function deleteWall(id: number, adminKey: string): Promise<MailItem[] | null> {
  try {
    const r = await fetch(`/api/wall?id=${id}`, { method: 'DELETE', headers: { 'X-Admin-Key': adminKey } });
    if (!r.ok) return null;
    const data = await r.json();
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return null;
  }
}

export function getMail(): MailItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function save(items: MailItem[]): MailItem[] {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* ignore */ }
  return items;
}

export function addMail(scene: string, dialogue: string): MailItem[] {
  const items = getMail();
  items.unshift({ id: Date.now() + Math.floor(Math.random() * 1000), scene, dialogue, at: Date.now(), read: false });
  return save(items);
}

export function removeMail(id: number): MailItem[] {
  return save(getMail().filter((m) => m.id !== id));
}

/** Save (or clear) the dev's reply to a submission. */
export function replyMail(id: number, reply: string): MailItem[] {
  return save(getMail().map((m) => (m.id === id ? { ...m, reply: reply.trim() || undefined } : m)));
}

/* ---- replies kept in their own id→text map, so they work for shared-wall items too ---- */
const RKEY = 'pcph-mail-replies-v1';
export function getReplies(): Record<string, string> {
  try { const v = JSON.parse(localStorage.getItem(RKEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
export function setReply(id: number, text: string): Record<string, string> {
  const m = getReplies();
  if (text.trim()) m[String(id)] = text.trim(); else delete m[String(id)];
  try { localStorage.setItem(RKEY, JSON.stringify(m)); } catch { /* ignore */ }
  return m;
}

export function markAllRead(): MailItem[] {
  return save(getMail().map((m) => ({ ...m, read: true })));
}

/** Count of unread submissions — this is the red badge number. */
export function unreadCount(): number {
  return getMail().filter((m) => !m.read).length;
}
