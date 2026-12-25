// Simply Hair by Margarita: a curtain of hair that starts a little frizzy.
// Run your fingers (mouse, touch or your real hand on camera) through it and each strand you touch
// smooths out and starts to shine. Smooth it all and you get the finish.
// Physics: each strand is a chain of points (verlet). Gravity pulls, links keep the length, your fingers push.

const hero = document.querySelector('.hero');                        // the stage that hears your fingers
const canvas = document.getElementById('hair');                      // where the hair is drawn
const ctx = canvas.getContext('2d');                                 // its pen
const hint = document.getElementById('hair-hint');                   // the line that says what to do
const brushBtn = document.getElementById('brush');                   // "Brush it out"
const handBtn = document.getElementById('hand-on');                  // "Use my hand"
const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // people who asked for less motion

const SEGS = 16;                                                     // links per strand
const PALETTE = [[183, 128, 79], [217, 168, 108], [236, 211, 168], [160, 104, 62], [226, 170, 145]]; // caramel, honey, champagne, chestnut, her peach
let W = 0, H = 0, dpr = 1, strands = [], seg = 0;                    // size, the hair, link length
let done = false, demoUntil = 0, touched = false;                    // finished? demo pass running? has the person combed yet?

function build() {                                                   // grow the hair to fit the stage
  const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; // stage size
  dpr = Math.min(devicePixelRatio || 1, 2);                          // sharp but not heavy
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); // pixels
  const narrow = W < 700;                                            // phones: hair across the whole top
  const x0 = narrow ? W * .02 : W * .4, x1 = W * 1.02;               // where the roots run
  const count = Math.round((x1 - x0) / (narrow ? 3.2 : 4.2));        // strands, about one every 4 px
  const len = H * (narrow ? .98 : .94); seg = len / SEGS;            // long hair, nearly to the floor of the stage
  strands = [];
  for (let i = 0; i < count; i++) {                                  // one strand at a time
    const u = i / (count - 1), x = x0 + (x1 - x0) * u;               // its root along the top
    const y = -8 + Math.sin(u * Math.PI) * -14;                      // roots on a gentle curve, like a crown
    const pts = [];                                                  // its points, root first
    for (let k = 0; k <= SEGS; k++) { const px = x + (Math.random() - .5) * k * 1.2, py = y + k * seg; pts.push({ x: px, y: py, ox: px, oy: py }); } // hanging down, a little messy
    strands.push({ pts, frizz: .75 + Math.random() * .25, seed: Math.random() * 100, col: PALETTE[(Math.random() * PALETTE.length) | 0], mid: .2 + Math.random() * .3, w: 1.3 + Math.random() * 1.3 }); // each strand frizzy, its own color, thickness and where its color turns (so no stripe lines up)
  }
  done = false;                                                      // a fresh head of hair
}

// ---------- fingers ----------
const finger = { x: -999, y: -999, vx: 0, vy: 0, on: false };       // where the finger is and how it's moving
function moveFinger(x, y) {                                          // the finger moved to x,y (stage pixels)
  if (finger.on) { finger.vx = x - finger.x; finger.vy = y - finger.y; } // speed since last move
  finger.x = x; finger.y = y; finger.on = true;                      // remember
}
function stagePoint(e) { const r = hero.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; } // page to stage
hero.addEventListener('pointermove', e => { if (e.target.closest('.btn')) return; const [x, y] = stagePoint(e); moveFinger(x, y); touched = true; }); // mouse or finger moving
hero.addEventListener('pointerleave', () => { finger.on = false; finger.vx = finger.vy = 0; }); // left the stage
hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { finger.on = false; } }); // a lifted finger stops combing

// ---------- each frame ----------
function step(t) {                                                   // physics for one frame
  const breeze = still ? 0 : Math.sin(t / 1400) * .05;              // the faintest sway
  const R = Math.max(46, W * .05), R2 = R * R;                       // reach of a finger
  let frizzSum = 0;                                                  // to see how smooth it all is
  for (const s of strands) {
    const p = s.pts;
    for (let k = 1; k <= SEGS; k++) {                                // every point but the root
      const q = p[k], vx = (q.x - q.ox) * .965, vy = (q.y - q.oy) * .965; // momentum, a little damped
      q.ox = q.x; q.oy = q.y;                                        // remember where it was
      q.x += vx + breeze * k / SEGS; q.y += vy + .32;                // carry on, plus breeze and gravity
      if (finger.on) {                                               // a finger is in the hair
        const dx = q.x - finger.x, dy = q.y - finger.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) {                                               // this point is in reach
          const f = 1 - Math.sqrt(d2) / R;                           // stronger near the finger
          q.x += finger.vx * f * .55; q.y += finger.vy * f * .35;    // dragged along with the finger
          q.x += dx * f * .04;                                       // and parted to the sides a little
          const speed = Math.min(1, Math.hypot(finger.vx, finger.vy) / 25); // a quick stroke combs more
          s.frizz = Math.max(0, s.frizz - f * speed * .05);          // combing smooths the strand
        }
      }
    }
    for (let it = 0; it < 3; it++) {                                 // keep every link its length
      for (let k = 1; k <= SEGS; k++) {
        const a = p[k - 1], b = p[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, diff = (d - seg) / d;
        if (k === 1) { b.x -= dx * diff; b.y -= dy * diff; }        // the root never moves
        else { a.x += dx * diff * .5; a.y += dy * diff * .5; b.x -= dx * diff * .5; b.y -= dy * diff * .5; } // share the fix
      }
    }
    frizzSum += s.frizz;                                             // add up
  }
  finger.vx *= .6; finger.vy *= .6;                                  // a still finger stops pushing
  return frizzSum / strands.length;                                  // average frizz, 0 smooth to 1 frizzy
}

function draw() {                                                    // paint the hair
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);                            // CSS pixels
  ctx.clearRect(0, 0, W, H);                                         // the teal shows through
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';                     // soft ends
  for (const s of strands) {
    const p = s.pts, fz = s.frizz, [r, g, b] = s.col;                // this strand
    const g2 = ctx.createLinearGradient(0, p[0].y, 0, p[SEGS].y);    // dark at the root, color at the ends
    g2.addColorStop(0, 'rgb(48,30,20)'); g2.addColorStop(s.mid, `rgb(${r * .7 | 0},${g * .7 | 0},${b * .7 | 0})`); g2.addColorStop(1, `rgb(${r},${g},${b})`); // balayage
    ctx.strokeStyle = g2; ctx.lineWidth = s.w; ctx.globalAlpha = .9; // the strand
    ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
    let lx = p[0].x, ly = p[0].y;                                    // last point drawn
    for (let k = 1; k <= SEGS; k++) {                                // through each link
      const kink = fz * Math.sin(k * 1.9 + s.seed) * (3 + k * .5) + Math.sin(k * .45 + s.seed) * 2.2; // frizz zigzag that grows toward the ends, plus a soft natural wave that stays
      const x = p[k].x + kink, y = p[k].y;                           // where this point shows
      ctx.quadraticCurveTo(lx, ly, (lx + x) / 2, (ly + y) / 2);      // smooth curve
      lx = x; ly = y;
    }
    ctx.lineTo(lx, ly); ctx.stroke();                                // to the tip
    if (fz < .35) {                                                  // smooth strands catch the light
      ctx.strokeStyle = 'rgb(255,240,222)'; ctx.lineWidth = s.w * .45; // a thin shine
      const top = (.35 - fz) * 1.4, a = 2 + (s.seed | 0) % 3, z = a + 6; // how bright, and where on this strand the light sits
      for (let k = a; k < z; k++) {                                  // one short piece at a time
        ctx.globalAlpha = top * Math.sin(((k - a + .5) / (z - a)) * Math.PI); // fades in and out, no hard edges
        ctx.beginPath(); ctx.moveTo(p[k].x + Math.sin(k * .45 + s.seed) * 2.2, p[k].y); ctx.lineTo(p[k + 1].x + Math.sin((k + 1) * .45 + s.seed) * 2.2, p[k + 1].y); ctx.stroke(); // follow the wave
      }
    }
  }
  ctx.globalAlpha = 1;                                               // back to normal
}

// ---------- the payoff and the hint ----------
let lastMsg = '';                                                    // don't rewrite the same line
function say(text) { if (text !== lastMsg) { hint.textContent = text; lastMsg = text; } } // change the hint
function progress(avg) {                                             // tell them how it's going
  if (done || !touched) return;                                      // finished, or they haven't combed yet
  if (avg < .08) { done = true; say('Smooth and shiny. That’s the finish she sends you home with.'); return; } // the payoff
  if (avg < .45) say('Getting there. Keep going.');                  // halfway
  else if (avg < .7) say('Nice. Comb out the rest.');                // started
}

// ---------- "Brush it out" ----------
let auto = null;                                                     // the automatic comb, when running
function brush(passes = 6, from = 0) {                               // sweep a comb down the hair, left to right
  const x0 = (W < 700 ? W * .02 : W * .4), x1 = W;                   // the hair's span
  auto = { k: from, passes, x0, x1, t: 0 };                          // start a sweep
}
function runAuto(dt) {                                               // move the automatic comb one frame
  if (!auto) return;
  auto.t += dt * (still ? 6 : 1.6);                                  // progress down the current pass
  const lane = auto.x0 + (auto.x1 - auto.x0) * ((auto.k + .5) / auto.passes); // which column of hair this pass combs
  const y = H * (.08 + .9 * auto.t), x = lane + Math.sin(auto.t * 9) * (auto.x1 - auto.x0) / auto.passes * .45; // down, swaying side to side
  moveFinger(x, y);                                                  // the comb is a finger
  if (auto.t >= 1) { auto.k++; auto.t = 0; finger.on = false; if (auto.k >= auto.passes) { auto = null; strands.forEach(h => { h.frizz = 0; }); progress(0); } } // next pass, or done: the button always gets you all the way to smooth
}
brushBtn.addEventListener('click', () => { touched = true; if (done) { build(); say('Run your fingers through it.'); } brush(6); }); // brush it out; again starts over

// ---------- hand tracking ----------
let landmarker = null, camOn = false;                                // hand model and camera state
handBtn.addEventListener('click', async () => {                      // "Use my hand"
  if (camOn) { stopCam(); return; }                                  // pressing again turns it off
  handBtn.textContent = 'Starting camera…';                          // working on it
  try {
    const video = document.getElementById('cam');                    // hidden video
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } }); // front camera
    await video.play();                                              // start the feed
    if (!landmarker) {                                               // load the hand model once
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'); // MediaPipe
      const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'); // its engine
      landmarker = await vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 }); // one hand
    }
    camOn = true; handBtn.textContent = 'Turn camera off'; // on
    say('Comb the air in front of your camera.');                    // new instruction
    watch(video);                                                    // start watching
  } catch (err) { handBtn.textContent = 'Camera unavailable'; hint.textContent = 'No camera here. The mouse, a finger or the buttons all work.'; }      // no camera or no permission
});
function watch(video) {                                              // follow the hand
  if (!camOn) return;
  const res = landmarker.detectForVideo(video, performance.now());   // find it
  const h = res.landmarks && res.landmarks[0];                       // first hand
  if (h) { const tip = h[12]; moveFinger((1 - tip.x) * W, tip.y * H); touched = true; } // middle fingertip, mirrored so it moves like a mirror
  else finger.on = false;                                            // no hand, no comb
  requestAnimationFrame(() => watch(video));                         // next frame
}
function stopCam() {                                                 // camera off
  camOn = false; finger.on = false; const v = document.getElementById('cam');
  if (v.srcObject) v.srcObject.getTracks().forEach(t => t.stop());   // release the camera
  v.srcObject = null; handBtn.textContent = 'Use my hand'; // back to start
}

// ---------- loop ----------
let lastMove = performance.now();                                    // when the visitor last did anything
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'scroll']) addEventListener(ev, () => { lastMove = performance.now(); }, { passive: true }); // any sign of life
const resting = () => performance.now() - lastMove > 4500;  // background motion stops by itself within 5 seconds
let last = performance.now();                                        // frame timing
function frame(t) {                                                  // one frame
  const dt = Math.min(.05, (t - last) / 1000); last = t;             // seconds since last frame
  runAuto(dt);                                                       // the automatic comb, if running
  if (!resting() || auto || camOn) {                                 // hair hangs still when nobody's touching it
    const avg = step(t);                                             // physics
    if (t > demoUntil) progress(avg);                                // hint updates, after the demo
  }
  draw();                                                            // paint
  requestAnimationFrame(frame);                                      // next
}
build(); addEventListener('resize', () => { if (canvas.getBoundingClientRect().width !== W) build(); }); // fit, and refit only when the width changes
if (!still) { demoUntil = performance.now() + 2600; setTimeout(() => brush(6, 2), 900); setTimeout(() => { auto = null; finger.on = false; }, 900 + 1400); } // a short demo stroke so you can see what it does
requestAnimationFrame(frame);                                        // go

// ---------- before and after ----------
const compare = document.getElementById('compare');                  // the photo frame
const split = document.getElementById('split');                      // the slider
const before = document.getElementById('before'), after = document.getElementById('after'); // the two photos
split.addEventListener('input', () => compare.style.setProperty('--split', split.value + '%')); // move the line
const ALTS = { blonde: 'brighter, softer blonde', brunette: 'rich, glossy brunette', copper: 'longer hair with warm copper tones', shape: 'a healthy, even cut' }; // what each after shows
document.querySelectorAll('.goal').forEach(btn => btn.addEventListener('click', () => { // pick a goal
  document.querySelectorAll('.goal').forEach(b => b.setAttribute('aria-pressed', String(b === btn))); // mark the choice
  const g = btn.dataset.goal;                                        // which one
  before.src = `images/${g}-before.webp`; after.src = `images/${g}-after.webp`; // swap the photos
  after.alt = `After: ${ALTS[g]}, when Margarita finished`;          // describe the result
  split.value = 50; compare.style.setProperty('--split', '50%');     // line back to the middle
}));

// ---------- open now, and today's row ----------
(function openState() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); // salon time
  const d = now.getDay(), m = now.getHours() * 60 + now.getMinutes(); // weekday, minutes since midnight
  const HOURS = { 2: [600, 1080], 3: [720, 1200], 4: [600, 1080], 5: [600, 960], 6: [540, 960] }; // open and close, in minutes
  const badge = document.getElementById('open-badge'), h = HOURS[d]; // today's hours
  if (h && m >= h[0] && m < h[1]) { badge.classList.add('is-open'); badge.textContent = 'Open now'; } else badge.textContent = 'Closed now'; // open or not
  document.querySelectorAll('.week tr').forEach(r => { if (r.dataset.days === String(d)) r.classList.add('is-today'); }); // today
})();
