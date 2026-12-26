// All 80 tasks that unlock the mysterious door. Each one is completed by an interaction
// in the house (see story/house.ts). Ids are saved, so never rename one.
import type { SceneId } from '../engine/types';

export interface TaskDef {
  id: string;
  name: string;
  room: SceneId | 'self';
  /** Shown in the task list while the task is still undiscovered. */
  hint: string;
}

const T = (id: string, room: TaskDef['room'], name: string, hint: string): TaskDef => ({ id, name, room, hint });

export const TASKS: TaskDef[] = [
  // ---- living room (20)
  T('window_watch', 'living', 'Watch the birds from the window', 'Something is fluttering outside.'),
  T('toy_play', 'living', 'Play with the pineapple cat toy', 'A very suspicious toy appeared.'),
  T('toy_chase', 'living', 'Chase the pineapple toy 3 times', 'That toy has wheels…'),
  T('tissue_pull', 'living', 'Pull out ALL the tissues', 'The tissue box is begging for it.'),
  T('sofa_scratch', 'living', 'Scratch the sofa', 'Owner says no. Owner is not here.'),
  T('cushion_knead', 'living', 'Knead the pineapple cushion', 'Make biscuits somewhere soft.'),
  T('tv_watch', 'living', 'Watch the Pineapple Channel', 'The TV is on.'),
  T('shelf_knock', 'living', 'Knock 3 things off the shelf', 'Gravity needs testing.'),
  T('plant_sniff', 'living', 'Sniff the potted plant', 'That is not a normal houseplant.'),
  T('lamp_bat', 'living', 'Bat the lamp string', 'Dangly.'),
  T('picture_look', 'living', 'Inspect the family portrait', 'There is a picture on the wall.'),
  T('clock_check', 'living', 'Check what time it is', 'Tick tock.'),
  T('rug_roll', 'living', 'Roll on the rug', 'Rugs are for rolling.'),
  T('door_sniff', 'living', 'Sniff the mysterious door', 'It smells… tropical.'),
  T('door_listen', 'living', 'Listen at the mysterious door', 'Is that singing?'),
  T('frontdoor_try', 'living', 'Try to open the front door', 'The outside world awaits.'),
  T('sunbeam_nap', 'living', 'Nap in the sunbeam', 'A warm patch of light.'),
  T('box_sit', 'living', 'Sit in the cardboard box', 'If it fits…'),
  T('remote_sit', 'living', 'Sit on the TV remote', 'Click.'),
  T('vase_push', 'living', 'Push the vase to the edge', 'It is too close to the edge. Fix that.'),
  // ---- kitchen (18)
  T('fridge_open', 'kitchen', 'Look inside the fridge', 'Cold box of mysteries.'),
  T('bowl_drink', 'kitchen', 'Drink from your water bowl', 'You are thirsty.'),
  T('bowl_food', 'kitchen', 'Check your food bowl', 'Is it dinner time? It is always dinner time.'),
  T('sink_tap', 'kitchen', 'Turn on the kitchen tap', 'The sink has a tap.'),
  T('fruitbowl', 'kitchen', 'Inspect the fruit bowl', 'A balanced selection of fruit, surely.'),
  T('counter_jump', 'kitchen', 'Jump on the counter', 'Forbidden. Tempting.'),
  T('oven_peek', 'kitchen', 'Peek in the oven', 'Something smells good.'),
  T('calendar', 'kitchen', 'Read the calendar', 'What day is it?'),
  T('cookiejar', 'kitchen', 'Knock over the cookie jar', 'It is on the counter edge.'),
  T('trash_dig', 'kitchen', 'Dig through the trash', 'Treasure? Treasure.'),
  T('cupboard', 'kitchen', 'Open a cupboard', 'Little doors.'),
  T('owner_morning', 'kitchen', 'Say good morning to your owner', 'Your human is in the kitchen.'),
  T('owner_snack', 'kitchen', 'Beg your owner for a snack', 'Big eyes. Bigger eyes.'),
  T('owner_rub', 'kitchen', 'Rub against your owner’s legs', 'Mark your territory.'),
  T('juice_carton', 'kitchen', 'Read the juice carton label', 'There is a carton on the table.'),
  T('table_hide', 'kitchen', 'Hide under the kitchen table', 'Secret base.'),
  T('magnets', 'kitchen', 'Rearrange the fridge magnets', 'Letters on the fridge.'),
  T('icecube', 'kitchen', 'Bat an ice cube around', 'Something slid across the floor.'),
  // ---- bedroom (16)
  T('bed_jump', 'bedroom', 'Jump on the bed', 'Bouncy.'),
  T('pillow_steal', 'bedroom', 'Steal the owner’s pillow', 'It is clearly yours now.'),
  T('wardrobe', 'bedroom', 'Open the wardrobe', 'What does your owner wear?'),
  T('mirror_admire', 'bedroom', 'Admire yourself in the mirror', 'Who is that handsome cat?'),
  T('alarm', 'bedroom', 'Bat the alarm clock', 'It ticks. Rude.'),
  T('toybox', 'bedroom', 'Dig through the toy box', 'Toys!'),
  T('poster', 'bedroom', 'Read the poster', 'Motivational.'),
  T('slippers', 'bedroom', 'Attack the slippers', 'They look like prey.'),
  T('sockdrawer', 'bedroom', 'Steal a sock', 'The drawer is open a crack.'),
  T('window_bed', 'bedroom', 'Stare out the bedroom window', 'Another window!'),
  T('laundry', 'bedroom', 'Jump in the laundry basket', 'Warm clothes.'),
  T('nightlight', 'bedroom', 'Switch on the night light', 'A little lamp by the bed.'),
  T('diary', 'bedroom', 'Peek at the owner’s diary', 'Private. Very private.'),
  T('under_bed', 'bedroom', 'Look under the bed', 'Dark and dusty.'),
  T('laser', 'bedroom', 'Catch the laser dot 5 times', 'A laser pointer on the dresser…'),
  T('yarn', 'bedroom', 'Unravel the yarn ball', 'Yellow yarn. Unwind it all.'),
  // ---- bathroom (14)
  T('bathtub', 'bathroom', 'Look in the bathtub', 'Bubbles?'),
  T('tp_roll', 'bathroom', 'Unroll the toilet paper', 'You know you want to.'),
  T('toothbrush', 'bathroom', 'Inspect the toothbrush', 'Minty? Probably not.'),
  T('scale', 'bathroom', 'Step on the scale', 'How heavy is a cat?'),
  T('curtain', 'bathroom', 'Climb the shower curtain', 'Up up up.'),
  T('duck', 'bathroom', 'Squeak the rubber duck', 'Squeak?'),
  T('cabinet', 'bathroom', 'Open the mirror cabinet', 'Medicine cabinet.'),
  T('towel', 'bathroom', 'Knock down the towel', 'It hangs there smugly.'),
  T('toilet', 'bathroom', 'Stare into the toilet', 'The forbidden bowl.'),
  T('soap', 'bathroom', 'Sniff the soap', 'Fancy soap.'),
  T('drip', 'bathroom', 'Watch the dripping tap', 'Drip… drip…'),
  T('litter', 'bathroom', 'Inspect your litter box', 'Your private office.'),
  T('mirror_bath', 'bathroom', 'Make faces in the mirror', 'Show your best face.'),
  T('hairdryer', 'bathroom', 'Stare at the hair dryer', 'The loud enemy.'),
  // ---- the cat itself (tap the cat) (6)
  T('cat_meow', 'self', 'Meow loudly at nothing', 'Tap yourself.'),
  T('cat_groom', 'self', 'Groom yourself', 'Tap yourself.'),
  T('cat_hat', 'self', 'Straighten your pineapple hat', 'Tap yourself.'),
  T('cat_zoomies', 'self', 'Do the zoomies', 'Tap yourself.'),
  T('cat_hairball', 'self', 'Cough up a hairball', 'Tap yourself. Sorry.'),
  T('narrator_poke', 'self', 'Annoy the narrator', 'Poke the narrator’s picture a few times.'),
  // ---- hidden mini pineapples (6)
  T('mini_sofa', 'living', 'Find the mini pineapple behind the sofa', 'Hidden pineapple #1 (living room)'),
  T('mini_plant', 'living', 'Find the mini pineapple in the plant pot', 'Hidden pineapple #2 (living room)'),
  T('mini_fridge', 'kitchen', 'Find the mini pineapple on top of the fridge', 'Hidden pineapple #3 (kitchen)'),
  T('mini_slipper', 'bedroom', 'Find the mini pineapple in a slipper', 'Hidden pineapple #4 (bedroom)'),
  T('mini_tub', 'bathroom', 'Find the mini pineapple in the bubbles', 'Hidden pineapple #5 (bathroom)'),
  T('mini_rug', 'living', 'Find the mini pineapple under the rug', 'Hidden pineapple #6 (living room)'),
];

// How many cat things the house actually contains (every hotspot). Kept at 80 so the
// house stays full of things to do.
export const TASK_TOTAL = 80;
// How many cat things you must do to unlock the Mysterious Door. Repeats count, so this
// is just a target the counter climbs to — you never have to find unique ones.
export const TASK_GOAL = 20;
export const TASK_BY_ID = Object.fromEntries(TASKS.map((t) => [t.id, t]));

if (TASKS.length !== TASK_TOTAL || new Set(TASKS.map((t) => t.id)).size !== TASK_TOTAL) {
  // eslint-disable-next-line no-console
  console.error(`Task table must have exactly ${TASK_TOTAL} unique tasks, has ${TASKS.length}`);
}
