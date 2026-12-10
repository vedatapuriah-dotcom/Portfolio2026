const $ = (id) => document.getElementById(id);

// Lamp: click to switch between light and dark
$('lamp').addEventListener('click', () => document.body.classList.toggle('lamp-on'));

// Bag: first click pops the items out, the next click puts them back in
let bagOpen = false;
$('bag').addEventListener('click', () => {
  bagOpen = !bagOpen;
  document.querySelectorAll('.pop').forEach((el) => {
    el.classList.remove('show', 'hide');
    void el.offsetWidth; // restarts the animation
    el.classList.add(bagOpen ? 'show' : 'hide');
  });
});
document.querySelectorAll('.pop').forEach((el) => {
  el.addEventListener('animationend', () => el.classList.remove('hide'));
});

// Polaroid and "About me" button: open the About pop-up
document.querySelectorAll('[data-open-about]').forEach((el) => {
  el.addEventListener('click', () => $('about').classList.add('open'));
});
const closeAbout = () => { $('about').classList.remove('open'); setTimeout(() => $('about-flip').classList.remove('flipped'), 350); };
$('about-close').addEventListener('click', (e) => { e.stopPropagation(); closeAbout(); });
$('about-close-back').addEventListener('click', (e) => { e.stopPropagation(); closeAbout(); });
$('about-flip').addEventListener('click', () => $('about-flip').classList.toggle('flipped'));   // click the card to flip it
// the little hint that appears when you hover and wait: "Click to flip" on the front, "Drag the stickers around" on the back
const aboutFlip = $('about-flip');
const setAboutHint = () => { aboutFlip.title = aboutFlip.classList.contains('flipped') ? 'Drag the stickers around' : 'Click to flip'; };
new MutationObserver(setAboutHint).observe(aboutFlip, { attributes: true, attributeFilter: ['class'] });
setAboutHint();
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAbout();
});

// Magnets: they follow the pointer and stay where you leave them, always on the cork
// In stage units (992 x 880) the pinboard's visible frame is about x 169-914, y 211-629 (the board picture has a transparent margin,
// so its box is bigger than the board you see). Inside the frame, the cork is x 191-894, y 231-609. Each magnet picture has a transparent
// margin (about 9%) too, so what is kept inside is the visible art, with a small gap (about 6 units) between the art and the frame.
const magnets = [...document.querySelectorAll('[data-magnet]')];
function placeMagnet(magnet, x, y) {
  const stage = magnet.parentElement.clientWidth;
  const u = stage / 992;
  const padX = magnet.offsetWidth * 0.09, padY = magnet.offsetHeight * 0.09;
  const minL = 197 * u - padX, maxR = 888 * u + padX;
  const minT = 237 * u - padY, maxB = 603 * u + padY;
  x = Math.min(Math.max(x, minL - magnet.offsetLeft), maxR - magnet.offsetLeft - magnet.offsetWidth);
  y = Math.min(Math.max(y, minT - magnet.offsetTop), maxB - magnet.offsetTop - magnet.offsetHeight);
  magnet.dataset.pos = `${x / (stage / 100)} ${y / (stage / 100)}`;
  // saved relative to the pinboard width, so magnets stay put when the screen resizes
  magnet.style.translate = `${(x / stage) * 100}cqw ${(y / stage) * 100}cqw`;
}
const currentPos = (magnet) => {
  const old = magnet.parentElement.clientWidth / 100;
  const [px = 0, py = 0] = (magnet.dataset.pos || '').split(' ').filter(Boolean).map(Number);
  return [px * old, py * old];
};
magnets.forEach((magnet) => {
  magnet.addEventListener('pointermove', (e) => {
    const box = magnet.getBoundingClientRect();
    const [px, py] = currentPos(magnet);
    placeMagnet(magnet, px + e.clientX - (box.left + box.width / 2), py + e.clientY - (box.top + box.height / 2));
  });
  magnet.addEventListener('load', () => placeMagnet(magnet, ...currentPos(magnet)));

  // Some magnets open a project when you click them (data-href in the HTML).
  // A press that moved the magnet is a drag, not a click, so it only counts as a click if the pointer barely moved.
  if (magnet.dataset.href) {
    let downX = 0, downY = 0;
    magnet.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
    magnet.addEventListener('click', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 8) return;
      // data-new-tab: the page is on another website (Canva), so it opens in a new tab and your portfolio stays open
      if (magnet.hasAttribute('data-new-tab')) window.open(magnet.dataset.href, '_blank', 'noopener');
      else location.href = magnet.dataset.href;
    });
  }
});
// The bag sits in front of every magnet. A magnet follows the pointer while it is over the magnet, so once the pointer slides
// onto the bag the magnet would stop at the bag's edge. Keep following the same magnet while the pointer is over the bag,
// so a magnet can be taken in behind the bag and moved around there.
let heldMagnet = null;
magnets.forEach((m) => m.addEventListener('pointerenter', () => { heldMagnet = m; }));
document.addEventListener('pointermove', (e) => {
  if (!heldMagnet || e.target === heldMagnet) return;
  if (e.target.closest && e.target.closest('#bag')) {
    const box = heldMagnet.getBoundingClientRect();
    const [px, py] = currentPos(heldMagnet);
    placeMagnet(heldMagnet, px + e.clientX - (box.left + box.width / 2), py + e.clientY - (box.top + box.height / 2));
  } else if (!(e.target.matches && e.target.matches('[data-magnet]'))) {
    heldMagnet = null;
  }
});
// check them on load and whenever the window changes size, not only while dragging
const keepMagnetsOnBoard = () => magnets.forEach((m) => placeMagnet(m, ...currentPos(m)));
window.addEventListener('load', keepMagnetsOnBoard);
window.addEventListener('resize', keepMagnetsOnBoard);
keepMagnetsOnBoard();

// Round "View" cursor over the project cards: it sticks to the pointer with no lag
const cursor = $('cursor');
let cursorX = 0, cursorY = 0, cursorQueued = false;
const moveCursor = () => {
  cursor.style.translate = `${cursorX}px ${cursorY}px`;
  cursorQueued = false;
};
document.addEventListener('pointermove', (e) => {
  cursorX = e.clientX;
  cursorY = e.clientY;
  if (!cursorQueued) { cursorQueued = true; requestAnimationFrame(moveCursor); } // once per frame
});
document.querySelectorAll('.sb-card').forEach((card) => {
  card.addEventListener('pointerenter', (e) => {
    cursorX = e.clientX; cursorY = e.clientY;
    moveCursor(); // already in place before it grows, so it never flies in from elsewhere
    cursor.classList.add('show');
  });
  card.addEventListener('pointerleave', () => cursor.classList.remove('show'));
});
document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('show'));

// Playground: the address ends in #playground, so the browser back button works too
(() => {
  const scroller = document.querySelector('.pg-scroller');
  function show() {
    const open = location.hash === '#playground';
    const wasOpen = document.body.classList.contains('playing');
    document.body.classList.toggle('playing', open);
    if (open && !wasOpen) {
      scroll(0, 0);
      scroller.scrollTop = 0;
      scroller.focus({ preventScroll: true });
    }
    // leaving the playground for the footer ("contact me"): the footer was hidden while the posters were open, so scroll to it now
    if (!open && wasOpen && location.hash === '#connect') {
      $('connect').scrollIntoView(); // same jump as the front page's "contact me"
    }
  }
  addEventListener('hashchange', show);
  // scrolling above or below the posters moves them too
  addEventListener('wheel', (e) => {
    if (document.body.classList.contains('playing') && !scroller.contains(e.target)) scroller.scrollTop += e.deltaY;
  }, { passive: true });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && location.hash === '#playground' && !$('about').classList.contains('open')) location.hash = 'home';
  });
  show();
})();
