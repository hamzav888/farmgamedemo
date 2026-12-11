/* ---------- Small utility helpers ---------- */
const U = {
  rand(a, b) { return a + Math.random() * (b - a); },
  randInt(a, b) { return Math.floor(U.rand(a, b + 1)); },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  lerp(a, b, t) { return a + (b - a) * t; },
  dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); },
  easeInOut(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; },
  easeOut(t) { return 1 - (1 - t) * (1 - t); },
  shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  // Mix two hex/rgb colours
  mix(c1, c2, t) {
    const a = U.rgb(c1), b = U.rgb(c2);
    return `rgb(${Math.round(U.lerp(a[0], b[0], t))},${Math.round(U.lerp(a[1], b[1], t))},${Math.round(U.lerp(a[2], b[2], t))})`;
  },
  rgb(c) {
    if (Array.isArray(c)) return c;
    if (c[0] === '#') {
      const h = c.length === 4 ? c.slice(1).split('').map(x => x + x).join('') : c.slice(1);
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    const m = c.match(/\d+/g); return [+m[0], +m[1], +m[2]];
  },
  shade(c, amt) { // amt -1..1 darken/lighten
    const [r, g, b] = U.rgb(c);
    const f = v => Math.round(U.clamp(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt, 0, 255));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  },
  // A ⭐ flies from a point in the world, arcs up, and lands on the star
  // counter; onArrive fires when it gets there (or after a timeout, so a hidden
  // tab can never strand one).
  flyStar(stage, pill, x, y, delay, onArrive) {
    if (!stage || !pill || !Element.prototype.animate) { setTimeout(onArrive, delay); return; }
    const sr = stage.getBoundingClientRect(), pr = pill.getBoundingClientRect(), k = sr.width / VIEW.w || 1;
    x -= VIEW.x0; y -= VIEW.y0;   // world -> stage
    const tx = (pr.left - sr.left) / k + 24, ty = (pr.top - sr.top + pr.height / 2) / k;
    const el = document.createElement('div'); el.className = 'fly-star'; el.textContent = '⭐';
    el.style.left = x + 'px'; el.style.top = y + 'px'; stage.appendChild(el);
    const dx = tx - x, dy = ty - y;
    let done = false; const fin = () => { if (done) return; done = true; el.remove(); onArrive(); };
    const a = el.animate([
      { transform: 'translate(0,0) scale(.2) rotate(0deg)', opacity: 0 },
      { transform: `translate(${dx * 0.15}px, ${dy * 0.15 - 110}px) scale(1.5) rotate(140deg)`, opacity: 1, offset: 0.32 },
      { transform: `translate(${dx}px, ${dy}px) scale(.55) rotate(360deg)`, opacity: 1 }
    ], { duration: 950, delay, easing: 'cubic-bezier(.5,0,.35,1)', fill: 'both' });
    a.onfinish = fin; setTimeout(fin, delay + 1700);
  },
  numberWord(n) {
    return ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || String(n);
  }
};

/* ---------- The view: one game, every screen shape ----------
   The game is drawn in a 1280x800 "world". Screens are not all that shape: a phone is
   much wider, an iPad is taller. Rather than leaving bars, the stage grows to the shape
   of the screen and every scene paints a margin (the "bleed") around the world for the
   extra room: more meadow outside the farm fence, more barn either side of the stalls.
   What a child plays with never moves; there is simply more farm around it.
   VIEW says which part of the world is on screen right now. */
const VIEW = {
  W: 1280, H: 800,
  BX: 340, BY: 130,                     // the most bleed a scene paints: enough for 22:9 phones and 5:4 tablets
  x0: 0, y0: 0, w: 1280, h: 800,        // the visible part of the world
  flat: false,                          // true while only the 1280x800 world itself is wanted (picker previews)
  get x1() { return this.x0 + this.w; },
  get y1() { return this.y0 + this.h; },
};

/* Shared by the farm (js/main.js) and the stand-alone mini-game page (minigames/mg-core.js):
   sizes the stage and canvas to the window and keeps VIEW up to date. */
const StageFit = {
  _layout() {
    const iw = window.innerWidth, ih = window.innerHeight;
    if (!(iw > 0 && ih > 0)) return;
    const W = VIEW.W, H = VIEW.H;
    const s = Math.min(iw / W, ih / H);
    const vw = Math.min(Math.round(iw / s), W + 2 * VIEW.BX), vh = Math.min(Math.round(ih / s), H + 2 * VIEW.BY);
    VIEW.x0 = -(vw - W) / 2; VIEW.y0 = -(vh - H) / 2; VIEW.w = vw; VIEW.h = vh;
    this.scale = s;
    const st = this.stage.style;
    st.width = vw + 'px'; st.height = vh + 'px';
    st.transform = `translate(${-vw * s / 2}px, ${-vh * s / 2}px) scale(${s})`;

    // Sharpness to match the screen: one canvas pixel per screen pixel, no more (a phone
    // would only throw the extra away) and no fewer than looks good, within a budget
    // that keeps older devices smooth.
    const dpr = window.devicePixelRatio || 1;
    let res = Math.min(2, Math.max(0.75, s * dpr), Math.sqrt(4.6e6 / (vw * vh)));
    res = Math.round(res * 20) / 20;
    const cw = Math.round(vw * res), ch = Math.round(vh * res);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.canvas.style.width = vw + 'px'; this.canvas.style.height = vh + 'px';
    this.res = this.dpr = res;
    this.ctx.setTransform(cw / vw, 0, 0, ch / vh, -VIEW.x0 * cw / vw, -VIEW.y0 * ch / vh);

    // Notches, rounded corners and the home bar: the stylesheet keeps the controls clear of
    // them (css/style.css, #stage). It works from the browser's own safe-area values, which
    // can arrive after the page has loaded, so nothing is measured here; it only needs to
    // know the scale, and how much bar (if any) already stands between stage and screen edge.
    const barX = (iw - vw * s) / 2, barY = (ih - vh * s) / 2;
    st.setProperty('--s', String(s)); st.setProperty('--barx', barX + 'px'); st.setProperty('--bary', barY + 'px');
    st.setProperty('--ox', -VIEW.x0 + 'px'); st.setProperty('--oy', -VIEW.y0 + 'px');
    st.setProperty('--vw', vw + 'px'); st.setProperty('--vh', vh + 'px');

    const b = document.body.classList;
    b.toggle('compact', s < 0.62);                       // phones and small tablets: bigger buttons and text
    b.toggle('edge', barX < 1 && barY < 1);              // the stage reaches every edge: no frame around it
    b.toggle('wide', vw >= 1500);                        // phones held sideways: room to spread out
    b.toggle('tall', vh >= 900);                         // iPads
    if (this.onLayout) this.onLayout();
  },
  _insets() {
    let p = StageFit._probe;
    if (!p) {
      p = StageFit._probe = document.createElement('div');
      p.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
        'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      document.body.appendChild(p);
    }
    const c = getComputedStyle(p), n = v => parseFloat(v) || 0;
    return { t: n(c.paddingTop), r: n(c.paddingRight), b: n(c.paddingBottom), l: n(c.paddingLeft) };
  },
  // a pointer event -> world coordinates
  toLocal(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * VIEW.w + VIEW.x0, y: (e.clientY - r.top) / r.height * VIEW.h + VIEW.y0 };
  },
  // world coordinates -> where that is in the window (for tests and tools)
  toScreen(x, y) {
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + (x - VIEW.x0) / VIEW.w * r.width, y: r.top + (y - VIEW.y0) / VIEW.h * r.height };
  },
  _watchLayout() {
    const go = () => this._layout();
    window.addEventListener('resize', go);
    window.addEventListener('orientationchange', () => setTimeout(go, 250));   // iOS reports the new size a beat late
    if (window.visualViewport) window.visualViewport.addEventListener('resize', go);
    this._layout();
  },
};

/* ---------- Canvas drawing helpers ---------- */
const D = {
  OUTLINE: '#4a2f1a',
  LW: 3,
  // A canvas for a pre-drawn background, with room for the bleed (see VIEW). Draw into it in
  // world coordinates as if it were 1280x800; D.bg() puts it on screen in the right place.
  bgCanvas() {
    const c = document.createElement('canvas');
    if (VIEW.flat) { c.width = VIEW.W; c.height = VIEW.H; return c; }
    c.width = VIEW.W + 2 * VIEW.BX; c.height = VIEW.H + 2 * VIEW.BY; c.bleed = true;
    c.getContext('2d').translate(VIEW.BX, VIEW.BY);
    return c;
  },
  bg(ctx, c) { if (c.bleed) ctx.drawImage(c, -VIEW.BX, -VIEW.BY); else ctx.drawImage(c, 0, 0); },
  // the whole area a background has to cover, in world coordinates
  bgRect() { return VIEW.flat ? { x: 0, y: 0, w: VIEW.W, h: VIEW.H } : { x: -VIEW.BX, y: -VIEW.BY, w: VIEW.W + 2 * VIEW.BX, h: VIEW.H + 2 * VIEW.BY }; },
  rr(ctx, x, y, w, h, r) { // rounded rect path
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },
  ell(ctx, x, y, rx, ry, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
    ctx.closePath();
  },
  fillEll(ctx, x, y, rx, ry, fill, stroke, lw, rot = 0) {
    D.ell(ctx, x, y, rx, ry, rot);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || D.LW; ctx.stroke(); }
  },
  fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
    D.rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || D.LW; ctx.stroke(); }
  },
  circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || D.LW; ctx.stroke(); }
  },
  poly(ctx, pts, fill, stroke, lw, close = true) {
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    if (close) ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || D.LW; ctx.lineJoin = 'round'; ctx.stroke(); }
  },
  line(ctx, x1, y1, x2, y2, stroke, lw, cap = 'round') {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineCap = cap; ctx.stroke();
  },
  // A soft penumbra plus a tighter core reads far more grounded than one flat
  // ellipse, and every animal and prop draws its shadow through here.
  shadow(ctx, x, y, rx, ry, a = 0.18) {
    D.fillEll(ctx, x, y + ry * 0.16, rx * 1.22, ry * 1.2, `rgba(38,26,12,${a * 0.4})`);
    D.fillEll(ctx, x, y + ry * 0.06, rx * 1.02, ry * 1.0, `rgba(38,26,12,${a * 0.55})`);
    D.fillEll(ctx, x, y, rx * 0.8, ry * 0.8, `rgba(38,26,12,${a * 0.85})`);
  },
  // Cute eye: white with pupil + highlight, or closed arc when asleep
  eye(ctx, x, y, r, opts = {}) {
    const { closed = false, look = 0, happy = false, color = '#222', glow = null } = opts;
    if (closed) {
      ctx.beginPath(); ctx.arc(x, y - r * 0.2, r * 1.05, Math.PI * 0.15, Math.PI * 0.85);
      ctx.strokeStyle = D.OUTLINE; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
      return;
    }
    if (happy) {
      ctx.beginPath(); ctx.arc(x, y + r * 0.3, r * 1.05, Math.PI * 1.15, Math.PI * 1.85);
      ctx.strokeStyle = D.OUTLINE; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
      return;
    }
    D.circle(ctx, x, y, r, '#fff', D.OUTLINE, 1.6);
    if (glow) { D.circle(ctx, x, y, r * 0.75, glow); }
    D.circle(ctx, x + look * r * 0.3, y + r * 0.1, r * 0.55, color);
    D.circle(ctx, x + look * r * 0.3 - r * 0.2, y - r * 0.2, r * 0.2, '#fff');
  },
  cheek(ctx, x, y, r) { D.circle(ctx, x, y, r, 'rgba(255,120,140,0.35)'); },
  text(ctx, str, x, y, size, fill, opts = {}) {
    const { align = 'center', stroke = null, lw = 4, font = 'bold', baseline = 'middle', family = '"Fredoka","Comic Sans MS","Chalkboard SE","Segoe UI Rounded",sans-serif' } = opts;
    ctx.font = `${font} ${size}px ${family}`;
    ctx.textAlign = align; ctx.textBaseline = baseline;
    if (stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeText(str, x, y); }
    ctx.fillStyle = fill; ctx.fillText(str, x, y);
  },
  bubble(ctx, x, y, str, scale = 1, opts = {}) {
    // Speech bubble centred at x, with tail pointing down to (x, y)
    const size = opts.size || 22;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.font = `bold ${size}px "Fredoka","Comic Sans MS","Chalkboard SE","Segoe UI Rounded",sans-serif`;
    const w = ctx.measureText(str).width + 28, h = size + 22;
    const bx = -w / 2, by = -h - 18;
    ctx.beginPath();
    ctx.moveTo(bx + 14, by);
    ctx.lineTo(bx + w - 14, by); ctx.quadraticCurveTo(bx + w, by, bx + w, by + 14);
    ctx.lineTo(bx + w, by + h - 14); ctx.quadraticCurveTo(bx + w, by + h, bx + w - 14, by + h);
    ctx.lineTo(10, by + h); ctx.lineTo(0, by + h + 16); ctx.lineTo(-10, by + h);
    ctx.lineTo(bx + 14, by + h); ctx.quadraticCurveTo(bx, by + h, bx, by + h - 14);
    ctx.lineTo(bx, by + 14); ctx.quadraticCurveTo(bx, by, bx + 14, by);
    ctx.closePath();
    ctx.fillStyle = opts.fill || '#fff'; ctx.fill();
    ctx.strokeStyle = opts.stroke || D.OUTLINE; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = opts.color || '#c0392b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, 0, by + h / 2 + 1);
    ctx.restore();
  }
};

/* ---------- Buttons for small hands ----------
   A small child presses a button and holds it. A phone only sends "click" after a quick tap,
   so a long press did nothing at all (on Android, and on a slow device, even an ordinary press
   could be read as a long one). Any press that ends on the button it began on now counts,
   however long it lasted. The browser's own click for the same press, if it sends one, is
   dropped, so nothing happens twice. Keyboard presses are untouched. */
(function () {
  const pressed = new Map();          // pointerId -> the button the press began on
  let done = null;                    // the last press handled here, to drop the browser's click for it
  const button = el => el && el.closest ? el.closest('button') : null;
  document.addEventListener('pointerdown', e => {
    const b = button(e.target);
    if (b && !b.disabled) pressed.set(e.pointerId, b); else pressed.delete(e.pointerId);
  }, true);
  document.addEventListener('pointercancel', e => pressed.delete(e.pointerId), true);
  document.addEventListener('pointerup', e => {
    const b = pressed.get(e.pointerId); pressed.delete(e.pointerId);
    if (!b || b.disabled || button(document.elementFromPoint(e.clientX, e.clientY)) !== b) return;
    done = { b, t: performance.now() };
    b.click();
  }, true);
  document.addEventListener('click', e => {
    if (!e.isTrusted || !done || performance.now() - done.t > 1000) return;
    if (button(e.target) === done.b && e.detail !== 0) { e.stopImmediatePropagation(); e.preventDefault(); done = null; }
  }, true);
})();
