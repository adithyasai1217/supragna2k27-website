import assert from 'node:assert/strict';
import { transitionFlight } from '../src/transition/flight.ts';

for (const width of [320, 390, 760, 1280, 1920, 2560]) {
 for (const ratio of [28, 1.589386 / 0.12 * 1.2]) {
  const W = Math.max(66, Math.min(144, width * 0.095));
  const body = W * ratio;
  const { path, start, end } = transitionFlight(width, 900, body, W * 3);
  assert(path.at(start).x <= -W * 3 + 0.01, 'The head must begin outside the screen.');
  const tail = path.at(end - body);
  assert(tail.x >= width + W * 3 - 0.01, 'The entire tail must clear the screen.');
  assert(tail.x <= width + W * 3 + 0.01, 'Do not keep flying through an invisible exit stretch.');
  let previous = -Infinity;
  for (let i = 0; i <= 100; i++) {
    const head = path.at(start + (end - start) * i / 100);
    assert(Number.isFinite(head.x) && Number.isFinite(head.y));
    assert(head.x > previous, 'The dragon must keep moving toward the exit.');
    previous = head.x;
  }
 }
}
console.log('Transition flight passed at six viewport widths: full entrance, continuous flight, complete exit.');
