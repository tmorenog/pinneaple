// Inventory items. `wearable` items show on the cat and in the Accessories tab.
export interface ItemDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  wearable?: boolean;
}

export const ITEMS: Record<string, ItemDef> = {
  hat: { id: 'hat', name: 'Pineapple Hat', icon: '🍍', wearable: true, desc: 'Your signature hat. Nobody else has one like it. Nobody else WANTS one like it, says the narrator.' },
  toy: { id: 'toy', name: 'Pineapple Cat Toy', icon: '🧸', desc: 'A plush pineapple with whiskers. It squeaks when bitten. You have bitten it 400 times.' },
  tissue: { id: 'tissue', name: 'Pineapple Tissue', icon: '🧻', desc: 'One single tissue, printed with tiny pineapples. A trophy of war.' },
  sock: { id: 'sock', name: 'Stolen Sock', icon: '🧦', desc: 'Your owner’s left pineapple sock. The right one is still in the drawer. For now.' },
  icecube: { id: 'icecube', name: 'Juice Ice Cube', icon: '🧊', desc: 'A frozen cube of pineapple juice. It is slowly melting in your inventory. Somehow.' },
  yarn: { id: 'yarn', name: 'Yellow Yarn', icon: '🧶', desc: 'What is left of the yarn ball. It is mostly knots now.' },
  feather: { id: 'feather', name: 'Feather', icon: '🪶', desc: 'Found under the bed. Belongs to a bird who was very, very lucky.' },
  minis: { id: 'minis', name: 'Mini Pineapples', icon: '🍍', desc: 'Tiny pineapples hidden around the house. Collect all six!' },
  prize: { id: 'prize', name: 'Pineapple ???', icon: '🎁', desc: 'The contest prize. Nobody is sure what it is yet. It is shaped like a pineapple and it is humming.' },
  collar: { id: 'collar', name: 'Pineapple Collar', icon: '📿', wearable: true, desc: 'A special collar from your owner, with a little pineapple tag. Tap it to look closer…' },
  bow: { id: 'bow', name: 'Tail Bow', icon: '🎀', wearable: true, desc: 'A green bow for your tail. Very fancy. Very dashing.' },
  boots: { id: 'boots', name: 'Boots', icon: '👢', wearable: true, desc: 'Four tiny yellow boots. You walk funny in them for the first ten minutes.' },
  // collectible trio — pack the backpack before the festival
  backpack: { id: 'backpack', name: 'Explorer Backpack', icon: '🎒', desc: 'A little yellow backpack for big adventures. Perfect for sneaking snacks into a festival.' },
  plushPineapple: { id: 'plushPineapple', name: 'Stuffed Pineapple', icon: '🍍', desc: 'A squishy stuffed pineapple. Found under the bed. It has one googly eye missing. You love it more for it.' },
  plushCat: { id: 'plushCat', name: 'Pineapple-Cat Plush', icon: '🐱', desc: 'A tiny plush of a black cat in a pineapple hat. It looks suspiciously familiar. Merch of yourself. Iconic.' },
  // Chapter 2
  picnicLoot: { id: 'picnicLoot', name: 'Picnic Pineapple', icon: '🧺', desc: 'Liberated from a picnic basket on the way to the museum. It was a gift. (It was not a gift.)' },
};
