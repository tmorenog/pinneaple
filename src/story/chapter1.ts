// Chapter 1 — "The Pineapple Problem".
// The story is plain async code against the ScriptAPI (see engine/script.ts). The house is free-roam
// (80 cat things); everything after the Mysterious Door opens is one continuous cutscene with a few
// choices, broken into beats so a refresh can resume at the right spot.
import { setMilestoneHandler, type ScriptAPI } from '../engine/script';
import { TASK_TOTAL } from '../data/tasks';
import type { Beat } from '../engine/types';

/* ------------------------------------------------------------------ intro */

export async function intro(s: ScriptAPI) {
  s.shot('cat');
  await s.wait(400);
  await s.n('This is a perfectly normal house.', 'calm');
  await s.n('And this…', 'calm');
  await s.n('…is a perfectly normal cat.', 'calm');
  s.shot(null);
  await s.cat('I am NOT normal. I am EXTRAORDINARY. Also: is that a pineapple?', 'Mrrow!', 'excited');
  await s.n('…It is a small black cat with an enormous, frankly concerning love of pineapples.', 'suspicious');
  await s.cat('PINEAPPLE. The perfect fruit. The only fruit. My reason for being.', 'Mrp mrp!', 'sparkle');
  await s.say('owner', 'Happy birthday, little one! I got you a present. I know how much you… love… the pineapple thing.', { mood: 'calm' });
  await s.n('The human produced a hat. A pineapple hat.', 'calm');
  // pop the hat on
  s.give('hat', true);
  for (let i = 0; i <= 10; i++) { s.stage('hatPop', i / 10); await s.wait(40); }
  s.sfx('sparkle');
  s.confetti();
  await s.cat('THE HAT. I have waited my whole life (8 months) for THE HAT.', 'MRRROW!', 'proud');
  await s.n('And that should have been the end of it. A cat. A hat. A quiet life.', 'calm');
  await s.n('But then… a door appeared. A door that had never been there before. It smelled tropical. It was, very faintly, singing.', 'suspicious');
  await s.n('The door is locked. It seems to be waiting for you to do… eighty perfectly normal cat things first. Do not ask me why. I just narrate.', 'annoyed');
  s.objective(`Do 80 cat things, then open the Mysterious Door. (0 / ${TASK_TOTAL})`);
  s.beat('house');
  s.save();
}

/* ------------------------------------------------------------------ milestone narrator reactions */

setMilestoneHandler((n) => {
  const react = (fn: (s: ScriptAPI) => Promise<void>) => fn;
  if (n === 1) return react(async (s) => { await s.n('One cat thing done. Seventy-nine to go. This is going to be a long day for me.', 'calm'); });
  if (n === 10) return react(async (s) => { await s.n('Ten down. The door hummed. I distinctly heard the door hum. I am choosing to ignore it.', 'curious'); });
  if (n === 20) return react(async (s) => { await s.n('Twenty. A quarter of the way. The door is now humming a TUNE. A catchy one. I hate that it is catchy.', 'suspicious'); });
  if (n === 30) return react(async (s) => { await s.n('Thirty! You have destroyed this house with great enthusiasm and zero remorse.', 'annoyed'); });
  if (n === 40) return react(async (s) => { await s.n('HALFWAY. Forty cat things. The door is GLOWING now. Doors should not glow. I did not sign up for a glowing door.', 'annoyed'); });
  if (n === 50) return react(async (s) => { await s.n('Fifty. The pineapples in this house have multiplied. I have COUNTED them. There are more than yesterday. Explain that.', 'suspicious'); });
  if (n === 60) return react(async (s) => { await s.n('Sixty. I used to narrate a nice quiet nature documentary. Now I narrate THIS. A cat. A hat. A sinister door.', 'angry'); });
  if (n === 70) return react(async (s) => { await s.n('SEVENTY. Nearly there. The door is vibrating. The whole floor is warm. Please tell me you are having second thoughts. You are not, are you.', 'angry'); });
  if (n === 79) return react(async (s) => { await s.n('SEVENTY-NINE. ONE. MORE. CAT. THING. I am begging you. Do something boring. Take a nap. Do NOT open that door.', 'furious'); });
  if (n >= TASK_TOTAL) return react(async (s) => { await s.n('…and that is eighty. The door just went *click*. Oh no. Oh no no no.', 'shocked'); });
  return null;
});

/* ------------------------------------------------------------------ the door → adventure */

async function doorOpen(s: ScriptAPI) {
  s.objective('Open the Mysterious Door');
  s.shot('door');
  await s.wait(300);
  await s.cat('Finally. Open sesame. Open PINEAPPLE.', 'Mrrow!', 'excited');
  s.sfx('door');
  s.shake(1.2);
  s.confetti();
  await s.n('The door swung open. Light poured out — golden, warm, and smelling overwhelmingly of fruit.', 'shocked');
  await s.n('Behind it was not the hallway cupboard. It was… a world.', 'shocked');
  await s.cat('I KNEW it. I knew the cupboard was lying to me.', 'MRP!', 'sparkle');
  s.shot(null);
  await s.wait(200);
}

/* ------------------------------------------------------------------ paradise */

async function paradiseScene(s: ScriptAPI) {
  await s.goto('paradise');
  s.shot('wide');
  await s.wait(500);
  await s.n('You stepped through the door into Pineapple Paradise. A whole dimension of the thing you love most.', 'defeated');
  await s.cat('This is it. This is my Heaven. There is no coming back from this.', 'Mrrr!', 'sparkle');
  s.shot('god');
  s.sfx('choir');
  await s.wait(600);
  await s.say('god', 'WELCOME, SMALL ONE.', { mood: 'calm' });
  await s.say('god', 'I AM THE PINEAPPLE GOD. I HAVE WATCHED YOU KNOCK VASES AND LOVE FRUIT. YOU HAVE A PURE, RIDICULOUS HEART.', { name: 'Pineapple God' });
  await s.cat('A talking god pineapple. Of course. This tracks.', 'Mrp?', 'surprised');
  await s.say('god', 'A GREAT EVENT APPROACHES IN YOUR WORLD: THE PINEAPPLE FESTIVAL. AND ITS FABLED FRUIT OUTFIT CONTEST.', { name: 'Pineapple God' });
  await s.say('god', 'WIN IT, AND YOU SHALL CLAIM THE GRAND PRIZE — THE LEGENDARY… *the god pauses dramatically* …Pineapple ???', { name: 'Pineapple God' });
  const pick = await s.choose([
    { text: 'What is the Pineapple ??? ', sub: '(meow suspiciously)' },
    { text: 'Say nothing. Vibrate with joy.', sub: '(meow)' },
  ]);
  if (pick === 0) {
    await s.cat('What IS the Pineapple ???', 'Mrow?', 'stare');
    await s.say('god', 'NO ONE KNOWS. THAT IS WHY IT IS CALLED THE PINEAPPLE ???. TRY TO KEEP UP.', { name: 'Pineapple God', mood: 'calm' });
  } else {
    await s.cat('*vibrating with pure joy*', 'mrrrrrr', 'excited');
    await s.say('god', 'YES. VIBRATE. THAT IS THE CORRECT RESPONSE.', { name: 'Pineapple God', mood: 'calm' });
  }
  await s.say('god', 'GO NOW. YOUR DESTINY WAITS IN TOWN. ALSO, THE DOG IS VERY FRIENDLY. HUMOUR HIM.', { name: 'Pineapple God' });
  s.sfx('sparkle');
  s.confetti();
  await s.n('And just like that, you were… outside your own front door. Which was, somehow, unlocked now.', 'annoyed');
  s.flag('townUnlocked');
}

/* ------------------------------------------------------------------ town + Lucky */

async function townScene(s: ScriptAPI) {
  await s.goto('town', 'living');
  s.objective('Find the Pineapple Festival');
  await s.wait(400);
  await s.n('The town. Bright, cheerful, and suspiciously covered in pineapple bunting for a festival nobody told ME about.', 'suspicious');
  await s.walk(0.6, 1.5);
  s.shot('lucky');
  await s.say('lucky', 'A CAT! Hi! Hello! I am Lucky! Do you like my tie? It is a pineapple. My human makes me wear it. I pretend to hate it.', { mood: 'calm' });
  await s.cat('I would commit minor crimes for that tie.', 'Mrow!', 'sparkle');
  await s.say('lucky', 'Ha! A cat with TASTE. Are you going to the Festival? Everyone is going to the Festival. There is a CONTEST.', { mood: 'calm' });
  const p = await s.choose([
    { text: 'Walk to the Festival with Lucky', sub: '(meow, friendly)' },
    { text: 'Pretend you are too cool for Lucky', sub: '(meow, aloof)' },
  ]);
  if (p === 1) {
    await s.cat('*looks away, extremely cool*', 'Mp.', 'smug');
    await s.say('lucky', 'That is okay! I will walk slightly behind you and narrate how cool you are!', { mood: 'calm' });
  } else {
    await s.cat('Lead the way, dog friend.', 'Mrp!', 'happy');
    await s.say('lucky', 'BEST. DAY. EVER.', { mood: 'calm' });
  }
  s.shot(null);
  s.flag('metLucky');
}

/* ------------------------------------------------------------------ festival */

async function festivalScene(s: ScriptAPI) {
  await s.goto('festival', 'town');
  s.objective('Enter the Fruit Outfit Contest');
  await s.wait(400);
  s.sfx('cheer');
  await s.n('The Pineapple Festival! Stalls, music, and more pineapple-themed merchandise than any economy should support.', 'defeated');
  await s.walk(3.4, 1.4);
  s.shot('owner');
  await s.say('owner', 'There you are! Oh — you found the hat suits you. Listen: the Fruit Outfit Contest is about to start. Want to enter?', { mood: 'calm' });
  await s.cat('Is the prize a pineapple?', 'Mrow?!', 'excited');
  await s.say('owner', 'Nobody will tell me what the prize is. The sign just says "???". Very mysterious. Very on-brand for this town.', { mood: 'calm' });
  await s.say('lucky', 'DO IT. DO IT. DO IT.', { name: 'Lucky', mood: 'calm' });
  await s.choose([{ text: 'Enter the contest!', sub: '(a determined meow)' }]);
  await s.cat('I was BORN for this. Possibly literally. The god was weird about it.', 'MRP!', 'proud');
  s.shot(null);
}

/* ------------------------------------------------------------------ contest */

async function contestScene(s: ScriptAPI) {
  await s.goto('contest', 'festival');
  s.objective('Win the Fruit Outfit Contest');
  await s.wait(500);
  s.sfx('cheer');
  s.shot('stage');
  await s.n('The Fruit Outfit Contest. Four contestants. One mysterious prize. And a crowd that is, frankly, over-invested.', 'annoyed');
  await s.say('host', 'WELCOME, fruit lovers, to the contest of the SEASON! Our contestants have one minute to dazzle the judges!', { mood: 'calm' });
  s.shot('c0');
  await s.say('cherry', 'Hey. Cherry. Orange tabby, cherry outfit — it is a whole bit, do not overthink it. Good luck out there, hat cat.', { mood: 'calm' });
  await s.cat('A rival. A worthy, citrus-coloured rival.', 'Mrr.', 'stare');
  s.shot('c1');
  await s.say('contestant', 'Apple. I am an apple. That is the whole personality.', { name: 'Apple Cat', mood: 'calm' });
  s.shot('c2');
  await s.say('contestant', 'Banana. I will be honest, I peeled under pressure last year.', { name: 'Banana Cat', mood: 'calm' });
  s.shot('c3');
  await s.say('contestant', '…Watermelon. No notes.', { name: 'Melon Cat', mood: 'calm' });
  s.shot('cat');
  await s.say('host', 'And finally — the newcomer in the PINEAPPLE HAT! Show us your look!', { mood: 'calm' });
  const style = await s.choose([
    { text: 'Strike a majestic pose', sub: '(proud)', icon: '✨' },
    { text: 'Do the zoomies across the stage', sub: '(chaos)', icon: '💨' },
    { text: 'Sit down. Refuse to perform. Iconic.', sub: '(smug)', icon: '😼' },
  ]);
  if (style === 0) { s.emote('proud'); await s.cat('Behold. Perfection in hat form.', 'Mrrow!', 'proud'); await s.n('The crowd gasps. Majesty. Raw, hatted majesty.', 'shocked'); }
  else if (style === 1) { s.emote('zoomies'); await s.cat('CHAOS MODE. ENGAGE.', 'MRP MRP MRP!', 'zoomies'); s.shake(0.6); await s.n('You did seventeen laps of the stage in four seconds. The judges are DELIGHTED and slightly dizzy.', 'shocked'); }
  else { s.emote('smug'); await s.cat('I perform for no one. ...The hat performs for me.', 'Mp.', 'smug'); await s.n('You simply sat down. The sheer audacity brought the house down. Art.', 'shocked'); }
  s.sfx('cheer');
  s.confetti();
  s.shot('stage');
  await s.say('host', 'Judges? …It is UNANIMOUS. The winner, by a landslide of fruit-based enthusiasm…', { mood: 'calm' });
  await s.wait(500);
  s.stage('contestWinner', 0);
  s.sfx('fanfare');
  s.confetti();
  await s.say('host', 'THE PINEAPPLE HAT CAT!', { mood: 'calm' });
  s.shot('winner');
  await s.cat('I would like to thank the pineapple. And also me.', 'MRROW!', 'proud');
}

/* ------------------------------------------------------------------ cherry */

async function cherryScene(s: ScriptAPI) {
  s.shot('c0');
  await s.say('cherry', 'Okay, that was genuinely great. The hat really sells it. Friends? Winners are allowed to have friends.', { mood: 'calm' });
  const p = await s.choose([
    { text: 'Friends!', sub: '(happy meow)' },
    { text: 'Rivals forever!', sub: '(dramatic meow)' },
  ]);
  if (p === 0) { s.emote('happy'); await s.cat('Friends. Obviously. You had me at "cherry outfit as a bit".', 'Mrp!', 'happy'); await s.say('cherry', 'Good. Because nobody else gets my fruit puns. It is a lonely life being this committed.', { mood: 'calm' }); }
  else { s.emote('smug'); await s.cat('RIVALS. To the bitter, juicy end!', 'Mrr!', 'smug'); await s.say('cherry', 'Hahaha. Okay, dramatic. We are SO getting snacks after this, rival.', { mood: 'calm' }); }
  s.flag('metCherry');
  s.shot(null);
}

/* ------------------------------------------------------------------ gifts */

async function giftsScene(s: ScriptAPI) {
  s.shot('winner');
  await s.say('owner', 'My little champion! I brought you some things to go with that hat. You have earned them.', { mood: 'calm' });
  s.give('collar');
  await s.wait(350);
  s.give('bow');
  await s.wait(350);
  s.give('boots');
  s.sfx('sparkle');
  s.confetti();
  await s.cat('A collar. A tail bow. Tiny boots. I am now 400% more handsome. Science.', 'Mrrow!', 'sparkle');
  await s.say('lucky', 'You look INCREDIBLE. I am going to cry. Happy dog tears. The best kind.', { name: 'Lucky', mood: 'calm' });
  await s.n('You can change your accessories any time from the Cat menu, by the way. Look at you. A whole fashion icon.', 'calm');
}

/* ------------------------------------------------------------------ the prize → planets → museum */

async function planetScene(s: ScriptAPI) {
  s.shot('winner');
  await s.n('And now — the prize. The Pineapple ???. The host wheeled it forward in its box. It was humming. Loudly.', 'suspicious');
  await s.say('host', 'Behold! The grand prize! The Pineapple…', { mood: 'calm' });
  await s.say('host', '…honestly we never figured out the name. It just does… this.', { mood: 'calm' });
  // reveal + open the box
  s.stage('prizeShown', true);
  await s.wait(300);
  for (let i = 0; i <= 10; i++) { s.stage('prizeOpen', i / 10); await s.wait(50); }
  s.sfx('choir');
  s.shake(0.8);
  await s.cat('It is beautiful. It is humming my favourite song. Which is also the only song I know.', 'Mrr!', 'sparkle');
  await s.n('The Pineapple ??? opened. Not like a box. Like a DOOR. A swirling, golden, impossible door in the air.', 'shocked');
  s.sfx('swoosh');
  s.shake(1.4);
  s.confetti();
  await s.n('And it pulled you in. Hat, boots, bow and all. Off the stage. Off the PLANET.', 'furious');
  await s.cat('WORTH IT. TOTALLY WORTH IT. WHERE ARE WE GOING?!', 'MRROW!', 'excited');

  // Planet Bark — 3 options
  s.sfx('swoosh');
  await s.wait(300);
  await s.n('First stop: Planet Bark. A world of nothing but dogs. Thousands of them. All extremely pleased to see you.', 'defeated');
  await s.say('lucky', 'Wait — I got pulled in too! Oh. OH. This is my ANCESTRAL HOMEWORLD. I am home. Also you are the only cat here. Good luck.', { name: 'Lucky', mood: 'calm' });
  const greet = await s.choose([
    { text: 'Greet the dogs with regal dignity', sub: '(proud meow)', icon: '👑' },
    { text: 'Hiss at everything on principle', sub: '(hiss)', icon: '😾' },
    { text: 'Immediately start the zoomies', sub: '(chaos)', icon: '💨' },
  ]);
  if (greet === 0) { s.emote('proud'); await s.cat('Greetings, dogs. You may admire the hat. Single file.', 'Mrow.', 'proud'); await s.n('The dogs form an orderly, worshipful queue. You are, apparently, their new monarch. This is fine.', 'annoyed'); s.flag('planet', 'king'); }
  else if (greet === 1) { s.emote('stare'); await s.cat('HSSSS. On principle. Nothing personal.', 'Ffsss!', 'stare'); await s.n('The dogs find this ADORABLE. They are now all your biggest fans. Hissing has, somehow, backfired upward.', 'annoyed'); s.flag('planet', 'hiss'); }
  else { s.emote('zoomies'); await s.cat('NO TIME TO TALK. ZOOMIES.', 'MRP!', 'zoomies'); s.shake(0.5); await s.n('You and ten thousand dogs do the zoomies in perfect harmony. It is, I will admit, beautiful. Do not tell anyone I said that.', 'calm'); s.flag('planet', 'zoom'); }

  // more planets montage
  s.sfx('swoosh');
  await s.wait(250);
  await s.n('Then the ??? pulled you onward, planet after planet, faster and faster:', 'suspicious');
  await s.n('Planet Yarn, where the ground itself unravelled. You were in heaven for six hours.', 'calm');
  await s.n('Planet Nap, where it is always 3pm and always sunny. You refused to leave. The ??? dragged you out by the hat.', 'annoyed');
  await s.n('Planet Box — every building a cardboard box. You tried to sit in the entire planet.', 'annoyed');
  await s.cat('Best. Vacation. EVER. Ten out of ten. Would get sucked into a mystery fruit again.', 'Mrrr!', 'happy');

  // museum ending
  s.sfx('swoosh');
  s.shake(1.0);
  await s.wait(300);
  await s.n('And then, as suddenly as it began, the door set you down — gently — in a vast, quiet hall.', 'calm');
  await s.n('A museum. The Museum of the Pineapple ???. And there, on a velvet pedestal, under a golden light…', 'curious');
  await s.n('…was a statue. Of a small black cat. In a pineapple hat. With a plaque that read: "THE ONE WHO LOVED IT MOST."', 'shocked');
  await s.cat('…Is that ME? That is me. I am in a MUSEUM. I am HISTORY.', 'Mrow?!', 'surprised');
  await s.n('The plaque had a second line, in smaller letters. It said: "Chapter 1 of ???"', 'suspicious');
  await s.cat('Chapter ONE? There is MORE?!', 'MRP?!', 'excited');
  await s.n('Oh, there is more. There is always more. But that, my fruit-obsessed friend, is a problem for another day.', 'defeated');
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
  ['paradise', paradiseScene],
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
  await doorOpen(s);
  await runFrom(s, 'paradise');
}

/** Resume the cutscene after a refresh mid-adventure. */
export async function resumeAdventure(s: ScriptAPI, beat: Beat) {
  await runFrom(s, beat);
}
