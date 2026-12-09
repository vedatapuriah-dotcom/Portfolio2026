// The opening of the House of House project, rebuilt from the Figma prototype:
//   Screen 1: five photos with three large logos that keep shifting. Hovering the blue logo
//             spreads the logos apart. Clicking it opens screen 2.
//   Screen 2: the three logo versions bounce into a row, then the project page slides up.
// If this file is removed, the page simply opens on the project page.
(() => {
  // Timing settings (in milliseconds)
  const MOVE = 300;          // screen 1: time the large logos take to shift
  const HOLD = 700;          // screen 1: pause between shifts
  const FADE = 550;          // change from screen 1 to screen 2
  const BEFORE_BOUNCE = 250; // screen 2: short pause before logos 1 and 3 bounce
  const BOUNCE = 900;        // screen 2: length of the bounce
  const BEFORE_SLIDE = 2450; // screen 2: time before the project page starts to slide up
  const SLIDE = 1900;        // time the project page takes to slide up

  // Everything is measured on the Figma screen: 1608 wide x 904 tall
  const u = (n) => `${(n / 16.08).toFixed(3)}cqw`;
  const FOLDER = 'house-of-house/';

  // Moves everything on screen 1 to the right, so the space on both sides is equal
  const CENTRE = 23;

  // [file, left, top, width, height] - listed from back to front
  const PHOTOS = [
    ['intro-casual.webp', 190, 235, 246, 437],
    ['intro-churros.webp', 410, 79, 281, 499],
    ['intro-dj.webp', 850, 108, 281, 500],
    ['intro-letters.webp', 673, 380, 226, 401],
    ['intro-clothes.webp', 1104, 358, 226, 402],
  ];

  // Screen 1 positions: [centre x, centre y, angle] for first, second and hover positions
  const BIG = {
    blue: { file: 'large-blue.png', width: 177.6, poses: [[286.5, 123.5, 0], [286.5, 122, -11.5], [203, 47, -11.5]] },
    purple: { file: 'large-purple.png', width: 227.5, poses: [[1258.5, 219.5, 19.3], [1301.5, 187.5, -7.5], [1344.5, 60.5, -7.5]] },
    green: { file: 'large-green.png', width: 249.3, poses: [[469.5, 773.5, 0], [489, 754, -20.6], [436, 837, -20.6]] },
  };
  const BLUE_ON_SCREEN_2 = [803.5, 454, 0];
  const BLUE_SIZE = 319; // width of the blue logo on screen 2

  // The bounce, as a share of the starting distance. 1 = starting point, 0 = final place
  const SPRING = [1, 0.49, -0.2, -0.21, 0.13, 0.02, -0.047, 0.01, 0.01, 0];

  const add = (parent, tag, className, styles = {}) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    Object.assign(el.style, styles);
    parent.appendChild(el);
    return el;
  };
  const picture = (parent, file, className, styles) => {
    const img = add(parent, 'img', className, styles);
    img.src = FOLDER + file;
    img.alt = '';
    return img;
  };
  const place = ([x, y, angle], scale = 1) =>
    `translate(${u(x)}, ${u(y)}) translate(-50%, -50%) rotate(${angle}deg) scale(${scale})`;
  const box = (left, top, width, height) => ({ left: u(left), top: u(top), width: u(width), height: height ? u(height) : 'auto' });

  const intro = add(document.body, 'div', 'intro');
  const frame = add(intro, 'div', 'intro-frame');
  document.body.classList.add('intro-on');
  scrollTo(0, 0);

  // Screen 1
  PHOTOS.forEach(([file, left, ...size]) => picture(frame, file, 'intro-photo', box(left + CENTRE, ...size)));

  const big = {};
  Object.entries(BIG).forEach(([name, logo]) => {
    // the blue logo is made at its screen 2 size and scaled down, so it stays sharp when it grows
    const base = name === 'blue' ? BLUE_SIZE : logo.width;
    const el = picture(frame, logo.file, `intro-logo intro-${name}`, { width: u(base) });
    big[name] = { el, scale: logo.width / base, poses: logo.poses.map(([x, y, angle]) => [x + CENTRE, y, angle]) };
  });

  // Screen 2
  const brand = picture(frame, 'slink-bardot.png', 'intro-second', box(729, 100, 151, 148));
  const group = () => add(frame, 'div', 'intro-second intro-group');
  const number = (parent, text, x, colour) => {
    const el = add(parent, 'div', 'intro-number', { ...box(x - 60, 645, 120, 100), color: colour, fontSize: u(82) });
    el.textContent = text;
  };
  const first = group();
  picture(first, 'large-green.png', '', box(102, 306, 443));
  number(first, '1', 304, '#e8357f');
  const second = group();
  number(second, '2', 804, '#1f4d9c');
  const third = group();
  picture(third, 'large-purple.png', '', box(1068, 292, 429));
  number(third, '3', 1309, '#c4fb70');
  first.style.translate = `0 ${u(-174)}`;
  third.style.translate = `0 ${u(173)}`;

  // The blue logo is the button, just like in the prototype
  const button = add(frame, 'button', 'intro-button', box(105 + CENTRE, 0, 285, 220));
  button.type = 'button';
  button.setAttribute('aria-label', 'Continue to House of House');

  const show = (index, duration = MOVE) => {
    Object.values(big).forEach(({ el, scale, poses }) => {
      el.style.transitionDuration = `${duration}ms`;
      el.style.transform = place(poses[index], scale);
    });
  };

  // Screen 1 loop
  let timer;
  let current = 0;
  let started = false;
  const loop = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      current = 1 - current;
      show(current);
      loop();
    }, MOVE + HOLD);
  };
  show(0, 0);
  loop();

  const spread = () => {
    if (started) return;
    clearTimeout(timer);
    show(2);
  };
  const settle = () => {
    if (started) return;
    current = 0;
    show(current);
    loop();
  };
  button.addEventListener('pointerenter', spread);
  button.addEventListener('pointerleave', settle);
  button.addEventListener('focus', () => { if (button.matches(':focus-visible')) spread(); });
  button.addEventListener('blur', settle);

  button.addEventListener('click', () => {
    if (started) return;
    started = true;
    clearTimeout(timer);
    button.remove();

    // the blue logo travels to the middle while everything else fades out
    intro.classList.add('two');
    big.blue.el.style.transitionDuration = `${FADE}ms`;
    big.blue.el.style.transform = place(BLUE_ON_SCREEN_2, 1);

    const bounce = (el, distance) => {
      el.animate(
        SPRING.map((share) => ({ translate: `0 ${u(distance * share)}` })),
        { duration: BOUNCE, delay: FADE + BEFORE_BOUNCE, fill: 'both', easing: 'linear' }
      );
    };
    bounce(first, -174);
    bounce(third, 173);

    // after the colour variations, the three snails come together (house-of-house-snails.js), then the project page slides up
    setTimeout(() => (window.houseSnails ? window.houseSnails(intro, reveal) : reveal()), FADE + BEFORE_SLIDE);
  });

  // The project page slides up over screen 2
  function reveal() {
    const project = document.querySelector('.project');
    project.classList.add('sliding');
    const slide = project.animate(
      [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }],
      { duration: SLIDE, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'both' }
    );
    slide.onfinish = () => {
      intro.remove();
      slide.cancel();
      project.classList.remove('sliding');
      document.body.classList.remove('intro-on');
    };
  }
})();
