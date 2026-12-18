# Emberfall Duels: elemental card battler — 48 cards, 4 suits, 8 rivals, 3 modes, readable AI intent

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/efrendi111094-crypto/makefun-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/efrendi111094-crypto/makefun-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original elemental card battler that plays offline in a desktop browser. Pick one of
4 champions (Ember ▲, Tide ●, Grove ◆, Storm ✦ — each suit beats another for +1 combat
damage), then duel through an 8-rival campaign that unlocks a new card per win, a Quick
Duel, or an Arena Draft where you pick 12 cards from 36 offers. 48 cards with Guard,
Swift, Venom, Thorns, Siphon, Freeze, Rally, armor and fatigue; the rival's next turn
is always shown in an intent banner, so every hand is a decision you can read and
counter. Animated card play, floating damage numbers, synthesized sound, keyboard
(1–8, Space, H, Esc) and mouse controls. No network, no libraries, no build step.

## Run it

```sh
node serve.ts
# open http://localhost:8080 — or serve game/ with any static server
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes game/, screenshots/ and dossier.json to out/
```

Layout: `game/index.html` plus `game/css/` (table, cards, screens) and `game/js/`
(cards-data, battle-engine, ai-opponent, render-board, effects-audio, main) — one job
per file. `main.ts` hands the game in; `vendor/makefun-game.ts` is the kit's copy.

---

<sub>Entered on [make.fun](https://make.fun/?ref=tzrh51cg&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
