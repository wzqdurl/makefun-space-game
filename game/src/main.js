// KESTREL REACH — boot and the one loop, plus the screenshot hook.
// ?seed=N fixes the Reach. ?shot=start|play|discovery|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createGame } from './game.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(document, canvas, seed);

if (shot !== null) {
  const scene = stageShot(shot, game);
  game.state.screen = scene.screen;
  let painted = 0;
  function paint() {
    game.draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  game.start();
}
