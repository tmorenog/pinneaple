// The whole front-end: menus, the in-game HUD, dialogue, choices, overlays (tasks / inventory /
// cat menu / pause), transitions, and the Chapter 1 Complete + Chapter 2 Coming Soon screens.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGame, game, catXform, moveInput, cameraCtl } from './store/game';
import { World } from './scenes/World';
import { KittyCat, KCOATS, type Xform } from './characters/KittyCat';
import { audio } from './engine/audio';
import { run, advance, type ScriptAPI } from './engine/script';
import { intro, resumeAdventure, beginAdventure } from './story/chapter1';
import { resumeChapter2, chapter2HeadHome } from './story/chapter2';
import { resumeChapter3 } from './story/chapter3';
import { TASKS, TASK_GOAL } from './data/tasks';
import { ITEMS } from './data/items';
import { SCENES, SPAWNS } from './data/scenes';
import { Boundary, NoWebGL, isMobile } from './ui/Boundary';
import { getMail, addMail, removeMail, getReplies, setReply, markAllRead, fetchWall, postWall, postReply, deleteWall, getVaultCode, isVaultUnlocked, setVaultUnlocked, getMyIdeaIds, getNick, setNick, type MailItem } from './engine/mailbox';
import type { Beat, Screen, Speaker } from './engine/types';

/** Forgiving WebGL options so a context is more likely to be granted on mobile Safari. */
const GL_OPTS = { antialias: true, failIfMajorPerformanceCaveat: false, powerPreference: 'default' as const };

/* ================================================================== helpers */

const ADVENTURE: Beat[] = ['paradise', 'town', 'festival', 'contest', 'cherry', 'gifts', 'planetBark'];

/** Begin Chapter 2 from the Complete/Chapter screens. Keeps the cat's accessories; resets stage/flags. */
function beginChapter2() {
  audio.unlock();
  game().setProgress((p) => ({
    ...p,
    started: true,
    chapter: 2,
    beat: 'c2_home',
    scene: 'living',
    flags: {},
    chapter2Complete: false,
    catPos: undefined,
  }));
  useGame.setState({ stage: {}, shot: null, overlay: null, line: null, choices: null, catEmote: 'idle', catBubble: null });
  const sp = SPAWNS.living.default;
  catXform.x = sp[0]; catXform.z = sp[1]; catXform.rot = sp[2] ?? 0; catXform.y = 0;
  game().save();
  setScreen('game');
}

/** Begin Chapter 3. Keeps the cat's accessories and the Chapter 2 completion; resets stage/flags. */
function beginChapter3() {
  audio.unlock();
  game().setProgress((p) => ({
    ...p,
    started: true,
    chapter: 3,
    beat: 'c3_excuse',
    scene: 'living',
    flags: {},
    chapter3Complete: false,
    catPos: undefined,
  }));
  useGame.setState({ stage: {}, shot: null, overlay: null, line: null, choices: null, catEmote: 'idle', catBubble: null });
  const sp = SPAWNS.living.default;
  catXform.x = sp[0]; catXform.z = sp[1]; catXform.rot = sp[2] ?? 0; catXform.y = 0;
  game().save();
  setScreen('game');
}

const SPEAKER_NAME: Record<Speaker, string> = {
  narrator: 'Narrator',
  cat: 'You (a cat)',
  lucky: 'Lucky',
  cherry: 'Cherry',
  owner: 'Your Human',
  host: 'The Host',
  god: 'Pineapple God',
  contestant: 'Contestant',
  rolo: 'Rolo',
  george: 'George',
  overlord: 'Large Pineapple',
};

function setScreen(s: Screen) { game().setScreen(s); }

/* ================================================================== menu hero */

/** A no-WebGL stand-in for the decorative cat (used on mobile to save the one
 *  graphics context iOS grants a tab for the actual game). */
function StaticCat({ big }: { big?: boolean }) {
  return (
    <div className={`static-cat ${big ? 'big' : ''}`} aria-hidden>
      <div className="sc-cat">🐱</div>
      <div className="sc-hat">🍍</div>
    </div>
  );
}

/* ================================================================== main menu */

function MainMenu() {
  const hasSave = useGame((s) => s.hasSave);
  const complete = useGame((s) => s.progress.chapter1Complete);
  const chapter = useGame((s) => s.progress.chapter ?? 1);
  const ch2done = useGame((s) => !!s.progress.chapter2Complete);
  const ch3done = useGame((s) => !!s.progress.chapter3Complete);
  const ch2InProgress = chapter === 2 && !ch2done;
  const ch3InProgress = chapter === 3 && !ch3done;
  const [confirmNew, setConfirmNew] = useState(false);

  const cont = () => { audio.unlock(); setScreen('game'); };
  const fresh = () => {
    audio.unlock();
    game().newGame();
    const sp = SPAWNS.living.default;
    catXform.x = sp[0]; catXform.z = sp[1]; catXform.rot = sp[2] ?? 0; catXform.y = 0;
    useGame.setState({ catEmote: 'sleep' }); // the cat starts curled up asleep in its pineapple bed
    setScreen('game');
  };

  // help-make-Chapter-4 mailbox
  const [modal, setModal] = useState<null | 'ch4' | 'mail' | 'mine'>(null);
  const [mail, setMail] = useState<MailItem[]>(() => getMail());
  const mailUnread = mail.filter((m) => !m.read).length;

  // pet the menu cat: purr + a floating heart
  const petRef = useRef<HTMLImageElement>(null);
  const petCount = useRef(0);
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const pet = (e: React.PointerEvent) => {
    audio.unlock();
    const r = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    const h = { id, x: e.clientX - r.left, y: e.clientY - r.top };
    setHearts((hs) => [...hs, h]);
    setTimeout(() => setHearts((hs) => hs.filter((k) => k.id !== id)), 950);
    petCount.current += 1;
    if (petCount.current % 4 === 0) audio.meow(1.1); else audio.purr(0.8);
    const el = petRef.current;
    if (el) { el.classList.remove('petting'); void el.offsetWidth; el.classList.add('petting'); }
  };

  return (
    <div className="screen menu-bg">
      <div className="hero-canvas">
        <img ref={petRef} className="hero-art" src="/menu-cat.jpg" alt="The Pineapple Cat in its pineapple hat" title="pet me!" draggable={false} onPointerDown={pet} />
        {hearts.map((h) => <span key={h.id} className="pet-heart" style={{ left: h.x, top: h.y }}>💛</span>)}
      </div>
      <div className="logo">
        <h1 className="title-font">PINEAPPLE CAT<br /><span className="l2">PINEAPPLE HAT</span></h1>
        <div className="sub">A silly story about a cat, a hat, and a problem.</div>
      </div>
      <div className="menu-buttons">
        {ch3InProgress && <button className="btn primary big" onClick={cont}>Continue Chapter 3</button>}
        {!ch3InProgress && ch2InProgress && <button className="btn primary big" onClick={cont}>Continue Chapter 2</button>}
        {!ch3InProgress && !ch2InProgress && hasSave && !complete && <button className="btn primary big" onClick={cont}>Continue</button>}
        {!ch3InProgress && !ch2InProgress && complete && <button className="btn primary big" onClick={() => setScreen('complete')}>View Ending</button>}
        {!confirmNew ? (
          <button className={`btn big ${hasSave ? '' : 'primary'}`} onClick={() => (hasSave ? setConfirmNew(true) : fresh())}>{hasSave ? 'New Game' : 'Start'}</button>
        ) : (
          <div className="pill" style={{ flexDirection: 'column', gap: 8, padding: 14 }}>
            <span>Erase your save and start over?</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn coral" onClick={fresh}>Yes, new game</button>
              <button className="btn" onClick={() => setConfirmNew(false)}>Cancel</button>
            </div>
          </div>
        )}
        <button className="btn big" onClick={() => setScreen('chapters')}>Chapters</button>
        <button className="btn big" onClick={() => setScreen('settings')}>Settings</button>
        <div className="menu-mini-row">
          <button className="btn mint" onClick={() => setModal('ch4')}>✏️ Help make Chapter 4</button>
          <button className="btn" onClick={() => setModal('mine')}>🐾 My Ideas</button>
          <button className="btn mail-btn" onClick={() => { setModal('mail'); }}>
            📬 Mailbox
            {mailUnread > 0 && <span className="mail-badge">{mailUnread}</span>}
          </button>
        </div>
        <div className="dev-note">🐾 “My Ideas” shows ideas you sent and the dev’s replies. 📬 “Mailbox” is the devs’ inbox (needs a code).</div>
      </div>
      {modal === 'ch4' && <Chapter4Form onClose={() => setModal(null)} onSent={() => { setMail(getMail()); }} />}
      {modal === 'mine' && <MyIdeasView onClose={() => setModal(null)} />}
      {modal === 'mail' && <MailboxView onClose={() => { setModal(null); setMail(markAllRead()); }} mail={mail} onChange={setMail} />}
    </div>
  );
}

/* ---------------------------------------------------------------- help make Chapter 4 */

function Chapter4Form({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const [scene, setScene] = useState('');
  const [dialogue, setDialogue] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [shared, setShared] = useState(false);
  const submit = async () => {
    if ((!scene.trim() && !dialogue.trim()) || sending) return;
    setSending(true);
    // always keep a copy on this device; also try to post to the shared wall
    addMail(scene.trim(), dialogue.trim());
    const res = await postWall(scene.trim(), dialogue.trim());
    setShared(!!res);
    onSent();
    setSending(false);
    setSent(true);
  };
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="panel modal-card" onClick={(e) => e.stopPropagation()}>
        {sent ? (
          <>
            <h2>Sent! 🍍💌</h2>
            <p>{shared ? 'Your idea was sent to the developer! Check “My Ideas 🐾” later to see if they replied — and you can reply back!' : 'Saved to this device’s mailbox! (The shared inbox isn’t switched on yet, so it stays on this device for now.)'}</p>
            <div className="col" style={{ gap: 10 }}>
              <button className="btn primary" onClick={() => { setScene(''); setDialogue(''); setSent(false); }}>Write another</button>
              <button className="btn" onClick={onClose}>Done</button>
            </div>
          </>
        ) : (
          <>
            <h2>Help make Chapter 4 ✏️</h2>
            <p style={{ marginTop: -6, opacity: 0.8 }}>Dream up a scene! Describe what happens, then write the dialogue. It goes up on the shared idea wall for everyone to see.</p>
            <label className="form-label">Scene — what happens?</label>
            <textarea className="form-input" rows={3} value={scene} maxLength={2000} placeholder="e.g. The cat discovers Planet Pineapple has a SECRET second moon…" onChange={(e) => setScene(e.target.value)} />
            <label className="form-label">Dialogue</label>
            <textarea className="form-input" rows={6} value={dialogue} maxLength={6000} placeholder={'Narrator: Oh no. Not AGAIN.\nPlayer: *gasps in pineapple*\nLucky: LET\u2019S GO!'} onChange={(e) => setDialogue(e.target.value)} />
            <div className="col" style={{ gap: 10, marginTop: 6 }}>
              <button className="btn primary big" disabled={(!scene.trim() && !dialogue.trim()) || sending} onClick={submit}>{sending ? 'Sending…' : 'Post to the idea wall 💌'}</button>
              <button className="btn" onClick={onClose}>Cancel</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function MailboxView({ onClose, mail, onChange }: { onClose: () => void; mail: MailItem[]; onChange: (m: MailItem[]) => void }) {
  // null = still loading; [] / list = shared wall; false = wall unavailable (device-only)
  const [wall, setWall] = useState<MailItem[] | null | false>(null);
  const [replies, setRepliesState] = useState<Record<string, string>>(() => getReplies());
  // spoiler lock — the vault stays closed until the code is entered once per device
  const [unlocked, setUnlocked] = useState(() => isVaultUnlocked());
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  useEffect(() => { if (unlocked) fetchWall().then((w) => setWall(w === null ? false : w)); }, [unlocked]);
  // compare digits only, so autofill / stray spaces can't block a correct code
  const digits = (v: string) => (v || '').replace(/\D/g, '');
  const doUnlock = () => { setVaultUnlocked(); setUnlocked(true); setWrong(false); };
  const onCodeChange = (v: string) => {
    setCode(v); setWrong(false);
    if (digits(v) === digits(getVaultCode())) doUnlock(); // auto-unlock the moment it matches
  };
  const tryUnlock = () => {
    if (digits(code) === digits(getVaultCode())) doUnlock();
    else { setWrong(true); setCode(''); }
  };

  if (!unlocked) {
    return (
      <div className="modal-back" onClick={onClose}>
        <div className="panel modal-card" onClick={(e) => e.stopPropagation()}>
          <h2>🔒 Mailbox Vault</h2>
          <p style={{ marginTop: -6, opacity: 0.85 }}>Enter the vault code to see the Chapter 4 ideas. (Spoilers live in here!) <span style={{ opacity: 0.5, fontSize: 12 }}>v2</span></p>
          <input
            className="form-input vault-mask" inputMode="numeric" type="text" value={code} autoFocus
            name="pcph-vault" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
            placeholder="• • • • •" style={{ textAlign: 'center', letterSpacing: '0.3em', fontSize: 22 }}
            onChange={(e) => onCodeChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') tryUnlock(); }}
          />
          {wrong && <p style={{ color: '#e5484d', fontWeight: 700, margin: '8px 0 0' }}>Nope! Wrong code. 🍍</p>}
          <div className="col" style={{ gap: 10, marginTop: 10 }}>
            <button className="btn primary big" onClick={tryUnlock}>Unlock 🔓</button>
            <button className="btn" onClick={onClose}>Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  const shared = Array.isArray(wall);
  const list = shared ? (wall as MailItem[]) : mail;
  const onReply = (id: number, text: string) => {
    if (!text.trim()) return;
    if (shared) {
      postReply(id, text.trim()).then((w) => { if (w) setWall(w); else window.alert('Couldn’t post the reply — try again in a moment.'); });
    } else {
      setRepliesState(setReply(id, text));
    }
  };
  const onDelete = (id: number) => {
    if (!window.confirm('Delete this idea? This can’t be undone.')) return;
    if (shared) {
      // authorized by the same vault code already used to open the Mailbox
      deleteWall(id, getVaultCode()).then((w) => { if (w) setWall(w); else window.alert('Couldn’t delete — try again in a moment.'); });
    } else {
      onChange(removeMail(id));
    }
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="panel modal-card" onClick={(e) => e.stopPropagation()}>
        <h2>📬 Chapter 4 Mailbox</h2>
        <p className="dev-note" style={{ textAlign: 'left', margin: '-4px 0 6px' }}>
          {wall === null ? '…loading the idea wall…' : shared ? '🌍 Shared idea wall — everyone who plays can see these!' : '📵 Showing this device only (the shared wall isn’t set up yet).'}
        </p>
        {list.length === 0 ? (
          <p style={{ opacity: 0.8 }}>No ideas yet! Tap “Help make Chapter 4” to send one. 🍍</p>
        ) : (
          <>
            <p style={{ marginTop: -6, opacity: 0.8 }}>{list.length} idea{list.length === 1 ? '' : 's'} so far:</p>
            <div className="mail-list">
              {list.map((m) => (
                <MailRow key={m.id} m={m} shared={shared} reply={replies[String(m.id)]} onReply={onReply} onDelete={onDelete} />
              ))}
            </div>
          </>
        )}
        <button className="btn big" style={{ marginTop: 10 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

/** One idea in the mailbox. On the shared wall it shows a reply thread anyone can add to;
 *  device-only it keeps a single editable reply. */
function MailRow({ m, shared, reply, onReply, onDelete }: { m: MailItem; shared: boolean; reply?: string; onReply: (id: number, text: string) => void; onDelete: (id: number) => void }) {
  const [replying, setReplying] = useState(false);
  const [text, setText] = useState(shared ? '' : (reply || ''));
  const thread = m.replies || [];
  const send = () => {
    if (!text.trim()) return;
    onReply(m.id, text);
    if (shared) setText('');            // thread grows; clear the box
    setReplying(false);
  };
  const openReply = () => { setText(shared ? '' : (reply || '')); setReplying(true); };
  return (
    <div className="mail-item">
      <div className="mail-scene">{m.scene || '(no scene)'}{m.name ? ` — ${m.name}` : ''}</div>
      {m.dialogue && <pre className="mail-dialogue">{m.dialogue}</pre>}
      {shared && thread.length > 0 && (
        <div className="mail-thread">
          {thread.map((r, i) => <div key={i} className="mail-reply">💬 {r.text}</div>)}
        </div>
      )}
      {!shared && reply && !replying && (
        <div className="mail-reply"><b>Your reply:</b> {reply}</div>
      )}
      {replying && (
        <div className="mail-reply-edit">
          <textarea className="form-input" rows={2} value={text} maxLength={1000} placeholder={shared ? 'Write a reply for everyone…' : 'Write a reply…'} onChange={(e) => setText(e.target.value)} />
          <div className="mail-reply-btns">
            <button className="btn primary" onClick={send}>{shared ? 'Send reply' : 'Save reply'}</button>
            <button className="btn ghost" onClick={() => { setText(shared ? '' : (reply || '')); setReplying(false); }}>Cancel</button>
          </div>
        </div>
      )}
      <div className="mail-foot">
        <span>{new Date(m.at).toLocaleDateString()}</span>
        <span className="mail-foot-btns">
          {!replying && <button className="btn ghost mail-del" onClick={openReply}>{shared ? '💬 Reply' : (reply ? '✏️ Edit reply' : '💬 Reply')}</button>}
          <button className="btn ghost mail-del" onClick={() => onDelete(m.id)}>🗑 Delete</button>
        </span>
      </div>
    </div>
  );
}

/** A player's own ideas + the dev's replies — no code needed, and only their own ideas show. */
function MyIdeasView({ onClose }: { onClose: () => void }) {
  const [wall, setWall] = useState<MailItem[] | null | false>(null); // null loading, false unavailable
  const [nick, setNickState] = useState(() => getNick());
  const myIds = useMemo(() => new Set(getMyIdeaIds()), []);
  useEffect(() => { fetchWall().then((w) => setWall(w === null ? false : w)); }, []);

  const mine = Array.isArray(wall) ? wall.filter((m) => myIds.has(m.id)) : [];
  const sendReply = (id: number, text: string) => {
    if (!text.trim()) return;
    postReply(id, text.trim()).then((w) => { if (w) setWall(w); else window.alert('Couldn’t send — try again in a moment.'); });
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="panel modal-card" onClick={(e) => e.stopPropagation()}>
        <h2>🐾 My Ideas</h2>
        <div className="form-row" style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '2px 0 8px' }}>
          <label className="form-label" style={{ margin: 0 }}>Your name:</label>
          <input className="form-input" style={{ flex: 1 }} value={nick} maxLength={40} placeholder="(optional) so the dev knows it’s you"
            onChange={(e) => { setNickState(e.target.value); setNick(e.target.value); }} />
        </div>
        {wall === null ? (
          <p style={{ opacity: 0.8 }}>…loading your ideas…</p>
        ) : wall === false ? (
          <p style={{ opacity: 0.85 }}>The shared inbox isn’t switched on yet, so replies can’t sync. Your sent ideas are safe on this device — check back once the dev turns it on! 🍍</p>
        ) : mine.length === 0 ? (
          <p style={{ opacity: 0.85 }}>You haven’t sent any ideas yet! Tap “✏️ Help make Chapter 4” to send one, then come back to see replies. 🐾</p>
        ) : (
          <>
            <p style={{ marginTop: -4, opacity: 0.8 }}>Your {mine.length} idea{mine.length === 1 ? '' : 's'} — the dev may reply here:</p>
            <div className="mail-list">
              {mine.map((m) => (
                <div key={m.id} className="mail-item">
                  <div className="mail-scene">{m.scene || '(no scene)'}</div>
                  {m.dialogue && <pre className="mail-dialogue">{m.dialogue}</pre>}
                  {(m.replies && m.replies.length > 0)
                    ? <div className="mail-thread">{m.replies.map((r, i) => <div key={i} className="mail-reply">💬 {r.text}</div>)}</div>
                    : <div style={{ opacity: 0.6, fontSize: 13, marginTop: 6 }}>No reply yet.</div>}
                  <MyReplyBox id={m.id} onSend={sendReply} />
                </div>
              ))}
            </div>
          </>
        )}
        <button className="btn big" style={{ marginTop: 10 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function MyReplyBox({ id, onSend }: { id: number; onSend: (id: number, text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  if (!open) return <div className="mail-foot"><span /><button className="btn ghost mail-del" onClick={() => setOpen(true)}>💬 Reply to the dev</button></div>;
  return (
    <div className="mail-reply-edit">
      <textarea className="form-input" rows={2} value={text} maxLength={1000} placeholder="Write back…" onChange={(e) => setText(e.target.value)} />
      <div className="mail-reply-btns">
        <button className="btn primary" onClick={() => { onSend(id, text); setText(''); setOpen(false); }}>Send</button>
        <button className="btn ghost" onClick={() => { setText(''); setOpen(false); }}>Cancel</button>
      </div>
    </div>
  );
}

/* ================================================================== chapters */

function Chapters() {
  const hasSave = useGame((s) => s.hasSave);
  const complete = useGame((s) => s.progress.chapter1Complete);
  const chapter = useGame((s) => s.progress.chapter ?? 1);
  const ch2done = useGame((s) => !!s.progress.chapter2Complete);
  const ch3done = useGame((s) => !!s.progress.chapter3Complete);
  const ch2InProgress = chapter === 2 && !ch2done;
  const ch3InProgress = chapter === 3 && !ch3done;
  const ch1InProgress = chapter === 1 && hasSave && !complete;

  const playCh1 = () => {
    audio.unlock();
    // start fresh when there's no save, when replaying a finished game, or when currently in chapter 2
    if (!hasSave || chapter === 2 || complete) { game().newGame(); const sp = SPAWNS.living.default; catXform.x = sp[0]; catXform.z = sp[1]; catXform.rot = sp[2] ?? 0; useGame.setState({ catEmote: 'sleep' }); }
    setScreen('game');
  };
  const ch1Label = ch2done || complete ? 'Replay' : ch1InProgress ? 'Continue' : 'Play';

  return (
    <div className="screen menu-bg">
      <div className="panel">
        <h2>Chapters</h2>
        <div className="row">
          <div><b>Chapter 1 — The Pineapple Problem</b><div className="foot-note">{complete ? 'Completed ✔' : ch1InProgress ? 'In progress' : 'A cat. A hat. A door that should not exist.'}</div></div>
          <button className="btn primary" onClick={playCh1}>{ch1Label}</button>
        </div>
        <div className="row">
          <div><b>Chapter 2 — Planet Pineapple</b><div className="foot-note">{!complete ? 'Finish Chapter 1 to unlock.' : ch2done ? 'Completed ✔' : ch2InProgress ? 'In progress' : 'A museum. A portal. A very bad idea.'}</div></div>
          {!complete
            ? <button className="btn" disabled>Locked</button>
            : ch2done
              ? <button className="btn primary" onClick={() => setScreen('complete')}>View Ending</button>
              : ch2InProgress
                ? <button className="btn primary" onClick={() => { audio.unlock(); setScreen('game'); }}>Continue</button>
                : <button className="btn primary" onClick={beginChapter2}>Play</button>}
        </div>
        <div className="row">
          <div><b>Chapter 3 — The Pineapple Army</b><div className="foot-note">{!ch2done ? 'Finish Chapter 2 to unlock.' : ch3done ? 'Completed ✔' : ch3InProgress ? 'In progress' : 'A well. An army. The Meowy Way.'}</div></div>
          {!ch2done
            ? <button className="btn" disabled>Locked</button>
            : ch3done
              ? <button className="btn primary" onClick={() => setScreen('complete')}>View Ending</button>
              : ch3InProgress
                ? <button className="btn primary" onClick={() => { audio.unlock(); setScreen('game'); }}>Continue</button>
                : <button className="btn primary" onClick={beginChapter3}>Play</button>}
        </div>
        <div className="row">
          <div><b>Chapter 4 — ???</b><div className="foot-note">{ch3done ? 'The journey continues… soon.' : 'Finish Chapter 3 to unlock.'}</div></div>
          <button className="btn" disabled={!ch3done} onClick={() => setScreen('comingsoon')}>Coming Soon</button>
        </div>
        <div style={{ height: 10 }} />
        <button className="btn ghost" onClick={() => setScreen('menu')}>← Back</button>
      </div>
    </div>
  );
}

/* ================================================================== settings */

function Seg<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o} className={value === o ? 'on' : ''} onClick={() => { onChange(o); audio.click(); }}>{o}</button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button className={`btn ${on ? 'mint' : ''}`} onClick={() => { onChange(!on); audio.click(); }}>{on ? 'On' : 'Off'}</button>;
}

function SettingsControls() {
  const s = useGame((x) => x.settings);
  const set = useGame((x) => x.setSettings);
  return (
    <>
      <div className="row"><span>🎵 Music</span><input type="range" min={0} max={1} step={0.05} value={s.music} onChange={(e) => { set({ music: +e.target.value }); audio.applyVolumes(); }} /></div>
      <div className="row"><span>🔊 Sound</span><input type="range" min={0} max={1} step={0.05} value={s.sfx} onChange={(e) => { set({ sfx: +e.target.value }); audio.applyVolumes(); }} onMouseUp={() => audio.pop()} /></div>
      <div className="row"><span>💬 Text Speed</span><Seg options={['slow', 'normal', 'fast', 'instant'] as const} value={s.textSpeed} onChange={(v) => set({ textSpeed: v })} /></div>
      <div className="row"><span>✨ Graphics</span><Seg options={['low', 'high'] as const} value={s.quality} onChange={(v) => set({ quality: v })} /></div>
      <div className="row"><span>🎬 Reduce Motion</span><Toggle on={s.reduceMotion} onChange={(v) => set({ reduceMotion: v })} /></div>
      <div className="row"><span>🔆 Hints (sparkles)</span><Toggle on={s.hints} onChange={(v) => set({ hints: v })} /></div>
    </>
  );
}

function Settings() {
  return (
    <div className="screen menu-bg">
      <div className="panel">
        <h2>Settings</h2>
        <SettingsControls />
        <div className="row"><span>Erase Save</span><button className="btn coral" onClick={() => { if (confirm('Erase your saved game?')) { game().resetAll(); } }}>Erase</button></div>
        <div style={{ height: 10 }} />
        <button className="btn ghost" onClick={() => setScreen('menu')}>← Back</button>
      </div>
    </div>
  );
}

/* ================================================================== dialogue */

function DialogueBox() {
  const line = useGame((s) => s.line);
  const speed = useGame((s) => s.settings.textSpeed);
  const [shown, setShown] = useState(0);
  const full = line?.text ?? '';

  useEffect(() => {
    if (!line) return;
    if (speed === 'instant') { setShown(full.length); return; }
    setShown(0);
    const per = speed === 'slow' ? 46 : speed === 'fast' ? 11 : 24;
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setShown(i);
      if (i % 2 === 0) audio.blip(line.speaker);
      if (i >= full.length) window.clearInterval(id);
    }, per);
    return () => window.clearInterval(id);
  }, [full, speed, line]);

  if (!line) return null;
  const done = shown >= full.length;
  const name = line.name || SPEAKER_NAME[line.speaker];
  const click = () => { if (!done) setShown(full.length); else advance(); };
  return (
    <div className="dialogue" onClick={click}>
      <div className={`who ${line.speaker}`}>{name}</div>
      <div className={`text ${line.shout ? 'shout' : ''} ${line.action ? 'action' : ''}`}>{full.slice(0, shown)}</div>
      {line.translation && done && <div className="trans">“{line.translation}”</div>}
      {done && <div className="next">▼</div>}
    </div>
  );
}

function Choices() {
  const choices = useGame((s) => s.choices);
  if (!choices) return null;
  return (
    <div className="choices">
      {choices.map((c, i) => (
        <button key={i} className="choice" onClick={() => { const r = game().choiceResolve; if (r) r(i); }}>
          {c.icon && <span style={{ fontSize: 22 }}>{c.icon}</span>}
          <span>{c.text}{c.sub && <span className="sub"> {c.sub}</span>}</span>
        </button>
      ))}
    </div>
  );
}

/* ================================================================== toasts / confetti / minigame */

function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind || ''}`}><span className="ic">{t.icon}</span><span>{t.text}</span></div>
      ))}
    </div>
  );
}

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 70 }).map(() => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.3,
        dur: 1.4 + Math.random() * 1.3,
        col: ['#ffd24a', '#ff8f7a', '#a8e6cf', '#c9b8ff', '#9fdcff'][Math.floor(Math.random() * 5)],
        rot: Math.random() * 360,
      })),
    [],
  );
  return (
    <>
      {bits.map((b, i) => (
        <i key={i} style={{ left: b.left + '%', background: b.col, animationDuration: b.dur + 's', animationDelay: b.delay + 's', transform: `rotate(${b.rot}deg)` }} />
      ))}
    </>
  );
}

function ConfettiLayer() {
  const n = useGame((s) => s.confetti);
  const reduce = useGame((s) => s.settings.reduceMotion);
  const [burst, setBurst] = useState(0);
  useEffect(() => { if (n > 0) setBurst((b) => b + 1); }, [n]);
  if (reduce || burst === 0) return null;
  return <div className="confetti"><Confetti key={burst} /></div>;
}

function MinigameHud() {
  const mg = useGame((s) => s.minigame);
  const totalRef = useRef(1);
  const was = useRef(false);
  useEffect(() => {
    const on = !!mg;
    if (on && !was.current && mg) totalRef.current = mg.timeLeft;
    was.current = on;
  });
  if (!mg) return null;
  const target = mg.kind === 'toyChase' ? 'pineapple toy' : mg.kind === 'laser' ? 'red dot' : 'tissues';
  const pct = Math.max(0, Math.min(100, (mg.timeLeft / totalRef.current) * 100));
  return (
    <div className="mg-hud">
      <div className="mg-hits">{mg.hits} / {mg.needed}</div>
      <div className="mg-bar"><div style={{ width: pct + '%' }} /></div>
      <div className="pill">Tap the {target}! ⏱ {Math.ceil(mg.timeLeft)}s</div>
    </div>
  );
}

/* ================================================================== overlays */

function OverlayShell({ children }: { children: ReactNode }) {
  return (
    <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) useGame.setState({ overlay: null }); }}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn close" onClick={() => useGame.setState({ overlay: null })}>✕</button>
        {children}
      </div>
    </div>
  );
}

const ROOM_LABEL: Record<string, string> = { living: 'Living Room', kitchen: 'Kitchen', bedroom: 'Bedroom', bathroom: 'Bathroom', self: 'Tap Yourself' };

function TasksOverlay() {
  const tasks = useGame((s) => s.progress.tasks);
  const hints = useGame((s) => s.settings.hints);
  const count = useGame((s) => s.taskCount());
  const groups = ['living', 'kitchen', 'bedroom', 'bathroom', 'self'];
  return (
    <OverlayShell>
      <h2>Cat Things — {count} / {TASK_GOAL}</h2>
      {count >= TASK_GOAL
        ? <p style={{ color: '#3aa655', fontWeight: 600 }}>Goal reached! The Mysterious Door is unlocked. 🚪 (Keep doing more if you like!)</p>
        : <p style={{ opacity: 0.75 }}>Do any {TASK_GOAL} cat things to open the door — repeats count too!</p>}
      {groups.map((room) => {
        const list = TASKS.filter((t) => t.room === room);
        return (
          <div className="task-group" key={room}>
            <h3>{ROOM_LABEL[room]} ({list.filter((t) => tasks.includes(t.id)).length}/{list.length})</h3>
            {list.map((t) => {
              const done = tasks.includes(t.id);
              return (
                <div className={`task-item ${done ? 'done' : ''}`} key={t.id}>
                  <span className="box">{done ? '✔' : ''}</span>
                  <span>{done ? t.name : hints ? t.hint : '???'}</span>
                </div>
              );
            })}
          </div>
        );
      })}
    </OverlayShell>
  );
}

function InventoryOverlay() {
  const items = useGame((s) => s.progress.items);
  const minisFound = useGame((s) => s.progress.tasks.filter((t) => t.startsWith('mini_')).length);
  if (items.length === 0) return <OverlayShell><h2>Treasures</h2><p>Nothing yet. Go cause some chaos.</p></OverlayShell>;
  return (
    <OverlayShell>
      <h2>Treasures</h2>
      <div className="inv-grid">
        {items.map((id) => {
          const it = ITEMS[id];
          if (!it) return null;
          return (
            <div className="inv" key={id}>
              <div className="em">{it.icon}</div>
              <div className="nm">{it.name}{id === 'minis' ? ` (${minisFound}/6)` : ''}</div>
              <div className="ds">{it.desc}</div>
            </div>
          );
        })}
      </div>
    </OverlayShell>
  );
}

const SELF_ACTIONS: { id: string; label: string; icon: string; run: (s: ScriptAPI) => Promise<void> }[] = [
  { id: 'cat_meow', label: 'Meow at Nothing', icon: '🔊', run: async (s) => { await s.cat('MEOW. At the wall. With total conviction.', 'MEOW!', 'meow'); await s.n('You meowed at absolutely nothing for nine seconds. A classic performance.', 'calm'); s.task('cat_meow'); } },
  { id: 'cat_groom', label: 'Groom Yourself', icon: '👅', run: async (s) => { s.sfx('purr'); await s.cat('Must maintain the floof. Always the floof.', 'lick lick', 'groom'); await s.n('Fifteen minutes of grooming. You missed the one spot you can never reach. You always do.', 'calm'); s.task('cat_groom'); } },
  { id: 'cat_hat', label: 'Straighten Your Hat', icon: '🍍', run: async (s) => { await s.cat('The hat must sit at EXACTLY the perfect angle.', 'Mrp.', 'proud'); await s.n('You adjusted a hat that was already perfect. It is now, somehow, more perfect.', 'calm'); s.task('cat_hat'); } },
  { id: 'cat_zoomies', label: 'Do the Zoomies', icon: '💨', run: async (s) => { s.shake(0.4); await s.cat('3AM ENERGY. DEPLOYED AT 2PM.', 'MRP MRP!', 'zoomies'); await s.n('You sprinted in a circle for no reason and stopped as if nothing happened. Majestic. Unhinged.', 'annoyed'); s.task('cat_zoomies'); } },
  { id: 'cat_hairball', label: 'Cough a Hairball', icon: '🫠', run: async (s) => { s.sfx('hairball'); await s.act('*HHHRK… HHHRK…*', 'surprised'); await s.n('…Lovely. Right on the clean rug, too. Impeccable aim, as always.', 'annoyed'); s.task('cat_hairball'); } },
  { id: 'narrator_poke', label: 'Annoy the Narrator', icon: '😼', run: async (s) => { await s.cat('*boops the narrator*', 'boop', 'paw'); await s.n('Do not poke me. I am a disembodied voice. There is nothing to poke.', 'annoyed'); await s.cat('*boops again, smugly*', 'boop boop', 'smug'); await s.n('STOP. …Fine. You win. You always win, you small menace. Task complete.', 'furious'); s.task('narrator_poke'); } },
];

function CatMenuOverlay() {
  const items = useGame((s) => s.progress.items);
  const flags = useGame((s) => s.progress.flags);
  const tasks = useGame((s) => s.progress.tasks);
  const [tab, setTab] = useState<'do' | 'acc'>('do');
  const wearables = ['hat', 'collar', 'bow', 'boots'];
  const toggle = (id: string) => {
    audio.click();
    game().setFlag('off_' + id, !flags['off_' + id] ? true : false);
    game().save();
  };
  return (
    <OverlayShell>
      <h2>The Cat</h2>
      <div className="tabs">
        <div className={`tab ${tab === 'do' ? 'on' : ''}`} onClick={() => setTab('do')}>Do a Cat Thing</div>
        <div className={`tab ${tab === 'acc' ? 'on' : ''}`} onClick={() => setTab('acc')}>Accessories</div>
      </div>
      {tab === 'do' ? (
        <div className="cat-action">
          {SELF_ACTIONS.map((a) => {
            const done = tasks.includes(a.id);
            return (
              <button key={a.id} className={`btn ${done ? 'mint' : ''}`} onClick={() => { useGame.setState({ overlay: null }); run(a.run); }}>
                <span style={{ fontSize: 22 }}>{a.icon}</span> {a.label} {done && '✔'}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="acc-grid">
          {wearables.map((id) => {
            const owned = items.includes(id);
            const on = owned && !flags['off_' + id];
            return (
              <div key={id} className={`acc ${owned ? (on ? 'on' : 'off') : 'off'}`} onClick={() => owned && toggle(id)} style={{ cursor: owned ? 'pointer' : 'default' }}>
                <div className="em">{ITEMS[id]?.icon}</div>
                <div className="nm">{ITEMS[id]?.name}</div>
                <div className="ds">{owned ? (on ? 'Wearing' : 'Tap to wear') : 'Not yet found'}</div>
              </div>
            );
          })}
        </div>
      )}
    </OverlayShell>
  );
}

function PauseOverlay() {
  const toMenu = () => { game().save(); useGame.setState({ overlay: null }); setScreen('menu'); };
  return (
    <OverlayShell>
      <h2>Paused</h2>
      <SettingsControls />
      <div style={{ height: 14 }} />
      <div className="col" style={{ gap: 10 }}>
        <button className="btn primary big" onClick={() => useGame.setState({ overlay: null })}>Resume</button>
        <button className="btn" onClick={toMenu}>Save & Main Menu</button>
      </div>
    </OverlayShell>
  );
}

function Overlays() {
  const overlay = useGame((s) => s.overlay);
  if (!overlay) return null;
  if (overlay === 'tasks') return <TasksOverlay />;
  if (overlay === 'inventory') return <InventoryOverlay />;
  if (overlay === 'catmenu') return <CatMenuOverlay />;
  if (overlay === 'pause') return <PauseOverlay />;
  return null;
}

/* ================================================================== game screen */

function Game() {
  const objective = useGame((s) => s.objective);
  const count = useGame((s) => s.taskCount());
  const beat = useGame((s) => s.progress.beat);
  const hover = useGame((s) => s.hover);
  const bubble = useGame((s) => s.catBubble);
  const crack = useGame((s) => !!s.stage.screenCrack);
  const iris = useGame((s) => s.iris);
  const busy = useGame((s) => s.busy);
  const line = useGame((s) => s.line);

  // resume the story once when the game screen mounts
  useEffect(() => {
    const p = game().progress;
    if (p.catPos) { catXform.x = p.catPos[0]; catXform.z = p.catPos[1]; }
    // Chapter 3
    if ((p.chapter ?? 1) === 3) {
      if (p.beat === 'c3_done' || p.chapter3Complete) { setScreen('complete'); return; }
      run((s) => resumeChapter3(s, p.beat));
      return;
    }
    // Chapter 2
    if ((p.chapter ?? 1) === 2) {
      if (p.beat === 'c2_done' || p.chapter2Complete) { setScreen('complete'); return; }
      run((s) => resumeChapter2(s, p.beat));
      return;
    }
    // Chapter 1
    if (p.beat === 'done' || p.chapter1Complete) { setScreen('complete'); return; }
    if (p.beat === 'intro') run(intro);
    else if (ADVENTURE.includes(p.beat)) run((s) => resumeAdventure(s, p.beat));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keyboard: advance dialogue / pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); }
      else if (e.key === 'Escape') {
        const g = game();
        if (g.overlay) useGame.setState({ overlay: null });
        else useGame.setState({ overlay: 'pause' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // WASD / arrow keys: walk the cat freely around the current location
  useEffect(() => {
    const keys = new Set<string>();
    const apply = () => {
      const up = keys.has('w') || keys.has('arrowup');
      const down = keys.has('s') || keys.has('arrowdown');
      const left = keys.has('a') || keys.has('arrowleft');
      const right = keys.has('d') || keys.has('arrowright');
      moveInput.keyx = (right ? 1 : 0) - (left ? 1 : 0);
      moveInput.keyz = (down ? 1 : 0) - (up ? 1 : 0); // forward (into screen) = -z
      // Q / E orbit the camera
      cameraCtl.spin = (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0);
    };
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!/^(w|a|s|d|q|e|arrowup|arrowdown|arrowleft|arrowright)$/.test(k) || isField(e.target)) return;
      e.preventDefault();
      keys.add(k); apply();
    };
    const up = (e: KeyboardEvent) => { keys.delete(e.key.toLowerCase()); apply(); };
    const clear = () => { keys.clear(); moveInput.keyx = 0; moveInput.keyz = 0; cameraCtl.spin = 0; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear); clear(); };
  }, []);

  // Roblox-style drag-to-look: right-mouse drag (desktop) or finger drag (mobile) on the 3D
  // view orbits the camera. Left click stays click-to-walk, and a plain tap still walks.
  useEffect(() => {
    let dragging = false, pid = -1, lastX = 0;
    const canDrag = () => { const g = game(); return g.screen === 'game' && !g.busy && !g.line && !g.overlay && !g.minigame; };
    const onCanvas = (t: EventTarget | null) => t instanceof HTMLElement && t.tagName === 'CANVAS';
    const dn = (e: PointerEvent) => {
      if (!onCanvas(e.target) || !canDrag()) return;
      if (e.pointerType !== 'touch' && e.button !== 2) return; // desktop: right-drag only
      dragging = true; pid = e.pointerId; lastX = e.clientX;
    };
    const mv = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return;
      const dx = e.clientX - lastX; lastX = e.clientX;
      cameraCtl.yaw += dx * 0.006;
    };
    const end = (e: PointerEvent) => { if (e.pointerId === pid) { dragging = false; pid = -1; } };
    const ctx = (e: MouseEvent) => { if (onCanvas(e.target)) e.preventDefault(); };
    window.addEventListener('pointerdown', dn);
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('contextmenu', ctx);
    return () => {
      window.removeEventListener('pointerdown', dn); window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
      window.removeEventListener('contextmenu', ctx);
    };
  }, []);

  const interactive = !busy && !line;
  return (
    <div className={`fill${hover && interactive ? ' pointing' : ''}`}>
      <Boundary fallback={(err) => <NoWebGL error={err} />}><World /></Boundary>
      <ConfettiLayer />
      <div className="hud">
        <div className="hud-top-left">
          <div className="pill"><span>🍍</span><span>Cat Things</span><span className="count">{count}/{TASK_GOAL}</span></div>
          {objective && beat !== 'done' && <div className="pill objective">🎯 {objective}</div>}
        </div>
        <div className="hud-top-right">
          <button className="icon-btn" title="Cat things" onClick={() => useGame.setState({ overlay: 'tasks' })}>📋</button>
          <button className="icon-btn" title="Treasures" onClick={() => useGame.setState({ overlay: 'inventory' })}>🎁</button>
          <button className="icon-btn" title="The cat" disabled={!interactive} onClick={() => interactive && useGame.setState({ overlay: 'catmenu' })}>😺</button>
          <button className="icon-btn" title="Pause" onClick={() => useGame.setState({ overlay: 'pause' })}>⏸</button>
        </div>
        {hover && !line && <div className="hover-tag">{hover}</div>}
        <Toasts />
        <MinigameHud />
        <MoveJoystick show={interactive} />
        <CameraButtons show={interactive} />
        {bubble && <div className="cat-bubble">{bubble}</div>}
        <div className="dialogue-wrap">
          <Choices />
          <DialogueBox />
        </div>
      </div>
      <Overlays />
      {crack && <ScreenCrack />}
      <div className={`iris ${iris}`} />
    </div>
  );
}

/** A cracked-glass overlay — the cat booped the narrator's "screen" and broke the 4th wall. */
function ScreenCrack() {
  return (
    <div className="screen-crack" aria-hidden>
      <svg viewBox="0 0 1000 620" preserveAspectRatio="none">
        <g className="crack-lines" stroke="#ffffff" fill="none" strokeLinecap="round">
          {/* impact point ~ center, jagged shards radiating out */}
          <path d="M498 300 L470 250 L430 210 L372 150 L300 70 L250 0" strokeWidth="3.5" />
          <path d="M502 300 L540 258 L585 232 L660 190 L740 120 L820 40 L880 0" strokeWidth="3.5" />
          <path d="M500 306 L472 360 L452 420 L430 520 L418 620" strokeWidth="3.5" />
          <path d="M504 304 L560 352 L612 392 L700 470 L800 560 L870 620" strokeWidth="3" />
          <path d="M496 302 L430 318 L350 330 L220 352 L80 372 L0 384" strokeWidth="3" />
          <path d="M506 300 L580 300 L680 296 L820 290 L1000 286" strokeWidth="3" />
          <path d="M498 300 L452 220 L380 180 L300 180 L250 150" strokeWidth="2" opacity="0.8" />
          <path d="M502 300 L560 220 L640 210 L720 240" strokeWidth="2" opacity="0.8" />
          <path d="M499 301 L440 400 L360 440 L280 500" strokeWidth="2" opacity="0.8" />
          {/* little rings at the impact */}
          <circle cx="500" cy="301" r="16" strokeWidth="3" />
          <circle cx="500" cy="301" r="34" strokeWidth="1.5" opacity="0.7" />
          <circle cx="500" cy="301" r="60" strokeWidth="1" opacity="0.5" />
        </g>
      </svg>
      <div className="crack-boop">🐾</div>
    </div>
  );
}

/* ================================================================== move joystick (touch) */

/** Roblox-style thumbstick for touch devices: drag to walk the cat in any direction. */
function MoveJoystick({ show }: { show: boolean }) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  if (!isMobile) return null;

  const R = 56; // max thumb travel in px
  const set = (dx: number, dy: number) => {
    const mag = Math.hypot(dx, dy);
    const cl = mag > R ? R / mag : 1;
    const kx = dx * cl, ky = dy * cl;
    if (knobRef.current) knobRef.current.style.transform = `translate(${kx}px, ${ky}px)`;
    moveInput.joyx = kx / R;
    moveInput.joyz = ky / R; // down on screen = +z
  };
  const reset = () => {
    activeId.current = null;
    moveInput.joyx = 0; moveInput.joyz = 0;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    if (baseRef.current) baseRef.current.classList.remove('active');
  };
  const onDown = (e: React.PointerEvent) => {
    if (activeId.current !== null) return;
    activeId.current = e.pointerId;
    origin.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    baseRef.current?.classList.add('active');
    set(0, 0);
  };
  const onMove = (e: React.PointerEvent) => {
    if (activeId.current !== e.pointerId) return;
    set(e.clientX - origin.current.x, e.clientY - origin.current.y);
  };
  const onUp = (e: React.PointerEvent) => { if (activeId.current === e.pointerId) reset(); };

  return (
    <div
      ref={baseRef}
      className="joystick"
      style={{ opacity: show ? 1 : 0, pointerEvents: show ? 'auto' : 'none' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div ref={knobRef} className="joystick-knob" />
    </div>
  );
}

/** Rotate-the-camera buttons (press and hold). Works on touch and mouse. */
function CameraButtons({ show }: { show: boolean }) {
  const hold = (dir: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    cameraCtl.spin = dir;
  };
  const release = () => { cameraCtl.spin = 0; };
  return (
    <div className="cam-btns" style={{ opacity: show ? 1 : 0, pointerEvents: show ? 'auto' : 'none' }}>
      <button className="cam-btn" title="Rotate left (Q)" aria-label="Rotate camera left"
        onPointerDown={hold(-1)} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}>↺</button>
      <button className="cam-btn" title="Rotate right (E)" aria-label="Rotate camera right"
        onPointerDown={hold(1)} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}>↻</button>
    </div>
  );
}

/* ================================================================== complete / coming soon */

function StatueCanvas() {
  const x = useMemo<Xform>(() => ({ x: 0, y: 0, z: 0, rot: 0.2 }), []);
  return (
    <Canvas camera={{ position: [0.7, 1.0, 3.6], fov: 30 }} onCreated={({ camera }) => camera.lookAt(0, 0.5, 0)} dpr={[1, 1.6]} gl={GL_OPTS} style={{ height: 200 }}>
      <hemisphereLight args={['#fff6e0', '#c9a8d8', 1.5]} />
      <directionalLight position={[2, 6, 4]} intensity={2.2} />
      <KittyCat xform={x} coat={KCOATS.pineCat} emote="proud" hat collar bow boots scale={2.2} />
    </Canvas>
  );
}

function Complete() {
  const chapter = useGame((s) => s.progress.chapter ?? 1);
  return chapter === 3 ? <CompleteCh3 /> : chapter === 2 ? <CompleteCh2 /> : <CompleteCh1 />;
}

function CompleteCh1() {
  const count = useGame((s) => s.taskCount());
  const items = useGame((s) => s.progress.items.length);
  const replay = () => { game().newGame(); setScreen('game'); };
  return (
    <div className="screen complete-bg">
      <ConfettiLayer />
      <div className="panel museum">
        <h2>Chapter 1 Complete!</h2>
        <p style={{ marginTop: -8, fontWeight: 600 }}>“The Pineapple Problem”</p>
        {isMobile ? <StaticCat /> : <Boundary fallback={null}><StatueCanvas /></Boundary>}
        <p style={{ fontWeight: 700, fontSize: 20 }}>You survived the pineapple problem.</p>
        <p style={{ marginTop: -6, fontStyle: 'italic', opacity: 0.85 }}>…Or did you?</p>
        <div className="stat-row">
          <div className="stat"><b>{count}</b>cat things</div>
          <div className="stat"><b>{items}</b>treasures</div>
          <div className="stat"><b>1</b>mystery prize</div>
        </div>
        <div className="col" style={{ gap: 10 }}>
          <button className="btn primary big" onClick={beginChapter2}>Start Chapter 2 →</button>
          <button className="btn" onClick={replay}>Replay Chapter 1</button>
          <button className="btn" onClick={() => setScreen('menu')}>Main Menu</button>
        </div>
      </div>
    </div>
  );
}

function CompleteCh2() {
  return (
    <div className="screen coming-bg">
      <ConfettiLayer />
      <div className="panel museum">
        <h2>Chapter 2 Complete!</h2>
        <p style={{ marginTop: -8, fontWeight: 600 }}>“Planet Pineapple”</p>
        <p className="title-font" style={{ fontSize: 24, color: 'var(--pine)', margin: '2px 0' }}>TO BE CONTINUED…</p>
        {/* the exhausted trio */}
        <div className="ending-trio" aria-hidden>
          <div className="et"><div className="ic">🐈‍⬛</div><div className="lb">You</div></div>
          <div className="et"><div className="ic">🐶</div><div className="lb">Lucky</div></div>
          <div className="et"><div className="ic">😵‍💫</div><div className="lb">Narrator</div></div>
        </div>
        <div className="coming-banner" style={{ margin: '4px auto' }}>Chapter 3 — Coming Soon</div>
        <div className="dialogue" style={{ textAlign: 'left', marginTop: 4 }}>
          <div className="who narrator">Narrator</div>
          <div className="text" style={{ color: 'var(--ink)' }}>“Please. No more pineapples.”</div>
        </div>
        <div className="dialogue" style={{ textAlign: 'left' }}>
          <div className="who cat">You (a cat)</div>
          <div className="text action" style={{ color: 'var(--ink)' }}>*proudly holds up a pineapple* 🍍</div>
        </div>
        <div className="dialogue" style={{ textAlign: 'left' }}>
          <div className="who narrator">Narrator</div>
          <div className="text" style={{ color: 'var(--ink)' }}>“…”</div>
        </div>
        <div className="dialogue" style={{ textAlign: 'left' }}>
          <div className="who narrator">Narrator</div>
          <div className="text shout" style={{ color: 'var(--ink)' }}>“I SAID NO MORE PINEAPPLES!”</div>
        </div>
        <div className="col" style={{ gap: 10, marginTop: 6 }}>
          <button className="btn primary big" onClick={beginChapter3}>Start Chapter 3 →</button>
          <button className="btn" onClick={beginChapter2}>Replay Chapter 2</button>
          <button className="btn" onClick={() => setScreen('chapters')}>Chapter Select</button>
          <button className="btn" onClick={() => setScreen('menu')}>Main Menu</button>
        </div>
      </div>
    </div>
  );
}

function CompleteCh3() {
  return (
    <div className="screen coming-bg">
      <ConfettiLayer />
      <div className="panel museum">
        <h2>Chapter 3 Complete!</h2>
        <p style={{ marginTop: -8, fontWeight: 600 }}>“The Pineapple Army”</p>
        <p className="title-font" style={{ fontSize: 24, color: 'var(--pine)', margin: '2px 0' }}>TO BE CONTINUED…</p>
        {/* the gang, now with a pineapple overlord */}
        <div className="ending-trio" aria-hidden>
          <div className="et"><div className="ic">🐈‍⬛</div><div className="lb">You</div></div>
          <div className="et"><div className="ic">🐶</div><div className="lb">Lucky</div></div>
          <div className="et"><div className="ic">🍍</div><div className="lb">Overlord</div></div>
          <div className="et"><div className="ic">😵‍💫</div><div className="lb">Narrator</div></div>
        </div>
        <div className="coming-banner" style={{ margin: '4px auto' }}>Chapter 4 — Coming Soon</div>
        <div className="dialogue" style={{ textAlign: 'left', marginTop: 4 }}>
          <div className="who overlord" style={{ background: 'var(--pine)' }}>Large Pineapple</div>
          <div className="text" style={{ color: 'var(--ink)' }}>“YOU SHALL BE MY RIGHT-HAND EARTHLING!”</div>
        </div>
        <div className="dialogue" style={{ textAlign: 'left' }}>
          <div className="who narrator">Narrator</div>
          <div className="text shout" style={{ color: 'var(--ink)' }}>“THAT’S NOT EVEN A JOB TITLE!”</div>
        </div>
        <div className="col" style={{ gap: 10, marginTop: 6 }}>
          <button className="btn primary big" onClick={beginChapter3}>Replay Chapter 3</button>
          <button className="btn" onClick={() => setScreen('chapters')}>Chapter Select</button>
          <button className="btn" onClick={() => setScreen('menu')}>Main Menu</button>
        </div>
      </div>
    </div>
  );
}

function ComingSoon() {
  return (
    <div className="screen coming-bg">
      <div className="panel">
        <div className="coming-banner">A new adventure is growing</div>
        <h2>Chapter 4</h2>
        <p className="title-font" style={{ fontSize: 34, color: 'var(--pine)', margin: '2px 0 6px' }}>COMING SOON…</p>
        <div className="coming-mystery" aria-hidden>
          <div className="cm-cat">🐈‍⬛</div>
          <div className="cm-hat">🍍</div>
          <div className="cm-q">?</div>
        </div>
        <div className="dialogue" style={{ textAlign: 'left', marginTop: 4 }}>
          <div className="who narrator">Narrator</div>
          <div className="text" style={{ color: 'var(--ink)' }}>“Please. No more pineapples.”</div>
        </div>
        <div className="col" style={{ gap: 10, marginTop: 6 }}>
          <button className="btn primary big" onClick={() => setScreen('menu')}>Back to Main Menu</button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== root */

export function App() {
  const screen = useGame((s) => s.screen);
  const sceneId = useGame((s) => s.progress.scene);
  const music = useGame((s) => s.settings.music);
  const sfx = useGame((s) => s.settings.sfx);

  // audio unlock on first interaction
  useEffect(() => {
    const u = () => { audio.unlock(); audio.applyVolumes(); };
    window.addEventListener('pointerdown', u);
    window.addEventListener('keydown', u);
    return () => { window.removeEventListener('pointerdown', u); window.removeEventListener('keydown', u); };
  }, []);

  useEffect(() => { audio.applyVolumes(); }, [music, sfx]);

  // lightweight debug/test hook (harmless; this is a client-only game)
  useEffect(() => {
    (window as unknown as { PCPH?: unknown }).PCPH = {
      game, run, beginAdventure, beginChapter2, resumeChapter2, chapter2HeadHome, beginChapter3, resumeChapter3, catXform, moveInput, cameraCtl,
      completeAllTasks: () => game().setProgress((p) => ({ ...p, tasks: TASKS.map((t) => t.id), deeds: TASKS.length, beat: 'house' })),
    };
  }, []);

  // music per screen / scene
  useEffect(() => {
    if (screen === 'game') audio.setMusic(SCENES[sceneId].music);
    else if (screen === 'complete') audio.setMusic('ending');
    else audio.setMusic('menu');
  }, [screen, sceneId]);

  return (
    <div className="app">
      {screen === 'menu' && <MainMenu />}
      {screen === 'chapters' && <Chapters />}
      {screen === 'settings' && <Settings />}
      {screen === 'game' && <Game />}
      {screen === 'complete' && <Complete />}
      {screen === 'comingsoon' && <ComingSoon />}
    </div>
  );
}
