// Chapter 1 — "The Pineapple Problem".
// Story is plain async code against the ScriptAPI (see engine/script.ts). The house is free-roam
// (80 cat things); opening the Mysterious Door starts one continuous cutscene with a few choices,
// broken into beats so a refresh can resume at the right spot. Dialogue follows the Chapter 1 guide.
import { setMilestoneHandler, type ScriptAPI } from '../engine/script';
import { TASK_GOAL } from '../data/tasks';
import type { Beat } from '../engine/types';

/* ------------------------------------------------------------------ intro */

export async function intro(s: ScriptAPI) {
  s.shot('cat');
  await s.wait(400);
  await s.n('This seems an ordinary cat.', 'calm');
  await s.n('Just a normal cat. Nothing unusual here.', 'calm');
  // the pineapple hat is revealed on the cat's head
  s.give('hat', true);
  for (let i = 0; i <= 10; i++) { s.stage('hatPop', i / 10); await s.wait(40); }
  s.sfx('sparkle');
  await s.n('Wait… what’s that?', 'curious');
  await s.n('That’s rather odd, but no big deal.', 'calm');
  // zoom out a little to take in the surroundings…
  s.shot('reveal');
  await s.wait(700);
  await s.n('Maybe the cat just likes pineapples.', 'calm');
  // …then pull all the way back to reveal the whole pineapple-stuffed room
  s.shot(null);
  await s.wait(800);
  // …and a pineapple tissue box. And a pineapple rug. And a pineapple everything.
  await s.n('THIS IS GETTING OUT OF HAND.', 'annoyed');
  s.objective(`Do ${TASK_GOAL} cat things, then open the Mysterious Door. (0 / ${TASK_GOAL})`);
  s.beat('house');
  s.save();
}

/* ------------------------------------------------------------------ milestone narrator reactions */

setMilestoneHandler((n) => {
  const react = (fn: (s: ScriptAPI) => Promise<void>) => fn;
  if (n === 1) return react(async (s) => { await s.n('One cat thing done. Nineteen to go. This is going to be a long day for me.', 'calm'); });
  if (n === 5) return react(async (s) => { await s.n('Five down. The door hummed. I distinctly heard the door hum. I am choosing to ignore it.', 'curious'); });
  if (n === 10) return react(async (s) => { await s.n('Ten. Halfway. The door is now humming a TUNE. A catchy one. I hate that it is catchy.', 'suspicious'); });
  if (n === 15) return react(async (s) => { await s.n('Fifteen! You have destroyed this house with great enthusiasm and zero remorse. The door is GLOWING now. Doors should not glow.', 'annoyed'); });
  if (n === 19) return react(async (s) => { await s.n('NINETEEN. ONE. MORE. CAT. THING. I am begging you. Do something boring. Do NOT open that door.', 'furious'); });
  if (n === TASK_GOAL) return react(async (s) => { await s.n('…and that is twenty. The door just went *click*. Oh no. Oh no no no.', 'shocked'); });
  return null;
});

/* ------------------------------------------------------------------ the door → a peek at paradise */

async function doorPeek(s: ScriptAPI) {
  s.objective('Open the Mysterious Door');
  s.shot('door');
  await s.wait(350);
  await s.cat('Finally. Open sesame. Open PINEAPPLE.', 'Mrrow!', 'excited');
  await s.n('Let me guess, a pineapple paradise.', 'defeated');
  s.sfx('door');
  s.shake(1.0);
  s.confetti();
  // the door swings open onto Pineapple Paradise — a giant Pineapple God inside
  await s.goto('paradise');
  s.shot('god');
  s.sfx('choir');
  await s.wait(700);
  await s.n('Seriously, what!?', 'shocked');
  await s.cat('A GOD. A pineapple GOD. I am going to live here now.', 'MRRROW!', 'sparkle');
  // the narrator slams the door shut
  await s.n('ENOUGH PINEAPPLESSS!', 'furious', true);
  s.sfx('door');
  s.shake(1.2);
  await s.goto('living', 'paradise');
  await s.wait(200);
  await s.n('Why don’t we just go outside? Surely there’s none there.', 'calm');
  s.flag('townUnlocked');
}

/* ------------------------------------------------------------------ outside: the town + Lucky */

async function townScene(s: ScriptAPI) {
  await s.goto('town', 'living');
  s.objective('Explore the town');
  await s.wait(400);
  await s.n('Outside at last. Fresh air. Nice, normal, pineapple-free fresh— …oh. Oh, the bunting. The lampposts. Everything.', 'suspicious');
  await s.walk(0.6, 1.5);
  s.shot('lucky');
  await s.say('lucky', 'Hello there!', { mood: 'calm' });
  await s.n('Don’t tell me he also loves pineapples.', 'suspicious');
  await s.say('lucky', 'How are you doing!', { mood: 'calm' });
  const greet = await s.choose([
    { text: 'Just another regular pineapple day!', sub: '(a cheerful meow)' },
    { text: 'As good as a pineapple!', sub: '(a cheerful meow)' },
  ]);
  if (greet === 0) await s.cat('Just another regular pineapple day!', 'Mrow!', 'happy');
  else await s.cat('As good as a pineapple!', 'Mrp!', 'happy');
  await s.say('lucky', 'Well, that’s great! Speaking of pineapples, haven’t you heard?', { mood: 'calm' });
  const heard = await s.choose([
    { text: 'About what?', sub: '(a curious meow)' },
    { text: '…', sub: '(say nothing)' },
  ]);
  if (heard === 0) await s.cat('About what?', 'Mrow?', 'stare');
  else await s.cat('…', 'Mrp.', 'stare');
  await s.say('lucky', 'Oh yeah, pineapples are taking over the town—', { mood: 'calm' });
  await s.act('*REACTS EXCITEDLY, tail going like a helicopter*', 'zoomies');
  await s.say('narrator', '*sighs.*', { action: true, mood: 'defeated' });
  await s.say('lucky', 'You like it? Now my owner forces me to wear a stupid pineapple tie!', { mood: 'calm' });
  // Lucky mentions the pineapple parade
  await s.say('lucky', 'Oh! Have you heard about the pineapple parade in tow-', { mood: 'calm' });
  const parade = await s.choose([
    { text: 'SEE YOU THERE!', sub: '(an eager meow)' },
    { text: 'TELL ME MORE', sub: '(a curious meow)' },
  ]);
  if (parade === 0) {
    await s.cat('SEE YOU THERE!', 'MRROW!', 'excited');
    await s.say('lucky', 'HAHA! Amazing! See you there!', { mood: 'calm' });
  } else {
    await s.cat('TELL ME MORE!', 'Mrow?!', 'sparkle');
    await s.n('TELL ME LESS.', 'furious', true);
    await s.say('lucky', '…it’s tomorrow, at the festival! You’ll love it!', { mood: 'calm' });
  }
  s.shot(null);
  s.flag('metLucky');
  // head home for the night
  await s.goto('living', 'town');
  await s.wait(300);
  await s.n('You went home for the night, dreaming of exactly one fruit. I will let you guess which.', 'defeated');
}

/* ------------------------------------------------------------------ the festival */

async function festivalScene(s: ScriptAPI) {
  s.objective('The next day — the pineapple parade!');
  await s.n('The next day. The pineapple parade — which is, naturally, also a festival. Of course it is.', 'defeated');
  await s.goto('festival', 'town');
  await s.wait(400);
  s.sfx('cheer');
  await s.n('A whole festival. Stalls, booths, bunting, and cats in fruit costumes. The town has fully committed to the bit.', 'defeated');
  await s.walk(-2.0, 1.5);
  s.shot('lucky');
  await s.say('lucky', 'Have you entered the pineapple contest—', { mood: 'calm' });
  await s.cat('WHAT WHY DIDN’T YOU TELL ME SOONER!', 'MROWW!', 'excited');
  await s.n('WHEN WILL THIS MADNESS END!!?', 'furious', true);
  // paw at the owner for permission
  await s.walk(3.4, 1.3);
  s.shot('owner');
  await s.act('*paws at owner, eyes enormous and pleading*', 'paw');
  await s.say('owner', 'Alright, alright, I’ll let you enter.', { mood: 'calm' });
  await s.cat('YES. The judges won’t know what hit them.', 'Mrp!', 'proud');
  // the owner dresses the cat up for the contest — the full pineapple ensemble
  await s.say('owner', 'But first — hold still. Let’s get you dressed for the judges!', { mood: 'calm' });
  s.give('collar'); s.sfx('pop'); await s.wait(320);
  s.give('bow'); s.sfx('pop'); await s.wait(320);
  s.give('boots'); s.sfx('sparkle'); s.confetti();
  await s.cat('A pineapple collar! A tail bow! BOOTS! With the hat, that’s the full set. I am now 400% more handsome. It’s science.', 'Mrrow!', 'sparkle');
  await s.n('You were ALREADY wearing a pineapple hat. Now you are a complete pineapple ensemble. Marvellous. (You can change these any time from the Cat menu.)', 'defeated');
  // walk back to Lucky
  await s.walk(-2.0, 1.5);
  s.shot('lucky');
  await s.cat('My owner let me enter! Wish me luck!', 'Mrrow!', 'happy');
  await s.say('lucky', 'I will! And wow — you look INCREDIBLE. I might cry. Happy dog tears. Don’t worry!', { mood: 'calm' });
  s.shot(null);
}

/* ------------------------------------------------------------------ the contest (judge the outfits, then win) */

const JUDGE_CATS: { shot: string; name: string; line: string }[] = [
  { shot: 'c0', name: 'Cherry Outfit', line: 'A cherry outfit. Bold. Round. Deeply committed.' },
  { shot: 'c1', name: 'Apple Outfit', line: 'An apple. Classic. A little smug about it.' },
  { shot: 'c2', name: 'Banana Outfit', line: 'A banana. Structurally ambitious for a cat.' },
  { shot: 'c3', name: 'Watermelon Outfit', line: 'A watermelon. Enormous. How is that cat standing up.' },
];

async function contestScene(s: ScriptAPI) {
  await s.goto('contest', 'festival');
  s.objective('Judge the outfits, then dazzle them');
  await s.wait(450);
  s.sfx('cheer');
  s.shot('stage');
  await s.say('host', 'WELCOME to the Fruit Outfit Contest! Today’s special guest judge: the newcomer in the pineapple hat! Rate every look!', { mood: 'calm' });
  // interactive: rate each of the four fruit cats
  for (const c of JUDGE_CATS) {
    s.shot(c.shot);
    await s.wait(250);
    await s.n(c.line, 'calm');
    const r = await s.choose([
      { text: 'Cute', sub: '⭐' },
      { text: 'Great', sub: '⭐⭐' },
      { text: 'Iconic', sub: '⭐⭐⭐' },
    ]);
    const stars = ['Cute', 'Great', 'Iconic'][r];
    s.sfx('task');
    await s.cat(`${stars}. I rate it ${stars.toLowerCase()}.`, 'Mrp!', r === 2 ? 'sparkle' : 'happy');
  }
  // now the cat's own turn — and the win
  s.shot('cat');
  await s.say('host', 'And finally — our judge takes the stage! Show us the hat!', { mood: 'calm' });
  await s.cat('Behold. Perfection. In hat form.', 'MRROW!', 'proud');
  await s.n('The crowd gasps. Raw, hatted majesty. I will admit nothing, but… the hat does slap.', 'shocked');
  s.sfx('cheer');
  s.confetti();
  s.shot('stage');
  await s.say('host', 'Judges? …It is UNANIMOUS!', { mood: 'calm' });
  await s.wait(400);
  s.stage('contestWinner', -1); // every fruit cat loses; our cat wins
  s.sfx('fanfare');
  s.confetti();
  await s.say('host', 'The winner is — THE PINEAPPLE HAT CAT!', { mood: 'calm' });
  s.shot('winner');
  await s.cat('I won. Obviously. Was there ever any doubt?', 'MRROW!', 'proud');
  // the mysterious prize is revealed (name stays a mystery)
  s.stage('prizeShown', true);
  await s.wait(300);
  for (let i = 0; i <= 10; i++) { s.stage('prizeOpen', i / 10); await s.wait(45); }
  s.sfx('choir');
  await s.say('host', 'And the grand prize… the legendary… Pineapple ???', { mood: 'calm' });
  await s.cat('The Pineapple ???. It is beautiful. I do not know what it is. I love it unconditionally.', 'Mrr!', 'sparkle');
}

/* ------------------------------------------------------------------ Cherry (orange tabby!) */

async function cherryScene(s: ScriptAPI) {
  s.shot('c0');
  await s.say('cherry', 'Hi there! I’m Cherry! You did really good up there! Wanna be friends?', { mood: 'calm' });
  const p = await s.choose([
    { text: 'Sure!', sub: '(a happy meow)' },
    { text: 'Pfft, I wouldn’t be friends with a loser!', sub: '(a smug meow)' },
  ]);
  if (p === 0) {
    await s.cat('Sure!', 'Mrp!', 'happy');
    await s.say('cherry', 'YAY! Best friends! I knew the hat cat had a good heart.', { mood: 'calm' });
  } else {
    await s.cat('Pfft, I wouldn’t be friends with a loser!', 'Mrr.', 'smug');
    await s.say('cherry', 'Oof. Okay, ICE cold. …I respect it, honestly. Friends anyway? I’m very persistent.', { mood: 'calm' });
    await s.cat('…Fine. Friends. The orange one grows on you.', 'Mrp.', 'happy');
  }
  s.flag('metCherry');
  s.shot(null);
}

/* ------------------------------------------------------------------ the owner's gifts */

async function giftsScene(s: ScriptAPI) {
  s.shot('winner');
  // the cat is already dressed (the owner did it before the contest) — this is the victory moment
  await s.say('owner', 'My little champion! I KNEW that outfit would do the trick. Collar, bow, boots, hat — the whole look.', { mood: 'calm' });
  s.sfx('sparkle');
  s.confetti();
  await s.cat('The judges never stood a chance. I am, officially, 400% handsome. It’s science.', 'Mrrow!', 'proud');
  await s.say('lucky', 'A CHAMPION. A fashion icon. My best friend. Happy dog tears, the best kind.', { name: 'Lucky', mood: 'calm' });
  await s.n('You can change your accessories any time from the Cat menu, by the way. Look at you. A whole fashion icon.', 'calm');
}

/* ------------------------------------------------------------------ Planet Bark → the whole universe */

async function planetScene(s: ScriptAPI) {
  s.shot('winner');
  await s.say('lucky', 'I told you you would win! You have the most pineapple stuff on Planet Bark!', { mood: 'calm' });
  const pick = await s.choose([
    { text: 'Planet Earth, excuse you!', sub: '(an indignant meow)' },
    { text: 'What’s a planet?', sub: '(a baffled meow)' },
    { text: 'Oh, okay.', sub: '(a calm meow)' },
  ]);
  if (pick === 0) {
    await s.cat('Planet Earth, excuse you!', 'Mrow!', 'stare');
    await s.say('lucky', 'Oh, it’s not near Earth at all! It’s just the planet, but pets—but you’d call it Planet Meow.', { mood: 'calm' });
  } else if (pick === 1) {
    await s.cat('What’s a planet?', 'Mrow?', 'surprised');
    await s.say('lucky', 'REALLY? NO ONE EVER KNOWS WHAT IT MEANS!', { mood: 'calm' });
    await s.say('lucky', '*pant pant pant*', { action: true, mood: 'calm' });
    await s.cat('So is there Planet Pineapple?', 'Mrp?!', 'excited');
    await s.n('WHAT DID I EVER DO TO YOU?', 'furious', true);
    await s.n('IS THERE PLANET SUNGLASSES?', 'angry', true);
    await s.n('Hmm, that wouldn’t be bad at all…', 'curious');
    await s.n('BUT YOU GET THE POINT!', 'furious', true);
  } else {
    await s.cat('Oh, okay.', 'Mrp.', 'happy');
  }
  // more planets (all paths)
  await s.say('lucky', 'Well, anyway! There’s actually a whole universe out there!', { mood: 'calm' });
  await s.n('Oh, wonderful. MORE places for pineapples to exist.', 'defeated');
  await s.say('lucky', 'There’s Planet Woof, Planet Meow, Planet Chirp…', { mood: 'calm' });
  await s.act('*ears perk straight up*', 'excited');
  await s.n('Don’t even think about it.', 'annoyed');
  await s.say('lucky', 'Oh! You’d probably LOVE Planet Pineapple!', { mood: 'calm' });
  await s.n('…', 'defeated');
  await s.n('I’M GOING TO NEED A VACATION.', 'furious', true);
  await s.say('lucky', 'You know, there’s a space museum in town! They have a model of every planet!', { mood: 'calm' });
  await s.act('*bolts toward town at top speed*', 'zoomies');
  s.shake(0.6);
  await s.n('WAIT! WE HAVEN’T EVEN FINISHED THE FESTIVAL!', 'furious', true);
  await s.say('lucky', 'Haha! See you there!', { mood: 'calm' });
  await s.n('I am beginning to think this cat has a problem.', 'defeated');
  await s.act('*skids to a stop, turns, and proudly shows off the pineapple hat*', 'proud');
  await s.n('Yes. A very serious problem.', 'defeated');
  s.confetti();
  s.sfx('fanfare');
  await s.wait(400);
}

async function ending(s: ScriptAPI) {
  s.beat('done');
  s.complete();
  s.save();
  await s.wait(200);
  s.screen('complete');
}

/* ------------------------------------------------------------------ runner */

const SEQ: [Beat, (s: ScriptAPI) => Promise<void>][] = [
  ['town', townScene],
  ['festival', festivalScene],
  ['contest', contestScene],
  ['cherry', cherryScene],
  ['gifts', giftsScene],
  ['planetBark', planetScene],
];

async function runFrom(s: ScriptAPI, startBeat: Beat) {
  const idx = SEQ.findIndex(([b]) => b === startBeat);
  for (let i = Math.max(0, idx); i < SEQ.length; i++) {
    const [b, fn] = SEQ[i];
    s.beat(b);
    await fn(s);
  }
  await ending(s);
}

/** Clicked the open door with all 80 tasks done. */
export async function beginAdventure(s: ScriptAPI) {
  s.beat('paradise');
  await doorPeek(s);
  await runFrom(s, 'town');
}

/** Resume the cutscene after a refresh mid-adventure. */
export async function resumeAdventure(s: ScriptAPI, beat: Beat) {
  if (beat === 'paradise') { await beginAdventure(s); return; }
  await runFrom(s, beat);
}
