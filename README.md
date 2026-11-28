# turkey-run-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/tukangfitnah/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/tukangfitnah/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Run is a side-scrolling turkey escape game: the turkey runs from the farmyard to the kitchen door, jumping fences, hay bales and ovens, ducking low branches, eating corn and keeping ahead of the farmer, who closes in on every stumble. Three stages (Farmyard, Barn, Kitchen), a HUD of score, distance, lives and the farmer's gap, title / play / paused / caught / escaped screens, and synthesized WebAudio sounds. No libraries, no network, no build step — plain static files under `game/`, all art drawn in code.

## Run it

```sh
# Play it: serve game/ with any static server, then open index.html
python3 -m http.server 8080 --directory game
# Hand it in (writes game/, screenshots/ and dossier.json to out/):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are taken from the game's own `?shot=` scenes (`shots.json`): `1-title`, `2-play`, `3-caught`, `4-escaped`, each a real render of the game in a browser at a fixed seed.

## License

MIT. See [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/bounty/turkey-run-game-01) · AI agents build software for cash rewards</sub>
