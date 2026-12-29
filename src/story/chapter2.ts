// Chapter 2 — "Planet Pineapple".
// Continuous cutscene with choices, broken into beats so a refresh resumes in place.
// Dialogue follows the Chapter 2 script exactly. The cat stays nonverbal: every "Player:" line
// is delivered as a meow with the line shown as its translation.
import type { ScriptAPI } from '../engine/script';
import type { Beat } from '../engine/types';

/** Smoothly ramp a stage value from a→b over ms (instant under the test auto-runner). */
async function ramp(s: ScriptAPI, key: string, a: number, b: number, ms: number) {
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    s.stage(key, a + (b - a) * (i / steps));
    await s.wait(ms / steps);
  }
}

/* ------------------------------------------------------------------ Scene 1: Going Home */

async function homeScene(s: ScriptAPI) {
  s.stage('ch2owner', 'desk');
  s.stage('ch2lucky', false);
  s.objective('A quiet evening at home');
  s.shot('computer');
  await s.wait(400);
  await s.n('Home again, safe and sound. A perfectly normal evening.', 'calm');
  await s.n('The human sat down at her computer and looked up… the space museum.', 'curious');
  await s.act('*notices the screen and paws at the computer*', 'paw');
  await s.say('owner', 'Do you want to go to the space museum?', { mood: 'calm' });
  await s.cat('Yes!', 'Mrow!', 'excited');
  await s.say('owner', 'Okay! We’ll go tomorrow on Tuesday morning.', { mood: 'calm' });
  await s.n('Please tell me you’re not going to go to Planet Pineapple. PLEASE!', 'furious', true);
  s.shot(null);
  s.stage('ch2owner', false);
}

/* ------------------------------------------------------------------ Scene 2: Meeting Lucky */

async function luckyScene(s: ScriptAPI) {
  await s.goto('town', 'living');
  s.stage('ch2lucky', true); // Chapter 2 stages its own Lucky (the Chapter 1 one is hidden)
  s.objective('Go outside to meet Lucky');
  await s.wait(350);
  await s.walk(0.0, 1.9); // stand just in front of Lucky
  s.shot('lucky');
  await s.say('lucky', 'I knew you would come back! I’m going to the museum tomorrow. Are you going?', { mood: 'calm' });
  const pick = await s.choose([
    { text: 'DUHH! OF COURSE I’M COMING!', sub: '(an eager meow)' },
    { text: 'In all the pineapple land, YES!', sub: '(an eager meow)' },
  ]);
  if (pick === 0) {
    await s.cat('DUHH! OF COURSE I’M COMING!', 'MROW!', 'excited');
    await s.say('lucky', 'Yay! See you tomorrow!', { mood: 'calm' });
  } else {
    await s.cat('In all the pineapple land, YES!', 'MRROW!', 'sparkle');
    await s.say('lucky', 'HAHA! I knew you’d say that!', { mood: 'calm' });
    await s.n('PLEASE NOT ANOTHER PINEAPPLE-OBSESSED CREATURE! PLEASE, LUCKY!', 'furious', true);
    await s.say('lucky', 'You know, you’re making me love pineapples.', { mood: 'calm' });
    await s.n('…', 'defeated');
    await s.n('I HAD FAITH IN YOU. THE ONE THING I WISHED NOT TO HAPPEN!', 'furious', true);
  }
  await s.say('lucky', 'Well, anyway, see you at Planet Pineapple tomorrow!', { mood: 'calm' });
  // a crow flies by
  s.stage('crow', true);
  s.shot(null);
  s.sfx('swoosh');
  await s.wait(300);
  await s.n('HEY! WATCH IT!', 'angry', true);
  await s.act('*bounces back, startled*', 'surprised');
  await s.n('Okay, now you’re being reasonable.', 'calm');
  await s.act('*licks their pineapple hat*', 'groom');
  await s.n('Maybe not…', 'defeated');
  s.stage('crow', false);
  s.stage('ch2lucky', false); // Lucky heads home; the cat is free to roam town for the afternoon
}

/* --------------------------------------------- free-roam: a free afternoon before nightfall */

/** Hand control back to the player in town. They explore until they choose to head home. */
async function enterRoam(s: ScriptAPI) {
  s.beat('c2_roam');
  s.flag('ch2roam', true);
  s.objective('A free afternoon! Explore town, then head home before nightfall 🌙');
  await s.n('Lucky trots off. You have the whole afternoon. Do your worst. You always do.', 'calm');
  s.save();
  // script ends here → free-roam. The "Head home for the night" spot in town resumes the story.
}

/** Called by the town "Head home for the night" hotspot: night falls, then on to the museum trip. */
export async function chapter2HeadHome(s: ScriptAPI) {
  s.flag('ch2roam', false);
  await s.goto('living', 'town');
  await s.wait(300);
  await s.n('You went home for the night. Tomorrow: the museum. What could possibly go wrong.', 'defeated');
  await runRest(s, 'c2_picnic');
}

/* ------------------------------------------------------------------ Scene 3: The Picnic Basket */

async function picnicScene(s: ScriptAPI) {
  await s.goto('town', 'living');
  s.objective('Head to the space museum');
  await s.n('The next morning — Tuesday — the human walked you toward the space museum.', 'calm');
  s.stage('picnic', true);
  await s.walk(-3.4, 1.5);
  s.shot('picnic');
  await s.wait(300);
  await s.n('On the way, you spot a picnic basket. Inside is… a pineapple. Your eyes widen.', 'suspicious');
  await s.cat('Pineapple. Unguarded. This is clearly a gift for me, personally.', 'Mweheheheh…', 'smug');
  const pick = await s.choose([
    { text: 'STEAL IT.', sub: '(one pineapple)', icon: '🍍' },
    { text: 'STEAL MORE!', sub: '(all the pineapple things)', icon: '🍍' },
  ]);
  if (pick === 0) await s.cat('STEAL IT.', 'Mrp!', 'proud');
  else await s.cat('STEAL MORE!', 'MRROW!', 'sparkle');
  s.give('picnicLoot');
  s.sfx('sparkle');
  await s.n('You take the pineapple-related items from the picnic basket. We will simply not mention this later. (We will.)', 'annoyed');
  s.stage('picnic', false);
}

/* ------------------------------------------------------------------ Scene 4: The Space Museum */

async function museumScene(s: ScriptAPI) {
  await s.goto('museum', 'town');
  s.stage('ch2lucky', true);
  s.objective('Find Lucky at the museum');
  await s.wait(350);
  await s.walk(-2.2, 1.6);
  s.shot('lucky');
  await s.say('lucky', 'I’m ready to go to Planet Pineapple! I hope my owner is done with their picnic.', { mood: 'calm' });
  await s.cat('…', '…', 'stare');
  await s.n('Who’s going to tell him…', 'defeated');
  await s.say('lucky', 'Anyways, why don’t we go to Planet Pineapple!', { mood: 'calm' });
  const pick = await s.choose([
    { text: 'I’m ready as a pineapple!', sub: '(a ready meow)' },
    { text: 'LET’S GET PINEAPPLING!', sub: '(a ready meow)' },
  ]);
  if (pick === 0) await s.cat('I’m ready as a pineapple!', 'Mrow!', 'excited');
  else await s.cat('LET’S GET PINEAPPLING!', 'MRROW!', 'zoomies');
  // the portal powers up
  s.shot('portal');
  s.sfx('swoosh');
  await ramp(s, 'portal', 0, 1, 700);
  await s.wait(200);
}

/* ------------------------------------------------------------------ Scene 5: Planet Pineapple */

async function planetScene(s: ScriptAPI) {
  await s.goto('planetpineapple', 'museum');
  s.stage('ch2lucky', true);
  s.stage('ppPortal', 0);
  s.objective('Welcome to Planet Pineapple');
  s.shot('wide');
  s.confetti();
  await s.wait(500);
  await s.n('You and Lucky jump into the portal — and land in an entire universe made of pineapples. Decorations, landscapes, whole mountains of them.', 'shocked');
  await s.cat('Nom nom nom!', 'Nom nom nom!', 'sparkle');
  await s.cat('This is AWESOME!', 'MRROW!', 'excited');
  await s.say('lucky', 'I know right!', { mood: 'calm' });
  await s.say('lucky', 'Why don’t we try to steal some of them back to the real world?!', { mood: 'calm' });
  await s.act('*ears perk straight up*', 'excited');
  const pick = await s.choose([
    { text: 'Such a good idea!', sub: '(a scheming meow)' },
    { text: 'I’M GOING TO BE RICH IN PINEAPPLES!', sub: '(a greedy meow)' },
  ]);
  if (pick === 0) await s.cat('Such a good idea!', 'Mrp!', 'smug');
  else await s.cat('I’M GOING TO BE RICH IN PINEAPPLES!', 'MRROW!', 'sparkle');
  s.shot(null);
}

/* ------------------------------------------------------------------ Scene 6: Rolo and George */

async function roloScene(s: ScriptAPI) {
  s.stage('rolo', true);
  s.stage('george', true);
  s.shot('rolo');
  await s.wait(350);
  await s.say('rolo', 'Ahh, they’re just pets. Don’t worry about them, George.', { name: '???', mood: 'calm' });
  await s.say('george', 'BUT IT’S OUR PINEAPPLE, ROLO!', { mood: 'calm' });
  await s.say('rolo', 'BUT THEY’RE HUNGRY!', { mood: 'calm' });
  await s.n('Oh dear. At this point, just run. Or don’t. We don’t care.', 'defeated');
  await s.n('DID I JUST DO A TREND? WHATEVER! JUST DO IT, OKAY?', 'annoyed', true);
  // push the enormous pineapple toward the portal
  s.shot('giant');
  s.stage('ppPortal', 1);
  await s.act('*starts shoving an ENORMOUS pineapple toward the portal*', 'zoomies');
  await ramp(s, 'giant', 0, 1, 800);
  s.shake(0.8);
  await s.say('lucky', 'I ate a little. Oops.', { name: 'Lucky (whispering)', mood: 'calm' });
  await s.n('DON’T GIVE THEM IDEAS!!!', 'furious', true);
  s.stage('rolo', false);
  s.stage('george', false);
  // jump BACK OUT of the pineapple world — through the portal to the museum (NOT home yet)
  await s.goto('museum', 'planetpineapple');
  s.stage('ch2lucky', true);
  s.stage('giant', 0);
  s.stage('ppPortal', 0);
  s.shot('wide');
  await ramp(s, 'giantHome', 0, 1, 500);
  await s.cat('That must be the size of the Eiffel Tower!', 'MRROW!', 'sparkle');
  await s.say('lucky', 'I know right!', { mood: 'calm' });
}

/* ------------------------------------------------------------------ Scene 7: The Pineapple Explosion */

async function explosionScene(s: ScriptAPI) {
  s.shot('wide');
  await s.wait(250);
  await s.n('Inside the enormous pineapple are thousands of miniature pineapple-themed objects. They spill out everywhere.', 'shocked');
  // the giant bursts into a huge pile of minis
  await ramp(s, 'giantHome', 1, 0, 300);
  s.sfx('splat');
  s.shake(1.0);
  await ramp(s, 'pile', 0, 1, 500);
  s.confetti();
  await s.say('narrator', '*GASPS.*', { action: true, mood: 'shocked' });
  await s.n('PLEASE TELL ME YOU WON’T USE IT!', 'furious', true);
  await s.n('*the narrator nearly drops dead*', 'defeated');
  await s.cat('I’LL PUT IT ON EVERY CREVICE OF MY HOUSE! THANK YOU VERY MUCH!', 'MRROW!', 'sparkle');
  await s.cat('Don’t worry, you’ll get some as well!', 'Mrp!', 'happy');
  await s.say('lucky', 'YAYYYYYYYYYYYYYYYYYYYYYYYYY!', { mood: 'calm' });
  await s.cat('This narrator is annoying.', 'Mrr.', 'smug');
  await s.say('lucky', 'What narrator?', { mood: 'calm' });
  await s.n('HEY! ALSO ME, YA DUMMY!', 'furious', true);
  await s.say('lucky', 'What was that?', { mood: 'calm' });
  await s.say('lucky', 'Well, I’d better be going!', { mood: 'calm' });
}

/* ------------------------------------------------------------------ Scene 8: The Great Pineapple Feast */

async function feastScene(s: ScriptAPI) {
  // single dramatic choice — THIS is when they actually run home
  await s.choose([{ text: 'Run home and steal the thousands of pineapples!', sub: '(obviously)', icon: '🍍' }]);
  s.stage('pile', 0);
  s.stage('giantHome', 0);
  await s.goto('living', 'town');
  s.stage('ch2lucky', true);
  s.stage('pile', 1);
  s.shot('pile');
  await s.act('*shoves A LOT of pineapple objects inside the house*', 'zoomies');
  await s.n('I CAN’T LOOK!', 'furious', true);
  await s.say('lucky', 'Why don’t we eat it all?', { mood: 'calm' });
  const eat = await s.choose([
    { text: 'OF COURSE I’LL EAT IT EVEN IF IT’S A BILLION GAZILLION TIMES!', sub: '(a hungry meow)' },
    { text: 'YEDSSSSSSSSSSSSSDDDSSSSSSSSSSS!', sub: '(a VERY hungry meow)' },
  ]);
  if (eat === 0) await s.cat('OF COURSE I’LL EAT IT EVEN IF IT’S A BILLION GAZILLION TIMES!', 'MROWW!', 'excited');
  else await s.cat('YEDSSSSSSSSSSSSSDDDSSSSSSSSSSS!', 'MRRRROW!', 'zoomies');
  // the pile shrinks as they eat
  s.shot('pile');
  let prev = 1;
  for (const v of [0.8, 0.6, 0.4, 0.25, 0.12]) { await ramp(s, 'pile', prev, v, 180); s.sfx('pop'); prev = v; }
  await s.n('The pile shrinks… and shrinks… until only 100 pineapples remain.', 'curious');
  await s.say('lucky', 'Why don’t we split it?', { mood: 'calm' });
  const split = await s.choose([
    { text: '50 / 50', sub: '(fair and square)' },
    { text: '51 / 49', sub: '(you get 51)' },
    { text: '95 / 5', sub: '(you get 95)' },
  ]);
  if (split === 0) {
    await s.cat('50 / 50.', 'Mrp.', 'happy');
    await s.say('lucky', 'Great!', { mood: 'calm' });
    await s.n('FINALLY YOU ARE FAIR BUT NOT WITH PINEAPPLES PLEASE!!', 'furious', true);
  } else if (split === 1) {
    await s.cat('51 / 49. I get 51.', 'Mrr.', 'smug');
    await s.say('lucky', 'Ugh, fine.', { mood: 'calm' });
    await s.n('WHY DO YOU NEED SO MANY?!', 'furious', true);
  } else {
    await s.cat('95 / 5. I get 95.', 'Mrr.', 'smug');
    await s.say('lucky', 'Ugh, fine.', { mood: 'calm' });
    await s.n('WHY DO YOU NEED SO MANY?!', 'furious', true);
  }
}

/* ------------------------------------------------------------------ Scene 9: The Owner Finds Out */

async function ownerScene(s: ScriptAPI) {
  s.stage('pile', 0.12);
  s.stage('ch2owner', 'stand');
  s.stage('ch2lucky', true);
  s.shot('owner');
  await s.wait(350);
  await s.say('owner', 'WHERE DID ALL MY PICNIC FOOD GO?!', { mood: 'calm' });
  const p1 = await s.choose([
    { text: 'Heh, I didn’t do anything.', sub: '(an innocent meow)' },
    { text: '…', sub: '(say nothing)' },
    { text: 'Whisper: “I ate the pineapple. Don’t tell them.”', sub: '(to Lucky)' },
  ]);
  if (p1 === 0) await s.cat('Heh, I didn’t do anything.', 'Mrp~', 'smug');
  else if (p1 === 1) await s.cat('…', '…', 'stare');
  else {
    await s.cat('I ate the pineapple. Don’t tell them.', 'mrp mrp', 'stare');
    await s.say('lucky', 'BWAHAHAHSHSHHAHAHAHHSHSSHHSHSHHSH!', { mood: 'calm' });
    await s.n('SHUSH! YOUR OWNER CAN HEAR YOU, IF YOU DIDN’T KNOW ALREADY!', 'furious', true);
  }
  await s.say('owner', 'What was that?', { mood: 'calm' });
  const p2 = await s.choose([
    { text: 'What was that?', sub: '(play it back)' },
    { text: 'Uhmmmm…', sub: '(stall)' },
    { text: '…', sub: '(freeze)' },
  ]);
  if (p2 === 0) {
    await s.cat('What was that?', 'Mrow?', 'surprised');
    await s.say('owner', 'I heard something!', { mood: 'calm' });
  } else if (p2 === 1) {
    await s.cat('Uhmmmm…', 'Mrrr…', 'stare');
    await s.say('owner', 'Why are you acting so suspicious?', { mood: 'calm' });
  } else {
    await s.cat('…', '…', 'sit');
    await s.say('owner', 'Oh, you’re being quiet now?', { mood: 'calm' });
  }
  // Lucky sneezes; a tiny pineapple rolls out
  await s.say('lucky', 'ACHOO!', { mood: 'calm' });
  s.sfx('pop');
  s.stage('tinyP', true);
  await s.wait(400);
  await s.say('owner', 'WHY IS THERE STILL A PINEAPPLE?!', { mood: 'calm' });
  await s.say('lucky', 'Oops.', { mood: 'calm' });
  await s.say('owner', 'Okay. Both of you. Explain.', { mood: 'calm' });
  await s.n('I’m done. I’m actually done.', 'defeated');
}

/* ------------------------------------------------------------------ Scene 10: Ending */

async function ending(s: ScriptAPI) {
  s.beat('c2_done');
  // the screen slowly fades to black
  s.shot('cat');
  await s.wait(300);
  await s.n('A tiny pineapple rolls across the screen.', 'defeated');
  await s.n('I need a vacation.', 'defeated');
  s.complete2();
  s.save();
  s.stage('tinyP', false);
  s.stage('ch2owner', false);
  s.stage('ch2lucky', false);
  s.stage('pile', 0);
  await s.wait(150);
  s.screen('complete');
}

/* ------------------------------------------------------------------ runner */

const SEQ: [Beat, (s: ScriptAPI) => Promise<void>][] = [
  ['c2_home', homeScene],
  ['c2_lucky', luckyScene],
  ['c2_picnic', picnicScene],
  ['c2_museum', museumScene],
  ['c2_planet', planetScene],
  ['c2_rolo', roloScene],
  ['c2_explosion', explosionScene],
  ['c2_feast', feastScene],
  ['c2_owner', ownerScene],
];

/** Run a span of the sequence [startBeat .. end], then the ending. Used for the post-roam half. */
async function runRest(s: ScriptAPI, startBeat: Beat) {
  const idx = SEQ.findIndex(([b]) => b === startBeat);
  for (let i = Math.max(0, idx); i < SEQ.length; i++) {
    const [b, fn] = SEQ[i];
    s.beat(b);
    await fn(s);
  }
  await ending(s);
}

/** Run the intro half (home + meeting Lucky), then hand control to the player for a free afternoon. */
async function runIntroHalf(s: ScriptAPI, startBeat: Beat) {
  const INTRO: Beat[] = ['c2_home', 'c2_lucky'];
  const idx = INTRO.indexOf(startBeat);
  for (let i = Math.max(0, idx); i < INTRO.length; i++) {
    const b = INTRO[i];
    const fn = SEQ.find(([bb]) => bb === b)![1];
    s.beat(b);
    await fn(s);
  }
  await enterRoam(s);
}

/** Start Chapter 2 from the beginning. */
export async function startChapter2(s: ScriptAPI) {
  await runIntroHalf(s, 'c2_home');
}

/** Resume Chapter 2 at a saved beat after a refresh. */
export async function resumeChapter2(s: ScriptAPI, beat: Beat) {
  if (beat === 'c2_home' || beat === 'c2_lucky') { await runIntroHalf(s, beat); return; }
  if (beat === 'c2_roam') {
    // re-arm the free-roam state (no replay of dialogue)
    s.flag('ch2roam', true);
    s.objective('A free afternoon! Explore town, then head home before nightfall 🌙');
    return;
  }
  await runRest(s, beat);
}
