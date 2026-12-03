'use strict';
/* =====================================================================
   @K.hyooo_ · MINT RETRO OS  —  interactions
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mqDesktop = window.matchMedia('(min-width: 900px)');

/* ---------------------------------------------------------------- clock */
(function clock() {
  const el = $('#clock');
  const tick = () => {
    const d = new Date();
    el.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  tick();
  setInterval(tick, 15000);
})();

/* ------------------------------------------------------- desktop scaling */
const stage = $('#stage');
let scale = 1;
function fitStage() {
  if (!mqDesktop.matches) {
    stage.style.transform = '';
    stage.style.marginBottom = '';
    scale = 1;
    $$('.win').forEach((w) => { w.style.left = ''; w.style.top = ''; w.style.zIndex = ''; });
    return;
  }
  const avail = Math.min(window.innerWidth - 32, 1080);
  scale = Math.min(1, avail / 1080);
  stage.style.transform = scale < 1 ? `scale(${scale})` : '';
  stage.style.marginBottom = scale < 1 ? `${Math.round(800 * (scale - 1))}px` : '';
}
fitStage();
window.addEventListener('resize', fitStage);

/* ------------------------------------------------------- window handling */
let zTop = 10;
function focusWin(w) {
  w.classList.add('focus');
  w.style.zIndex = String(++zTop);
}

$$('.win').forEach((w) => {
  const tb = w.querySelector('.tb');
  if (!tb) return;

  w.addEventListener('pointerdown', () => focusWin(w));

  let drag = null;
  tb.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.xbtn') || !mqDesktop.matches) return;
    const r = w.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const left = (r.left - sr.left) / scale;
    const top = (r.top - sr.top) / scale;
    w.style.left = left + 'px';
    w.style.top = top + 'px';
    drag = { sx: e.clientX, sy: e.clientY, left, top, w: w.offsetWidth, h: w.offsetHeight };
    focusWin(w);
    w.classList.add('dragging');
    try { tb.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });

  tb.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.sx) / scale;
    const dy = (e.clientY - drag.sy) / scale;
    let left = drag.left + dx;
    let top = drag.top + dy;
    left = Math.max(140 - drag.w, Math.min(1080 - 140, left));
    top = Math.max(-10, Math.min(800 - 90, top));
    w.style.left = left + 'px';
    w.style.top = top + 'px';
  });

  const stop = (e) => {
    if (!drag) return;
    drag = null;
    w.classList.remove('dragging');
    try { tb.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  tb.addEventListener('pointerup', stop);
  tb.addEventListener('pointercancel', stop);
  tb.addEventListener('dragstart', (e) => e.preventDefault());
});

/* ------------------------------------------------ little sounds & sparkle */
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let ac = null;
let master = null;
let muted = false;

function ensureAudio() {
  if (!AudioCtx) return null;
  if (!ac) {
    ac = new AudioCtx();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function blip(freq = 880, dur = 0.09, type = 'square', vol = 0.14) {
  if (!ensureAudio()) return;
  const t = ac.currentTime;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.03);
}

const CONFETTI = ['#71B5B4', '#B3E7E5', '#AAD8D6', '#EDFFFF', '#F4B8CB', '#9ADB96'];
function burst(el) {
  if (reduceMotion) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('span');
    s.className = 'confetti';
    s.style.background = CONFETTI[i % CONFETTI.length];
    s.style.left = r.left + r.width / 2 + 'px';
    s.style.top = r.top + r.height / 2 + 'px';
    document.body.appendChild(s);
    const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.5;
    const dist = 38 + Math.random() * 74;
    const x = Math.cos(ang) * dist;
    const y = Math.sin(ang) * dist - 26;
    const anim = s.animate(
      [
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${x}px,${y + 66}px)`, opacity: 0 },
      ],
      { duration: 680 + Math.random() * 420, easing: 'cubic-bezier(.2,.7,.4,1)' }
    );
    anim.onfinish = () => s.remove();
  }
}

/* --------------------------------------------------------------- START */
const portrait = $('#portrait');
const cheer = $('#cheer');
const startBtn = $('#start-btn');
const CHEERS = ['FIGHTING!', 'HI!', 'DKSSD', '♥ ♥ ♥', 'MINT!'];
const PORTRAITS = [
  'assets/doran_big.png',
  'assets/char_lilac.png',
  'assets/char_kitty.png',
  'assets/char_mocha.png',
  'assets/char_panda.png',
];
const charBtns = $$('.char');
let active = 0;

function highlightChar(i) {
  charBtns.forEach((b, k) => {
    if (k !== i) return;
    b.classList.remove('active');
    void b.offsetWidth;
    b.classList.add('active');
    setTimeout(() => b.classList.remove('active'), 1100);
  });
}

startBtn.addEventListener('click', () => {
  active = (active + 1) % 5;
  portrait.src = PORTRAITS[active];
  portrait.classList.remove('pop');
  void portrait.offsetWidth;
  portrait.classList.add('pop');

  cheer.textContent = CHEERS[active];
  cheer.classList.remove('flash');
  void cheer.offsetWidth;
  cheer.classList.add('flash');

  highlightChar(active);
  burst(startBtn);
  blip(784, 0.08);
  setTimeout(() => blip(1175, 0.1), 85);
});

/* ------------------------------------------------------------- lineup */
const BUBS = ['HI!', 'FIGHTING!', '♥', '^^', 'DKSSD', '!'];
charBtns.forEach((btn) => {
  const bub = document.createElement('span');
  bub.className = 'bub';
  bub.setAttribute('aria-hidden', 'true');
  bub.textContent = 'HI!';
  btn.appendChild(bub);

  btn.addEventListener('click', () => {
    const i = Number(btn.dataset.i);
    btn.classList.remove('hop');
    void btn.offsetWidth;
    btn.classList.add('hop');
    setTimeout(() => btn.classList.remove('hop'), 600);

    bub.textContent = BUBS[Math.floor(Math.random() * BUBS.length)];
    bub.classList.remove('on');
    void bub.offsetWidth;
    bub.classList.add('on');
    clearTimeout(btn._bubT);
    btn._bubT = setTimeout(() => bub.classList.remove('on'), 1800);

    blip(660 + i * 90, 0.07, 'square', 0.1);
    setTimeout(() => blip(990 + i * 90, 0.06, 'square', 0.07), 70);
  });
});

/* ---------------------------------------------------------------- chat */
const CHAT_KEY = 'khyooo-chat-v1';
const SEED = [
  { me: false, t: 'DKSSD' },
  { me: true, t: 'HI!' },
  { me: true, t: 'FIGHTING' },
];
const msgsBox = $('#msgs');
let messages = loadChat();

function loadChat() {
  try {
    const raw = JSON.parse(localStorage.getItem(CHAT_KEY));
    if (Array.isArray(raw) && raw.length && raw.every((m) => m && typeof m.t === 'string')) return raw;
  } catch (_) {}
  return SEED.slice();
}
function saveChat() {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-60)));
  } catch (_) {}
}
function bubbleEl(m) {
  const el = document.createElement('div');
  el.className = 'msg ' + (m.me ? 'out' : 'in');
  el.textContent = m.t;
  return el;
}
function renderChat(animateLast) {
  msgsBox.innerHTML = '';
  messages.forEach((m, i) => {
    const el = bubbleEl(m);
    if (animateLast && i === messages.length - 1) el.classList.add('new');
    msgsBox.appendChild(el);
  });
  msgsBox.scrollTop = msgsBox.scrollHeight;
}

$('#chat-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#chat-input');
  const text = input.value.trim();
  if (!text) return;
  messages.push({ me: true, t: text });
  saveChat();
  renderChat(true);
  input.value = '';
  input.focus({ preventScroll: true });
  blip(1046, 0.06, 'square', 0.09);
});

renderChat(false);

/* --------------------------------------------------------------- music */
const N = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, C6: 1046.5,
};

const TRACKS = [
  {
    name: 'MINT DREAM',
    bpm: 84,
    mel: ['C5', 'E5', 'G5', 'E5', 'D5', 'E5', 'A4', null, 'C5', 'E5', 'A5', 'G5', 'E5', 'D5', 'C5', null],
    bass: ['C3', null, 'G3', null, 'A2', null, 'E3', null, 'F2', null, 'C3', null, 'G2', null, 'G3', null],
  },
  {
    name: 'DORAN STEP',
    bpm: 112,
    mel: ['G4', 'A4', 'C5', 'A4', 'G4', 'E4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', null],
    bass: ['C3', 'C3', 'G2', 'G2', 'A2', 'A2', 'E2', 'E2', 'F2', 'F2', 'C3', 'C3', 'G2', 'G2', 'G2', null],
  },
  {
    name: 'STARLIGHT',
    bpm: 68,
    mel: ['E5', null, 'G5', null, 'A5', null, 'G5', null, 'E5', null, 'D5', null, 'C5', null, null, null],
    bass: ['C3', null, null, null, 'A2', null, null, null, 'F2', null, null, null, 'G2', null, null, null],
  },
];

const pfill = $('#pfill');
const tname = $('#tname');
const tnum = $('#tnum');
const playBtn = $('#btn-play');
const noteBtn = $('#note-btn');
const volBtn = $('#btn-vol');
const tbName = $('#tb-name');
const eq = $('#eq');

let ti = 0;
let playing = false;
let pos = 0;          // seconds inside the loop
let loopStart = 0;
let nextTime = 0;
let stepIdx = 0;
let timer = null;
let rafId = null;

const stepDur = () => 60 / TRACKS[ti].bpm / 2;         // one eighth note
const loopLen = () => TRACKS[ti].mel.length * stepDur();

function schedule() {
  const t = TRACKS[ti];
  const sd = stepDur();
  const len = t.mel.length;
  while (nextTime < ac.currentTime + 0.15) {
    const m = t.mel[stepIdx % len];
    const b = t.bass[stepIdx % len];
    if (m) tone(N[m], nextTime, sd * 0.92, 'square', 0.12);
    if (b) tone(N[b], nextTime, sd * 1.7, 'triangle', 0.2);
    nextTime += sd;
    stepIdx++;
  }
  timer = setTimeout(schedule, 55);
}

function tone(freq, at, dur, type, vol) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.06, dur * 0.95));
  o.connect(g).connect(master);
  o.start(at);
  o.stop(at + dur + 0.04);
}

function frame() {
  if (!playing) return;
  const len = loopLen();
  const p = (ac.currentTime - loopStart) % len;
  pfill.style.width = ((p / len) * 100).toFixed(1) + '%';
  rafId = requestAnimationFrame(frame);
}

function uiMusic() {
  playBtn.setAttribute('aria-pressed', String(playing));
  playBtn.setAttribute('aria-label', playing ? '일시정지' : '재생');
  noteBtn.classList.toggle('on', playing);
  eq.classList.toggle('on', playing);
  if (!playing) pfill.style.width = ((pos / loopLen()) * 100).toFixed(1) + '%';
  tname.textContent = TRACKS[ti].name;
  tnum.textContent = String(ti + 1).padStart(2, '0') + '/0' + TRACKS.length;
  tbName.textContent = TRACKS[ti].name;
}

function playMusic() {
  if (playing) return;
  if (!ensureAudio()) return;
  playing = true;
  loopStart = ac.currentTime - pos;
  nextTime = ac.currentTime + 0.06;
  stepIdx = Math.floor(pos / stepDur());
  schedule();
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(frame);
  uiMusic();
}

function pauseMusic() {
  if (!playing) return;
  playing = false;
  pos = (ac.currentTime - loopStart) % loopLen();
  clearTimeout(timer);
  cancelAnimationFrame(rafId);
  uiMusic();
}

function toggleMusic() {
  if (playing) pauseMusic();
  else playMusic();
}

function setTrack(i, keepPlaying) {
  pauseMusic();
  ti = (i + TRACKS.length) % TRACKS.length;
  pos = 0;
  stepIdx = 0;
  pfill.style.width = '0%';
  uiMusic();
  if (keepPlaying) playMusic();
}

playBtn.addEventListener('click', toggleMusic);
noteBtn.addEventListener('click', toggleMusic);
$('#tb-now').addEventListener('click', toggleMusic);
$('#btn-next').addEventListener('click', () => setTrack(ti + 1, playing));
$('#btn-prev').addEventListener('click', () => setTrack(ti - 1, playing));
$('#btn-shuffle').addEventListener('click', () => {
  let n = ti;
  while (n === ti && TRACKS.length > 1) n = Math.floor(Math.random() * TRACKS.length);
  setTrack(n, playing);
  blip(880, 0.05, 'square', 0.08);
});
volBtn.addEventListener('click', () => {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  volBtn.classList.toggle('off', muted);
  volBtn.setAttribute('aria-pressed', String(!muted));
  blip(660, 0.05, 'square', 0.08);
});

uiMusic();

/* ------------------------------------------------------------- gallery */
const gallery = $('#win-gallery');
function openGallery() {
  gallery.hidden = false;
  focusWin(gallery);
  if (!mqDesktop.matches) {
    gallery.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  }
}
$('#open-folder').addEventListener('click', openGallery);
$('#close-gallery').addEventListener('click', () => { gallery.hidden = true; });

/* ---------------------------------------------------------- start menu */
const sm = $('#startmenu');
const smBtn = $('#tb-start');
function closeSM() {
  sm.hidden = true;
  smBtn.setAttribute('aria-expanded', 'false');
}
smBtn.addEventListener('click', () => {
  const open = sm.hidden;
  sm.hidden = !open;
  smBtn.setAttribute('aria-expanded', String(open));
  blip(523, 0.05, 'square', 0.07);
});
document.addEventListener('click', (e) => {
  if (!sm.hidden && !sm.contains(e.target) && !smBtn.contains(e.target)) closeSM();
});
$$('#startmenu [data-win]').forEach((b) => {
  b.addEventListener('click', () => {
    const w = document.getElementById(b.dataset.win);
    closeSM();
    if (w.id === 'win-gallery') { openGallery(); return; }
    w.hidden = false;
    focusWin(w);
    if (!mqDesktop.matches) w.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  });
});
$('#sm-reset').addEventListener('click', () => {
  if (!confirm('대화를 모두 지울까요? 되돌릴 수 없어.')) return;
  messages = SEED.slice();
  saveChat();
  renderChat(true);
  closeSM();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!sm.hidden) closeSM();
    else if (!gallery.hidden && mqDesktop.matches) gallery.hidden = true;
  }
});
