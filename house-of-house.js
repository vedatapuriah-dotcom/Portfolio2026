// Snail animation: every snail glides from position 1 to position 2 and back again.

// Speed settings (in seconds)
const GLIDE = 2.6; // time taken to travel between the two positions
const REST = 0.9;  // pause at each position

// The positions come from the two screenshots. The photo grid is measured as 850 wide x 1008 tall.
// [logo, width, position 1: [x, y, angle], position 2: [x, y, angle]]
// logo: a = purple snail, b = green snail, c = blue logo. x and y are the centre of the logo.
const SNAILS = [
  // top left photo
  ['c', 45.5, [40.5, 89, -15], [64.9, 102.5, 12]],
  ['c', 32, [259, 258, 42], [245.9, 227, 42]],
  ['c', 44.8, [249, 462, 154], [215.8, 475.6, 155]],
  // top middle photo
  ['a', 50.3, [355, 18.8, 180], [442.2, 19.1, 180]],
  ['a', 69.3, [309.8, 141.5, 90], [310.2, 116.2, 91]],
  ['a', 83.3, [531.8, 54, -89], [531.8, 132.9, -89]],
  // top right photo
  ['b', 68, [615.5, 221.5, -103], [599.9, 181.2, -103]],
  ['b', 81.3, [599.5, 457, 90], [599.7, 352.7, 90]],
  ['b', 64.3, [816.3, 478.8, 0], [791.4, 478.8, 0]],
  // bottom left photo
  ['a', 75.5, [215.8, 531.8, -180], [245.8, 531.9, -179]],
  ['a', 48.3, [55, 711.8, -66], [110.7, 685.3, 29]],
  ['a', 62, [251.8, 974, -89], [197.6, 981.7, 0]],
  // bottom middle photo
  ['b', 72.3, [337, 553, -111], [377, 622.7, -111]],
  ['b', 83.5, [347.3, 691.5, 12], [326.9, 691.7, 12]],
  ['b', 58.5, [529.5, 647.8, 11], [495.7, 647.6, 12]],
  // bottom right photo
  ['c', 53.8, [716.5, 547.8, -4], [768.6, 582.8, 52]],
  ['c', 36, [597, 612.5, -34], [631.7, 595.5, -38]],
  ['c', 38, [770, 647, 107], [763.2, 702.7, 104]],
];

const LOGOS = {
  a: 'house-of-house/snail-purple.png',
  b: 'house-of-house/snail-green.png',
  c: 'house-of-house/logo-blue.png',
};

const collage = document.getElementById('collage');
const total = 2 * (GLIDE + REST);

// 1 unit of the 850-wide grid, written so it resizes with the screen
const unit = (n) => `${(n / 8.5).toFixed(3)}cqw`;

// A snail-like crawl: it stretches as it sets off and settles as it arrives
const pose = ([x, y, angle], stretch = 0) =>
  `translate(${unit(x)}, ${unit(y)}) translate(-50%, -50%) rotate(${angle}deg) ` +
  `scale(${1 + stretch}, ${1 - stretch * 0.6})`;

const between = (from, to, t) => from.map((value, i) => value + (to[i] - value) * t);

SNAILS.forEach(([logo, width, first, second], i) => {
  const el = document.createElement('div');
  el.className = 'snail';
  el.style.width = unit(width);
  const img = document.createElement('img');
  img.src = LOGOS[logo];
  img.alt = '';
  el.appendChild(img);
  collage.appendChild(el);

  // the blue logo has no snail body, so it doesn't stretch
  const s = logo === 'c' ? 0 : 0.07;
  const at = (seconds) => seconds / total;
  const half = GLIDE + REST;

  // one trip, drawn in small steps: it starts slowly, stretches twice on the way, and slows to a stop
  const STEPS = 24;
  const trip = (start, from, to) => Array.from({ length: STEPS + 1 }, (_, n) => {
    const t = n / STEPS;
    const travelled = t * t * (3 - 2 * t); // ease in and out
    const stretch = s * Math.sin(2 * Math.PI * t) ** 2;
    return { offset: at(start + GLIDE * t), transform: pose(between(from, to, travelled), stretch) };
  });

  el.animate(
    [
      { offset: 0, transform: pose(first) },
      ...trip(REST, first, second),
      ...trip(REST + half, second, first),
    ].map((frame) => ({ ...frame, offset: Math.min(frame.offset, 1) })), // guards against rounding
    // the small delay stops all the snails from setting off at exactly the same moment
    { duration: total * 1000, iterations: Infinity, delay: (i % 5) * 70 }
  );

  // where the snail waits before its delay is over
  el.style.transform = pose(first);
});
