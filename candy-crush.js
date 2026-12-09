// The flip puzzle: clicking a piece turns it over, "flip all" turns every piece together.
const pieces = document.querySelectorAll('.piece');
const flipAll = document.getElementById('flip-all');

function flip(piece, toBack, delay = 0) {
  piece.style.setProperty('--d', delay + 's');                 // small delay so "flip all" ripples across the jar
  const flipped = (toBack === undefined) ? !piece.classList.contains('flipped') : toBack;
  piece.classList.remove('turning');
  void piece.offsetWidth;                                       // restart the animation
  piece.classList.add('turning');
  piece.classList.toggle('flipped', flipped);
  piece.setAttribute('aria-pressed', flipped);
  piece.addEventListener('animationend', () => piece.classList.remove('turning'), { once: true });
}

pieces.forEach(piece => {
  piece.addEventListener('click', () => flip(piece));
  // pieces are <div role="button">, so Enter and Space must flip them too
  piece.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(piece); }
  });
});

flipAll.addEventListener('click', () => {
  // if any piece still shows its front, turn all to the back; otherwise turn all back to the front
  const toBack = [...pieces].some(p => !p.classList.contains('flipped'));
  pieces.forEach((p, i) => flip(p, toBack, i * 0.04));
  flipAll.textContent = toBack ? 'flip back' : 'flip all';
});

// Stickers: they turn and shift a little as the cursor moves around them, then settle back.
document.querySelectorAll('.cell').forEach(cell => {
  const sticker = cell.querySelector('.sticker');
  if (!sticker) return;
  cell.addEventListener('pointermove', e => {
    const box = cell.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;    // -0.5 (left edge) to 0.5 (right edge)
    const y = (e.clientY - box.top) / box.height - 0.5;
    sticker.style.setProperty('--turn', (x * 24) + 'deg');
    sticker.style.setProperty('--mx', (x * 18) + 'px');
    sticker.style.setProperty('--my', (y * 18) + 'px');
  });
  cell.addEventListener('pointerleave', () => {
    ['--turn', '--mx', '--my'].forEach(name => sticker.style.removeProperty(name));
  });
});

// Stickers also turn as the page scrolls: the angle follows where each one is on the screen.
function turnOnScroll() {
  document.querySelectorAll('.cell .sticker').forEach(sticker => {
    const box = sticker.parentElement.getBoundingClientRect();
    const place = (box.top + box.height / 2) / window.innerHeight - 0.5;   // 0 when it is mid-screen
    const angle = Math.max(-1, Math.min(1, place)) * 28;
    sticker.style.setProperty('--scroll', angle + 'deg');
  });
}
document.addEventListener('scroll', turnOnScroll, { passive: true, capture: true });
window.addEventListener('resize', turnOnScroll);
turnOnScroll();
