// Chapter 3 — "The Pineapple Army".
// Continuous cutscene with choices, broken into beats so a refresh resumes in place.
// Dialogue follows the Chapter 3 script exactly. The cat is nonverbal but we show the words it means.
// The script ends on the Overlord's four-way choice (a cliffhanger); each option gets a short in-voice
// reaction and then the chapter's "To Be Continued" screen — no plot beyond the supplied script.
import type { ScriptAPI } from '../engine/script';
import type { Beat } from '../engine/types';

async function ramp(s: ScriptAPI, key: string, a: number, b: number, ms: number) {
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    s.stage(key, a + (b - a) * (i / steps));
    await s.wait(ms / steps);
  }
}

/* ------------------------------------------------------------------ Scene 1: The Excuse */

async function excuseScene(s: ScriptAPI) {
  s.stage('c3owner', true);
  s.stage('c3lucky', true);
  s.objective('Explain yourself…');
  s.shot('owner');
  await s.wait(350);
  await s.say('owner', 'Okay. Both of you. Explain.', { mood: 'calm' });
  await s.n('I’m done. I’m actually done.', 'defeated');
  await s.say('lucky', 'Ehh uhhh… *whispers* I got nothing…', { mood: 'calm' });
  await s.cat('It’s alri—', 'Mrp—', 'stare');
  await s.n('NO IT’S NOT! I’M GOING TO THROW YOUR PINEAPPLES OUT THE WINDOWS!!', 'furious', true);
  await s.cat('I think a crow stole it and dropped it.', 'Mrow mrow.', 'smug');
  await s.say('owner', 'Oh okay! THAT MAKES MUCH SENSE!', { name: 'Lucky’s Owner', mood: 'calm' });
  await s.cat('Y’know that well on the other side of town?', 'Mrrow?', 'excited');
  await s.n('NO I DON’T! LET ME GUESS, YOU’RE GOING TO CREATE AN ARMY OF PINEAPPLES?', 'angry', true);
  await s.say('lucky', 'Yeah, what about it?', { mood: 'calm' });
  await s.say('lucky', 'WE CAN DOUBLE IT AND HAVE EVEN MORE RICHES IN PINEAPPLE VALUE!', { mood: 'calm' });
  await s.say('lucky', 'WE CAN MAKE THEM DUPLICATED AND MAKE THEM OUR MINI SOLDIERS!', { mood: 'calm' });
  await s.n('Even worse. How is this possible?', 'defeated');
  await s.say('lucky', 'AW YEAHHHHHHHHH!', { mood: 'calm' });
  const pick = await s.choose([
    { text: 'Meet you there tomorrow!', sub: '(a plotting meow)' },
    { text: 'MEET YOU WITH MY ARMY OF PINEAPPLES ON FRIDAY!', sub: '(a grand meow)' },
  ]);
  if (pick === 0) {
    await s.cat('Meet you there tomorrow!', 'Mrow!', 'happy');
    await s.say('lucky', 'Alright! Tomorrow it is!', { mood: 'calm' });
    await s.n('PLEASE DON’T LET THE SNACKS BE PINEAPPLES.', 'defeated', true);
  } else {
    await s.cat('MEET YOU WITH MY ARMY OF PINEAPPLES ON FRIDAY!', 'MRROW!', 'proud');
    await s.say('lucky', 'FRIDAY?! THAT’S EVEN BETTER! WE’LL HAVE TIME TO PREPARE!', { mood: 'calm' });
    await s.n('PREPARE FOR WHAT?!', 'angry', true);
    await s.say('lucky', 'OUR ARMY, OBVIOUSLY!', { mood: 'calm' });
    await s.n('I’M GOING TO PRETEND I DIDN’T HEAR THAT.', 'defeated', true);
  }
  s.stage('c3owner', false);
}

/* ------------------------------------------------------------------ Scene 2: The Attack */

async function attackScene(s: ScriptAPI) {
  await s.goto('town', 'living');
  s.stage('c3well', true);
  s.stage('c3lucky', true);
  s.objective('The well on the other side of town');
  await s.wait(350);
  await s.walk(2.6, 1.5);
  s.shot('well');
  await s.cat('WE MUST ATTACKKKK!', 'MRROW!', 'zoomies');
  await s.cat('If pineapples are edible, so are squirrels!', 'Mrp!', 'excited');
  await s.say('lucky', 'Nom nom nom… PLEH!', { mood: 'calm' });
  await s.say('lucky', 'It tastes like acorns and pineapples!', { mood: 'calm' });
  await s.n('I wonder why. Heh.', 'suspicious');
  await s.say('lucky', 'Let’s throw the pineapples in! 3… 2… 1!', { mood: 'calm' });
  await s.n('There are so many pineapples that you and Lucky can’t grab them all at once.', 'curious');
  s.sfx('swoosh');
  s.shake(1);
  await s.cat('HIYA!!', 'MRRROW!', 'jump');
  // launched out of the world — into space
  await s.goto('space', 'town');
  s.stage('c3lucky', true);
  s.shot('wide');
  s.confetti();
  await s.wait(300);
  await s.say('lucky', 'WHAT’S THAT?! I THINK WE MADE IT TO MARS!', { mood: 'calm' });
  await s.cat('NO! WE MADE IT OUT OF THE MEOWY WAY!', 'MRROW!', 'sparkle');
  await s.say('lucky', 'What’s that?', { mood: 'calm' });
  const pick = await s.choose([
    { text: 'IT’S LIKE PLANET BARK BUT GALAXIES!', sub: '(an awed meow)' },
    { text: 'You will know someday.', sub: '(a mysterious meow)' },
  ]);
  if (pick === 0) {
    await s.cat('IT’S LIKE PLANET BARK BUT GALAXIES!', 'MRROW!', 'excited');
    await s.say('lucky', 'OH! THAT SOUNDS AMAZING!', { mood: 'calm' });
  } else {
    await s.cat('You will know someday.', 'Mrr.', 'smug');
    await s.say('lucky', '…', { mood: 'calm' });
    await s.n('Lucky rethinks his life choices.', 'calm');
  }
  s.stage('c3well', false);
}

/* ------------------------------------------------------------------ Scene 3: The Pineapple Star */

async function starScene(s: ScriptAPI) {
  s.shot('lucky');
  await s.cat('Lucky! Watch that pineapple!', 'MRROW!', 'surprised');
  const pick = await s.choose([
    { text: 'Make it part of our army!', sub: '(a commanding meow)' },
    { text: 'Catch it and bring it, Lucky!', sub: '(a fetch-y meow)' },
  ]);
  if (pick === 0) await s.cat('Make it part of our army!', 'MRROW!', 'proud');
  else await s.cat('Catch it and bring it, Lucky!', 'Mrow!', 'excited');
  await s.say('lucky', 'OK!', { mood: 'calm' });
  s.sfx('boing');
  await s.n('Could this be any worse?', 'annoyed');
  // the pineapple star
  s.stage('c3star', true);
  s.shot('star');
  s.sfx('sparkle');
  await s.wait(300);
  await s.cat('LOOK! A PINEAPPLE STAR!', 'MRROW!', 'sparkle');
  await s.n('HOW DID IT GET WORSE!!!', 'furious', true);
  await s.n('*the narrator suddenly takes control*', 'shocked');
  await s.n('WAIT! WHY DO I CHOOSE?! WELL, I CHOOSE TO END THIS MADNESS!', 'furious', true);
  // 4th-wall break: let the player boop the narrator's screen
  const fw = await s.choose([
    { text: 'Boop the screen 🐾', sub: '(break the fourth wall)' },
    { text: 'Let the narrator have this one', sub: '(…for now)' },
  ]);
  if (fw === 0) {
    s.shot('cat');
    await s.act('*leans alllll the way in and boops the glass with one cold little nose*', 'paw');
    s.sfx('pop');
    s.shake(0.7);
    s.stage('screenCrack', true); // CRACK — right across the narrator's screen
    await s.wait(250);
    await s.n('DID YOU JUST— THAT IS MY SIDE OF THE GLASS! YOU CRACKED THE SCREEN!', 'furious', true);
    await s.n('I do not have a face and I STILL felt that.', 'defeated');
  } else {
    await s.n('Thank you. A rare moment of restraint.', 'calm');
  }
  // fade to black
  s.shot('cat');
  s.shake(0.6);
  await s.wait(500);
  await s.n('FINALLY. PEACE AND QUIET.', 'calm');
  // more pineapples appear anyway
  s.shot('wide');
  s.stage('army', 0.25);
  s.sfx('pop');
  s.confetti();
  await s.n('WAIT WHY ARE THERE MORE PINEAPPLES!!?', 'shocked', true);
  // Lucky levitates and T-poses
  await ramp(s, 'levitate', 0, 1, 500);
  await s.n('WHAT ARE YOU DOING?! ARE YOU POSSESSED?!', 'furious', true);
}

/* ------------------------------------------------------------------ Scene 4: The Evolution */

async function evolutionScene(s: ScriptAPI) {
  await s.cat('I SHALL ALSO EVOLVE!', 'MRRROW!', 'proud');
  // the cat levitates and T-poses
  s.sfx('sparkle');
  await s.perch(1.2);
  s.shake(0.5);
  await s.n('CAN I ALSO EVOLVE INTO A… eh uh… what’s the opposite of a pineapple? Well, whatever!', 'annoyed', true);
  await s.say('lucky', 'LOOK! OUR PINEAPPLE SOLDIERS ARE HOLDING RIFLES AND THEY HAVE SHADES!', { mood: 'calm' });
  // soldiers march in
  s.shot('wide');
  await ramp(s, 'soldiers', 0, 1, 600);
  s.sfx('fanfare');
  await s.n('SO PLANET SUNGLASSES EXISTS!!?', 'shocked', true);
  await s.perch(0);
}

/* ------------------------------------------------------------------ Scene 5: The Pineapple Overlord */

async function overlordScene(s: ScriptAPI) {
  s.stage('overlord', true);
  s.shot('overlord');
  s.sfx('fanfare');
  s.shake(0.8);
  await s.wait(400);
  await s.say('overlord', 'Hello, my fellow pineapples!', { name: 'Large Pineapple', mood: 'calm' });
  await s.n('HOW?! HOW?! HOW!!!', 'furious', true);
  await s.say('overlord', 'You will be part of my army! Come here, my earthlings!', { name: 'Large Pineapple', mood: 'calm' });
  await s.cat('WHAT THE—', 'MROW?!', 'surprised');
  await s.say('lucky', 'AWW MANNNNNNNNNNNNN!', { mood: 'calm' });
  await s.say('lucky', '*bows repeatedly*', { action: true, mood: 'calm' });
  await s.n('LUCKY! WHAT ARE YOU DOING?!', 'furious', true);
  await s.say('lucky', 'SUMMONING PINEAPPLES!!', { mood: 'calm' });
  await s.cat('I’VE SUMMONED 12 ALREADY! LET’S MULTIPLY!', 'MRROW!', 'zoomies');
  await ramp(s, 'army', 0.25, 0.5, 400);
  s.sfx('pop');
  await s.say('overlord', 'EXCELLENT! MY ARMY GROWS!', { name: 'Large Pineapple', mood: 'calm' });
  await s.n('WAIT. YOU’RE WORKING FOR HIM NOW?!', 'shocked', true);
  await s.say('lucky', 'YES, YOUR PINEAPPLE MAJESTY!', { mood: 'calm' });
  await s.n('YOU WERE SUPPOSED TO BE MY LAST HOPE!', 'defeated', true);
  await ramp(s, 'army', 0.5, 0.8, 500);
  s.sfx('pop');
  await s.n('OH NO. THEY’RE REPRODUCING.', 'defeated');
  await s.cat('MORE! MORE! MORE!', 'MRRROW!', 'excited');
  await s.say('overlord', 'MY EARTHLINGS! WE SHALL CONQUER THE MEOWY WAY!', { name: 'Large Pineapple', mood: 'calm' });
  await s.n('WHY DOES EVERYONE WANT TO CONQUER SOMETHING?! CAN WE JUST GO TO A NORMAL MUSEUM?!', 'furious', true);
  // a tiny soldier wants a promotion
  await s.say('overlord', 'PINE!', { name: 'Tiny Pineapple', mood: 'calm' });
  await s.say('lucky', 'HE WANTS A PROMOTION!', { mood: 'calm' });
  await s.n('HE’S BEEN HERE FOR FIVE SECONDS!', 'annoyed', true);
  // the overlord turns to you
  s.shot('cat');
  await s.say('overlord', 'YOU! THE ONE WITH THE PINEAPPLE HAT! YOU SHALL BE MY RIGHT-HAND EARTHLING!', { name: 'Large Pineapple', mood: 'calm' });
  await s.n('RIGHT-HAND EARTHLING?! THAT’S NOT EVEN A JOB TITLE!', 'annoyed', true);
  s.shot('overlord');
  const pick = await s.choose([
    { text: 'Accept the position and become the pineapple general!', icon: '🍍' },
    { text: 'Challenge the large pineapple for leadership!', icon: '⚔️' },
    { text: 'Ask if Planet Sunglasses is part of the pineapple army!', icon: '🕶️' },
    { text: 'Summon 100 MORE PINEAPPLES!', icon: '🍍' },
  ]);
  // short in-voice reaction per choice, then the cliffhanger ending (no plot beyond the script)
  if (pick === 0) {
    await s.cat('I accept. I was BORN for this.', 'MRROW!', 'proud');
    await s.say('overlord', 'WONDERFUL! RISE, GENERAL!', { name: 'Large Pineapple', mood: 'calm' });
    await s.n('I resign. I formally resign.', 'defeated');
  } else if (pick === 1) {
    await s.cat('I challenge you for the crown!', 'MRROW!', 'zoomies');
    await s.say('overlord', 'YOU DARE?! …I LIKE YOUR SPIRIT. WE SETTLE THIS LATER.', { name: 'Large Pineapple', mood: 'calm' });
    await s.n('Please lose. Please, for once, lose.', 'defeated', true);
  } else if (pick === 2) {
    await s.cat('Is Planet Sunglasses part of the army?', 'Mrrow?', 'excited');
    await s.say('overlord', 'OF COURSE! EVERY PINEAPPLE THERE WEARS SHADES!', { name: 'Large Pineapple', mood: 'calm' });
    await s.n('I KNEW IT. I KNEW PLANET SUNGLASSES EXISTED.', 'shocked', true);
  } else {
    await s.cat('ONE HUNDRED MORE PINEAPPLES!', 'MRRRROW!', 'sparkle');
    await ramp(s, 'army', 0.8, 1, 600);
    s.sfx('pop');
    s.confetti();
    await s.say('overlord', 'MAGNIFICENT!', { name: 'Large Pineapple', mood: 'calm' });
    await s.n('THAT’S IT. I’M NARRATING A DIFFERENT SHOW.', 'defeated', true);
  }
}

/* ------------------------------------------------------------------ Ending */

async function ending(s: ScriptAPI) {
  s.beat('c3_done');
  s.shot('cat');
  await s.wait(300);
  await s.n('…and that is where we must leave our hero. Surrounded by an army. Wearing a hat.', 'defeated');
  await s.n('To be continued. Because of course it is.', 'defeated');
  s.complete3();
  s.save();
  s.stage('overlord', false);
  s.stage('soldiers', 0);
  s.stage('army', 0);
  s.stage('levitate', 0);
  s.stage('c3lucky', false);
  s.stage('c3star', false);
  s.stage('screenCrack', false);
  await s.wait(150);
  s.screen('complete');
}

/* ------------------------------------------------------------------ runner */

const SEQ: [Beat, (s: ScriptAPI) => Promise<void>][] = [
  ['c3_excuse', excuseScene],
  ['c3_attack', attackScene],
  ['c3_star', starScene],
  ['c3_evolution', evolutionScene],
  ['c3_overlord', overlordScene],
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

/** Start Chapter 3 from the beginning. */
export async function startChapter3(s: ScriptAPI) {
  await runFrom(s, 'c3_excuse');
}

/** Resume Chapter 3 at a saved beat after a refresh. */
export async function resumeChapter3(s: ScriptAPI, beat: Beat) {
  await runFrom(s, beat);
}
