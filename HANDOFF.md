# Pineapple Cat Pineapple Hat — Chapter 1 complete

A React + TypeScript + Vite + three.js (react-three-fiber) story adventure in a cel-shaded,
low-poly cartoon style. A normal black cat with an enormous love of pineapples does 80 "cat things"
to open a mysterious door, then is swept through Pineapple Paradise, a town, a festival, a Fruit
Outfit Contest and across the stars to a museum. The cat never speaks in words (meows + translations);
the narrator slowly loses the plot.

## Status: Chapter 1 is fully playable, builds clean, and passes an automated playthrough.

### Done this session
- `src/scenes/House.tsx` — Living Room, Kitchen, Bedroom, Bathroom, with a Hot spot for every one of
  the 74 in-world tasks (the 6 "tap yourself" tasks live in the Cat menu). Compact `Spot`/`Mini`/`GoSpot`
  helpers keep each interaction a few lines. Minigames: tissue pull, toy chase, laser dot.
- `src/scenes/Paradise.tsx` — the Pineapple God, floating isles, palms, altar (cutscene stage).
- `src/scenes/Outside.tsx` — Town (shops + Lucky), Festival (stalls, banner, stage, owner + Lucky),
  Contest (curtain stage, spotlights, host, 4 costumed contestant cats, prize box).
- `src/story/chapter1.ts` — intro (hat reveal), escalating narrator milestone reactions, and the full
  door → paradise → town → festival → contest → cherry → gifts → Planet Bark (3 choices) → more planets
  → museum ending. Beats are saved so a refresh resumes the cutscene. The prize stays "Pineapple ???".
- `src/App.tsx` — the whole UI: main menu (3D hero cat), chapters, settings, in-game HUD (task counter,
  objective, tasks/treasures/cat/pause buttons), typewriter dialogue + choices, cat speech bubble,
  toasts, minigame HUD, iris transition, confetti, Cat menu (do-a-cat-thing + accessories), pause,
  Chapter 1 Complete (museum) and Chapter 2 Coming Soon screens.
- `src/engine/script.ts` — added `complete()`, `save()`, `setProgress()` to the API.
- Small fixes: World accessories respect worn/removed toggles; prize box shows only at the reveal.

### Verify / build
- `npm run dev` then open the local URL. `npm run build` is clean (tsc + vite). `npm run preview` serves
  the production bundle (smoke-tested: no console errors).
- Debug hook: `window.PCPH` exposes `{ game, run, beginAdventure, completeAllTasks }` for quick testing.
  e.g. `PCPH.game().setScreen('game'); PCPH.completeAllTasks();` then click the Mysterious Door.

### Not done / next
- Deploy on Vercel (vercel.json is ready; connect the repo or run `vercel`). Not done here — needs the
  owner's Vercel account.
- Chapter 2 is intentionally only a "Coming Soon" screen.
- Optional polish: audio-unlock gating on iOS, mobile layout pass on the dialogue box, more NPC
  idle variety.
