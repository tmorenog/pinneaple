// A tiny "help me make Chapter 4" mailbox. Players type a scene + dialogue; it's saved to
// localStorage and shown in an in-game inbox with a red badge counting unread submissions.
export interface MailItem {
  id: number;
  scene: string;
  dialogue: string;
  at: number;
  read?: boolean;
  /** A reply the dev typed back to this idea (saved on this device). */
  reply?: string;
}

const KEY = 'pcph-mailbox-v1';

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

export function markAllRead(): MailItem[] {
  return save(getMail().map((m) => ({ ...m, read: true })));
}

/** Count of unread submissions — this is the red badge number. */
export function unreadCount(): number {
  return getMail().filter((m) => !m.read).length;
}
