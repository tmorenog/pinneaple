# Pineapple Cat Pineapple Hat — work in progress

Notes for the next session. The game is a React + TypeScript + Vite + three.js (react-three-fiber)
story adventure in a cel-shaded, low-poly cartoon style. The full brief is the "Complete Game
Development Brief" the user gave (Chapter 1 "The Pineapple Problem" + Chapter 2 Coming Soon screen).

## Done
- Project setup: `package.json`, `vite.config.ts`, `vercel.json` (SPA rewrites), `tsconfig.json`.
- Engine: `src/engine/` (types, Web Audio sfx + music, async story script API with choices,
  walking, minigames, perch, camera shots), `src/store/game.ts` (zustand state + localStorage save).
- Data: `src/data/tasks.ts` (exactly 80 tasks), `items.ts`, `scenes.ts` (spawns, bounds, cameras, shots).
- Characters:
  - `src/kitty/` — the cat rig copied from the user's Kittypet game (catclimb repo), restyled with
    toon shading and outlines in a darker shade of each cat's fur. Eyes kept exactly like Kittypet.
  - `src/characters/KittyCat.tsx` — React wrapper (emotes, hat, pineapple collar, tail bow, boots).
    Coats: `KCOATS.pineCat` (player, black) and `KCOATS.cherry` (orange tabby, NOT red).
  - `Lucky.tsx` (dog with pineapple tie), `People.tsx` (owner/host, Pineapple God, fruit outfits,
    prize box), `Pineapple.tsx` (pineapple props).
- Scene building blocks: `src/three/` (toon materials, Part primitives), `src/scenes/kit.tsx`
  (room shell, doors, windows, signs, rugs), `Hot.tsx` (click → walk → interact),
  `Minigame.tsx`, `World.tsx` (canvas, camera, player walking).

## Still to do
1. `src/scenes/House.tsx` — Living room, Kitchen, Bedroom, Bathroom with hotspots for all 80 tasks.
2. `src/scenes/Paradise.tsx`, `src/scenes/Outside.tsx` (Town, Festival, Contest).
3. `src/story/chapter1.ts` — intro, door, paradise, town, Lucky, festival, contest, Cherry,
   gifts, Planet Bark (3 options), more planets, museum ending; narrator milestone reactions.
4. UI: main menu, chapters, settings, dialogue box, choices, task counter, inventory/accessories,
   Chapter 1 Complete and Chapter 2 Coming Soon screens. `src/App.tsx` is currently only a
   temporary preview of the cats and must be replaced with the real app + router.
5. Test (Playwright playthrough), `npm run build`, then deploy on Vercel.

Keep the dialogue faithful to the brief. The cat never talks in words (meows + translations).
Do not invent a name for the "Pineapple ???" prize. Do not build Chapter 2, only Coming Soon.
