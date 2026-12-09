// Record player. To change the playlist, edit TRACKS below.
// A song plays from `src` if you put that file in the "music" folder next to index.html.
// Otherwise it plays the 30-second Apple Music preview of the song (found through `id` or `q`).
(() => {
  const TRACKS = [
    { title: 'Mr. Brightside', artist: 'The Killers', src: 'music/mr-brightside.mp3', id: 1526194192, q: 'The Killers Mr. Brightside' },
    { title: 'Heaven', artist: 'Bryan Adams', src: 'music/heaven.mp3', q: 'Bryan Adams Heaven' },
    { title: 'Champagne Supernova', artist: 'Oasis', src: 'music/champagne-supernova.mp3', id: 895127098, q: 'Oasis Champagne Supernova' },
    { title: 'Dreams (Remastered 2026)', artist: 'Fleetwood Mac', src: 'music/dreams.mp3', id: 6765559422, q: 'Fleetwood Mac Dreams' },
    { title: 'Every Breath You Take', artist: 'The Police', src: 'music/every-breath-you-take.mp3', id: 1440882897, q: 'The Police Every Breath You Take' },
    { title: 'Everywhere', artist: 'Fleetwood Mac', src: 'music/everywhere.mp3', id: 202272247, q: 'Fleetwood Mac Everywhere' },
  ];
  const $ = (id) => document.getElementById(id);
  const root = $('player');
  if (!root) return;
  const audio = new Audio();
  audio.preload = 'auto';
  let i = 0, playing = false;

  // Apple's lookup, loaded as a script so it also works when the site is opened from a file
  const jsonp = (url) => new Promise((res) => {
    const cb = 'itn' + Math.random().toString(36).slice(2);
    const s = document.createElement('script');
    const done = (v) => { delete window[cb]; s.remove(); res(v); };
    window[cb] = (d) => done((d && d.results && d.results[0]) || {});
    s.onerror = () => done({});
    s.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb;
    document.head.appendChild(s);
    setTimeout(() => window[cb] && done({}), 8000);
  });
  const lookup = (t) => jsonp(t.id
    ? 'https://itunes.apple.com/lookup?country=in&id=' + t.id
    : 'https://itunes.apple.com/search?country=in&media=music&entity=song&limit=1&term=' + encodeURIComponent(t.q));
  // if the exact track is not found in this store, fall back to a search by name
  const meta = (t) => t._meta || (t._meta = lookup(t).then((m) => (m && m.artworkUrl100) ? m
    : jsonp('https://itunes.apple.com/search?country=in&media=music&entity=song&limit=1&term=' + encodeURIComponent(t.q))));

  // find out early which songs have a file in the music folder
  TRACKS.forEach((t) => {
    t.preview = ''; t.local = null;
    meta(t).then((m) => {
      t.preview = m.previewUrl || '';
      if (m.artworkUrl100) t.art = m.artworkUrl100.replace('100x100bb', '400x400bb');
      if (TRACKS[i] === t) show();
    });
    const probe = new Audio(); probe.preload = 'metadata';
    probe.addEventListener('loadedmetadata', () => { t.local = true; });
    probe.addEventListener('error', () => { t.local = false; });
    probe.src = t.src;
  });

  const art = $('labelArt');
  const texts = root.querySelectorAll('.label-title, .label-artist');
  const setArt = (src) => {
    art.style.display = src ? '' : 'none';
    texts.forEach((n) => { n.style.display = src ? 'none' : ''; });
    if (src) art.setAttribute('href', src);
  };
  art.addEventListener('error', () => setArt(null));
  const caption = (extra) => { $('playerName').textContent = TRACKS[i].title + ' · ' + TRACKS[i].artist + (extra ? '  (' + extra + ')' : ''); };
  function show() {
    const t = TRACKS[i];
    $('labelTitle').textContent = t.title;
    $('labelArtist').textContent = t.artist.toUpperCase();
    caption();
    setArt(t.art || null);
  }
  const state = (on) => { playing = on; if (on) $('playerName').classList.remove('err'); root.dataset.state = on ? 'playing' : 'paused'; };

  // everything here runs straight from the click, so Safari lets the sound start
  function start() {
    const t = TRACKS[i];
    const url = t.local === true || !t.preview ? t.src : t.preview;
    audio.src = url;
    state(true);
    const p = audio.play();
    if (p && p.catch) p.catch(() => {
      if (url === t.src && t.preview) { audio.src = t.preview; audio.play().catch(() => fail()); }
      else fail();
    });
  }
  function fail() { state(false); caption('no audio yet'); $('playerName').classList.add('err'); }
  const toggle = () => {
    if (playing) { audio.pause(); state(false); }
    else if (audio.src && audio.currentTime > 0 && !audio.ended) { audio.play(); state(true); }
    else start();
  };
  const go = (d) => { i = (i + d + TRACKS.length) % TRACKS.length; audio.pause(); show(); start(); };

  $('toggle').addEventListener('click', toggle);
  $('prev').addEventListener('click', () => go(-1));
  $('next').addEventListener('click', () => go(1));
  root.querySelector('.player-svg').addEventListener('click', toggle);
  audio.addEventListener('ended', () => go(1));
  show();
})();
