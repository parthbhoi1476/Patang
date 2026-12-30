<p align="center">
  <a href="https://patang-sky-loops.giftedheron3.chatgpt.site/"><img src="dist/logo.webp" alt="Patang" width="350"></a>
</p>

<p align="center"><strong>One kite. Thirty fireflies. Sixty seconds over Jaipur.</strong></p>

<p align="center">
  <a href="https://patang-sky-loops.giftedheron3.chatgpt.site/"><strong>Play Patang</strong></a>
  &nbsp; · &nbsp;
  <a href="https://patang-sky-loops.giftedheron3.chatgpt.site/demo.html">Watch the 28-second demo</a>
</p>

[![Jaipur at dusk in Patang](dist/cover.webp)](https://patang-sky-loops.giftedheron3.chatgpt.site/)

Fly a paper kite over Jaipur and draw loops around fireflies to light the city's lanterns. The bigger the loop, the more you can catch, but a single storm cloud can cost you your streak.

## Your first flight

1. Drag with a finger or mouse to circle a group of fireflies. Cross your own trail or release near the starting point to close the loop. Your first catch starts the clock.
2. Catch a storm cloud **on its own** to turn it into three blue fireflies worth double. Catch a cloud and fireflies together and you lose three seconds and your combo.
3. Light all 30 lanterns to unlock double scoring for the rest of the round.

| Flight | Time | Challenge |
| --- | --- | --- |
| Classic | 60 seconds | A new sky on each run |
| Daily | 45 seconds | Faster winds and a repeatable layout that changes at midnight IST |

On a trackpad, press **Space** to start a trail and press it again to finish. **P** pauses or resumes, **Esc** pauses and **M** toggles sound. Unlock four kite designs as you play. Your best scores and kite choices stay in your browser.

## Run locally

From the repository root, serve the game with Python 3.

```sh
python -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000/). The game runs directly from the HTML, CSS and JavaScript in `dist/`. It needs no build step, package installation or API keys.

## How it works

| File | Responsibility |
| --- | --- |
| [flight.js](dist/flight.js) | Detects closed paths and enclosed targets, simulates wind and calculates combos |
| [paint.js](dist/paint.js) | Draws the kites, storms, fireflies and lanterns on Canvas |
| [game.js](dist/game.js) | Connects pointer input, animation, audio, menus and local records |
| [flight.test.cjs](flight.test.cjs) | Tests loop geometry, scoring, daily seeds, replay and screen rotation |

Run the tests from the repository root with Node.js 18 or later.

```sh
node --test flight.test.cjs
```

## Credits

Created by [Parth Bhoi](https://github.com/parthbhoi1476) for the Astra 6.3 Game Builders Challenge. Artwork was generated for Patang with ChatGPT and the instrumental track with Sound. Sound effects use the Web Audio API. Nunito is by the Nunito Project Authors and is distributed under the [SIL Open Font License](dist/Nunito-License.txt).
