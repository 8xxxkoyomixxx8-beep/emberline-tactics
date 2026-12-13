# emberline-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/8xxxkoyomixxx8-beep/emberline-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/8xxxkoyomixxx8-beep/emberline-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Emberline Tactics: an original turn-based tactics game played in the browser on an 11x8 grid at a river crossing. Command four units — Bram the Knight, Lio the Archer, Sera the Mage and Wren the Scout, each with its own move, weapon range band, might and once-per-battle skill (Cleave, Volley, Ember Nova, Sprint) — against a six-strong Ash host led by the Ash Warden. Click a unit to see its blue movement range (forests and hills cost extra movement but grant defence and evasion; the river and ruins block the way; ember vents add attack), move, then strike a foe in the red band: a forecast panel shows damage, hit chance and the counterattack before you commit, and foes counterattack when you end inside their range. After your phase the enemy phase answers with its own movement and focus fire. Break all six foes to win; lose all four of yours, or stall past round 30, and the crossing falls. Synthesised WebAudio clicks, hits and turn bells; no libraries, no network, deterministic per seed.

## Run it

```sh
node serve.ts   # serve the game locally, then open http://localhost:8080 — or: node main.ts writes the playable game and its dossier to /output (or $MAKEFUN_OUTPUT_DIR)
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
