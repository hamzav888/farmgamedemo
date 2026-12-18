/* ---------- Game controller ---------- */
class Game {
  constructor() {
    this.W = 1280; this.H = 800;
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.stage = document.getElementById('stage');
    this.mode = 'day'; this.dark = 0; this.dayTimer = 0;
    this.DAY_LEN = 120; this.NIGHT_LEN = 75;
    this.autoCycle = true;
    this.speaking = false;
    this.started = false; this.sceneName = 'farm';
    this.lastTime = 0; this.t = 0;
    this._pendingClick = null; this._lastDown = { t: 0, x: 0, y: 0 };
    this.cardTimer = null; this.barnVisited = false; this.hintT = 0;
    this.miniGame = null;
    try { this.stars = parseInt(localStorage.getItem('sbf_stars') || '0', 10) || 0; } catch (e) { this.stars = 0; }
    this._layout();                      // sets VIEW, which the scenes read as they are built
    this.farm = new FarmScene(this);
    this.barn = new BarnScene(this);
    this.mini = new MiniScene(this);
    this.MINI_GAMES = [VeggiePatch, TractorRide, RunawayPiglets, HideSeek, StarAnimals, FarmBand, PigBath];
    this._bindUI();
    this._bindInput();
    this._applyUrlFlags();
    this._drawSplashAnimals();
    this._registerSW();
    this._watchLayout();
    requestAnimationFrame(ts => this._frame(ts));
  }
  // Optional URL flags for quick testing: ?start  ?night  ?barn  ?quiz  ?card
  _applyUrlFlags() {
    const q = new URLSearchParams(location.search);
    if (!q.has('start') && !q.has('night') && !q.has('barn') && !q.has('mini')) return;
    setTimeout(() => {
      this.start();
      if (q.has('night')) { this.setMode('night', false); this.dark = 1; this.farm.animals.forEach(a => a.hidden = true); }
      if (q.has('barn')) { this.sceneName = 'barn'; this.barn.enter(); this.$barnUI.classList.remove('hidden'); Sfx.setMuffled(true); this._updateBarnUI(); this._updateFarmUI(); }
      if (q.has('quiz')) setTimeout(() => this.barn.startQuiz(), 300);
      if (q.has('card')) setTimeout(() => this.introduce(this.farm.animals[0]), 300);
      if (q.has('mini')) { const G = this.MINI_GAMES.find(g => g.id === q.get('mini')); if (G) setTimeout(() => this.startMini(G), 200); }
    }, 50);
  }
  /* The row of animals on the start screen is drawn with drawSpecies() — the
     same code that draws them in the game — so the front page always shows the
     real thing, and so does the app icon (see tools/make-icons.html). */
  // Redrawn every frame while the start screen is up: the animals hop in a
  // little wave and blink, so the very first thing a child sees is alive.
  _drawSplashAnimals(t = 0) {
    const c = this.$splashCanvas || (this.$splashCanvas = document.getElementById('splash-animals'));
    if (!c) return;
    const W = 760, H = 150, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr; }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // a strip of grass for them to stand on
    D.fillRR(ctx, 0, H - 34, W, 34, 17, '#7fc24a');
    ctx.save(); D.rr(ctx, 0, H - 34, W, 34, 17); ctx.clip();
    for (let i = 0; i < 46; i++) {
      const x = 8 + i * 16.4, y = H - 26 + (i % 3) * 4;
      D.line(ctx, x, y, x + 3, y - 8, '#6ab04c', 3);
    }
    ctx.restore();

    const cast = [['cow', 0], ['horse', 0], ['pig', 0], ['sheep', 0], ['chicken', 1], ['duck', 0], ['cat', 0]];
    const gap = W / cast.length, baseY = H - 18;
    cast.forEach(([sp, v], i) => {
      const cfg = SPECIES[sp];
      // even up the row without losing every hint of who is bigger
      const shown = 78 * Math.pow(cfg.h / 70, 0.4);
      const k = shown / cfg.h;
      // a hop travels along the row every few seconds, squashing on landing
      const ph = ((t * 0.85 - i * 0.16) % 3 + 3) % 3;
      const hop = ph < 0.42 ? Math.sin(ph / 0.42 * Math.PI) * 16 : 0;
      const land = ph >= 0.42 && ph < 0.62 ? Math.sin((ph - 0.42) / 0.2 * Math.PI) * 0.12 : 0;
      const pose = { t: t + i * 0.37, dir: 1, moving: false, run: false, phase: 0, sleeping: false, graze: false, peck: false, happy: hop > 0,
        talk: hop > 6 ? 0.6 : 0, blink: ((t * 0.6 + i * 0.29) % 3.5) < 0.12, inWater: false, action: null };
      ctx.save();
      ctx.translate(gap * (i + 0.5), baseY);
      D.shadow(ctx, 0, 0, 30 * (1 - hop / 40), 6, 0.12);
      ctx.translate(0, -hop);
      ctx.scale(k * (1 + land), k * (1 - land));
      drawSpecies(ctx, sp, cfg.variants[v], pose);
      ctx.restore();
    });
  }

  _registerSW() {
    // lets the game be installed and played with no connection at all.
    // The Game is built during window 'load', so registering must not wait for
    // that event again — it has already fired. Just defer past the first paint.
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => { }), 800);
  }

  // the window changed shape (StageFit._layout in js/util.js has already resized the stage)
  onLayout() {
    for (const sc of [this.farm, this.barn]) if (sc && sc.onView) sc.onView();
    this._fitSplash();
  }
  // the start screen is a fixed-size card: shrink it to fit a short stage rather than let it spill
  _fitSplash() {
    for (const sel of ['.splash-box', '.hub-box']) {
      const box = document.querySelector(sel); if (!box) continue;
      box.style.zoom = '';
      const h = box.offsetHeight, room = VIEW.h - 24 - StageFit._insets().b / this.scale;
      if (h > room && h > 0) box.style.zoom = String(Math.max(0.6, room / h));
    }
  }
  get scene() { return this.sceneName === 'farm' ? this.farm : this.sceneName === 'barn' ? this.barn : this.mini; }

  /* ----- UI ----- */
  _bindUI() {
    const $ = id => document.getElementById(id);
    $('btn-start').addEventListener('click', () => this.start());
    $('btn-privacy').addEventListener('click', () => this.openPrivacy());
    $('btn-privacy-close').addEventListener('click', () => this.closePrivacy());
    $('privacy').addEventListener('click', e => { if (e.target.id === 'privacy') this.closePrivacy(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') this.closePrivacy(); });
    $('btn-help').addEventListener('click', () => { $('splash').classList.remove('hidden'); $('btn-start').textContent = '▶ Back to the farm!'; this._fitSplash(); });
    $('btn-daynight').addEventListener('click', () => { Sfx.play('pop'); this.setMode(this.mode === 'day' ? 'night' : 'day', true); });
    $('btn-sound').addEventListener('click', e => { const on = !Sfx.enabled; Sfx.setEnabled(on); Voice.enabled = on; if (!on) Voice.cancel(); e.currentTarget.textContent = on ? '🔊' : '🔇'; e.currentTarget.classList.toggle('off', !on); });
    $('btn-music').addEventListener('click', e => { const on = !Sfx.musicOn; Sfx.setMusic(on); e.currentTarget.classList.toggle('off', !on); Sfx.play('pop'); });
    $('btn-outside').addEventListener('click', () => this.exitBarn());
    $('btn-quiz').addEventListener('click', () => { Sfx.play('pop'); if (this.barn.quiz && this.barn.quiz.state === 'ask') { this.barn.stopQuiz(); this.barn.resetCounts(); } else this.barn.startQuiz(); });
    $('btn-recount').addEventListener('click', () => { Sfx.play('pop'); this.barn.stopQuiz(); this.barn.resetCounts(); this.narrate('Okay! Tap the animals to count them again.'); });
    $('btn-listen').addEventListener('click', () => { Sfx.play('pop'); if (this.miniGame === 'listen') this.farm.stopListen(); else this.farm.startListen(); });
    $('btn-eggs').addEventListener('click', () => { Sfx.play('pop'); if (this.miniGame === 'eggs') this.farm.stopEggHunt(); else this.farm.startEggHunt(); });
    $('btn-games').addEventListener('click', () => { Sfx.play('pop'); this.openPicker(); });
    $('btn-hub-close').addEventListener('click', () => { Sfx.play('pop'); this.closePicker(); });
    $('btn-mini-farm').addEventListener('click', () => { Sfx.play('pop'); this.exitMini(); });
    $('btn-mini-games').addEventListener('click', () => { Sfx.play('pop'); this.openPicker(); });
    $('btn-mini-again').addEventListener('click', () => { if (this.mini.GameClass) { Sfx.play('pop'); this.startMini(this.mini.GameClass); } });
    this.$miniUI = $('mini-ui'); this.$hub = $('hub');
    this.$card = $('card'); this.$quiz = $('quiz'); this.$tapHint = $('tap-hint'); this.$barnUI = $('barn-ui'); this.$hint = $('barn-hint');
    this.$farmUI = $('farm-ui');
    $('star-pill').textContent = '⭐ ' + this.stars;
  }
  // x, y: where on the stage the star was earned — it flies from there to the counter
  addStars(n, x = 640, y = 380) {
    if (this._shownStars == null) this._shownStars = this.stars;
    this.stars += n;
    try { localStorage.setItem('sbf_stars', String(this.stars)); } catch (e) { }
    const p = document.getElementById('star-pill');
    Sfx.play('ding', 0.35);
    for (let i = 0; i < n; i++) U.flyStar(this.stage, p, x, y, i * 170, () => {
      this._shownStars = Math.min(this.stars, this._shownStars + 1);
      p.textContent = '⭐ ' + this._shownStars;
      p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump');
      Sfx.play('sparkle', 0.55);
    });
  }
  start() {
    document.getElementById('splash').classList.add('hidden');
    if (this.started) return;
    this.started = true;
    // go fullscreen on touch devices for a proper game feel (silently ignored where unsupported, e.g. iPhone)
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) {
      const el = document.documentElement;
      if (el.requestFullscreen) { try { const p = el.requestFullscreen(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
    }
    Sfx.init(); Voice.init();
    Sfx.startAmbient('day'); Sfx.startMusic('day');
    this.hintT = 14; this.$tapHint.classList.remove('hidden');
    this._updateFarmUI();
    setTimeout(() => this.narrate('Welcome to Sunny Barn Farm! Tap the animals to say hello!'), 400);
  }
  _bindInput() {
    const toLocal = e => this.toLocal(e);
    this.canvas.addEventListener('pointerdown', e => {
      if (!this.started) return;
      e.preventDefault();
      const p = toLocal(e), now = performance.now();
      if (this.sceneName === 'mini') { try { this.canvas.setPointerCapture(e.pointerId); } catch (x) { } this.mini.onDown(p.x, p.y, e.pointerId); return; }
      const isDouble = now - this._lastDown.t < 320 && U.dist(p.x, p.y, this._lastDown.x, this._lastDown.y) < 40;
      this._lastDown = { t: now, x: p.x, y: p.y };
      if (isDouble) {
        if (this._pendingClick) { clearTimeout(this._pendingClick.timer); this._pendingClick = null; }
        this._lastDown.t = 0;
        this.scene.onDouble(p.x, p.y);
      } else {
        const timer = setTimeout(() => { this._pendingClick = null; this.scene.onSingle(p.x, p.y); }, 240);
        this._pendingClick = { timer };
      }
    });
    this.canvas.addEventListener('pointermove', e => {
      if (!this.started) return;
      const p = toLocal(e);
      if (this.sceneName === 'mini') { this.canvas.style.cursor = this.mini.onMove(p.x, p.y, e.pointerId) ? 'pointer' : 'default'; return; }
      this.canvas.style.cursor = this.scene.hover(p.x, p.y) ? 'pointer' : 'default';
    });
    const up = e => { if (this.sceneName !== 'mini' || !this.started) return; const p = toLocal(e); this.mini.onUp(p.x, p.y); };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
    // fallback: on first interaction anywhere, resume audio
    document.addEventListener('pointerdown', () => { if (Sfx.ctx && Sfx.ctx.state === 'suspended') Sfx.ctx.resume(); }, { passive: true });
    // mobile: no long-press menus or pinch zoom on the game
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('gesturestart', e => e.preventDefault());
  }

  /* ----- day / night ----- */
  setMode(mode, manual) {
    if (mode === this.mode) return;
    this.mode = mode; this.dayTimer = 0;
    this.farm.onModeChange(mode);
    const b = document.getElementById('btn-daynight');
    b.textContent = mode === 'day' ? '🌞' : '🌙'; b.classList.toggle('night', mode === 'night');
    Sfx.startAmbient(mode); Sfx.startMusic(mode);
    if (manual) {
      if (mode === 'night') this.narrate(this.sceneName === 'farm' ? 'It is getting dark! Time for the animals to go to bed. Tap the barn to see them sleep!' : 'It is night time now. Shhh, everyone is sleeping.');
      else this.narrate('Good morning! The sun is up and the animals are coming outside!');
    } else {
      if (mode === 'night') this.narrate(this.sceneName === 'farm' ? 'The sun is setting. Time for bed, animals!' : 'It is night time now. Shhh, everyone is sleeping.');
      else this.narrate('Good morning! Cock-a-doodle-doo!');
    }
    if (mode === 'day') { this.barn.stopQuiz(); this.barn.resetCounts(); }
    // each nightfall, remind little players where the fun is
    if (mode === 'night' && this.sceneName === 'farm' && this.started) { this.hintT = 12; this.$tapHint.classList.remove('hidden'); }
    this._updateBarnUI();
  }
  /* ----- mini-games ----- */
  setMiniGame(name) {
    this.miniGame = name;
    // a game must never be cut short by the clock rolling round to night
    this.autoCycle = !name;
    const L = document.getElementById('btn-listen'), E = document.getElementById('btn-eggs');
    L.textContent = name === 'listen' ? '✖ Stop' : '🎧 Listen!';
    E.textContent = name === 'eggs' ? '✖ Stop' : '🥚 Egg Hunt!';
    L.classList.toggle('active', name === 'listen');
    E.classList.toggle('active', name === 'eggs');
  }
  // Starting an outdoor game at night: bring everyone back out rather than
  // telling a three-year-old "not now".
  wakeUpForGame(cb) {
    this.farm.emergeRush = true;
    if (this.sceneName === 'barn') this.exitBarn();
    this.setMode('day', false);
    setTimeout(() => { this.farm.emergeRush = false; cb(); }, 2000);
  }
  /* ----- mini-games: the same classes as minigames/, hosted by js/mini.js ----- */
  openPicker() {
    if (!this.started) this.start();
    if (!this._hubBuilt) {   // the cards carry live previews drawn by each game's own render()
      this._hubBuilt = true;
      MiniHub.buildCards(document.getElementById('hub-grid'), this.MINI_GAMES, this.mini, G => { Sfx.play('pop'); this.startMini(G); });
    }
    document.getElementById('star-pill-hub').textContent = '⭐ ' + this.stars;
    this.$hub.classList.remove('hidden');
    this._fitSplash();
  }
  closePicker() { this.$hub.classList.add('hidden'); }
  startMini(G) {
    this.closePicker();
    this.farm.stopMiniGames(); this.barn.stopQuiz(); this.hideCard(); Voice.cancel();
    this.fade(() => {
      if (this.sceneName === 'barn') { this.$barnUI.classList.add('hidden'); Sfx.setMuffled(false); }
      this.sceneName = 'mini'; this.autoCycle = false;          // the clock waits while a game is on
      this._updateFarmUI(); this.$miniUI.classList.remove('hidden'); this.$tapHint.classList.add('hidden');
      document.getElementById('title-pill').textContent = G.emoji + ' ' + G.title;
      this.mini.start(G);
    });
  }
  exitMini() {
    if (this.sceneName !== 'mini') return;
    this.closePicker();
    this.fade(() => {
      this.mini.stop(); Voice.cancel(); this.hideCard();
      this.sceneName = 'farm'; this.autoCycle = true;
      this.$miniUI.classList.add('hidden'); this._updateFarmUI();
      document.getElementById('title-pill').textContent = '🐄 Sunny Barn Farm 🐔';
      this.narrate('Welcome back to the farm!');
    });
  }
  /* One step back towards the farm: what the Android back button does (android/README.md).
     Returns false when there is nowhere left to go back to; the app then steps aside. */
  back() {
    if (this.closePrivacy()) return true;
    if (!this.started) return false;
    if (!document.getElementById('splash').classList.contains('hidden')) { this.start(); return true; }   // the "how to play" page
    if (!this.$hub.classList.contains('hidden')) { Sfx.play('pop'); this.closePicker(); return true; }
    if (this.sceneName === 'mini') { Sfx.play('pop'); this.exitMini(); return true; }
    if (this.sceneName === 'barn') { this.exitBarn(); return true; }
    if (this.miniGame) { Sfx.play('pop'); this.farm.stopMiniGames(); return true; }
    return false;
  }
  // The privacy policy (js/privacy.js), over the start screen. Grown-ups scroll it; ✕, a tap
  // outside it, Escape or Android's back button closes it.
  openPrivacy() {
    const box = document.getElementById('privacy'), body = document.getElementById('privacy-body');
    if (!body.firstChild) body.innerHTML = `<p class="pp-date">Last updated: ${PRIVACY_POLICY.updated}</p>` + PRIVACY_POLICY.html;
    box.classList.remove('hidden');
    body.scrollTop = 0;
    document.getElementById('btn-privacy-close').focus({ preventScroll: true });
  }
  closePrivacy() {
    const box = document.getElementById('privacy');
    if (box.classList.contains('hidden')) return false;
    box.classList.add('hidden');
    document.getElementById('btn-privacy').focus({ preventScroll: true });
    return true;
  }
  // the learning card, from raw parts (the farm's showCard takes an Animal)
  showCardRaw(emoji, name, subHtml, ms = 3200) {
    document.getElementById('card-emoji').textContent = emoji;
    document.getElementById('card-name').textContent = name.toUpperCase();
    document.getElementById('card-sub').innerHTML = subHtml || '';
    this.$card.classList.remove('hidden');
    this.$card.style.animation = 'none'; void this.$card.offsetWidth; this.$card.style.animation = '';
    clearTimeout(this.cardTimer); this.cardTimer = setTimeout(() => this.hideCard(), ms);
  }
  _updateFarmUI() {
    this.$farmUI.classList.toggle('hidden', !(this.started && this.sceneName === 'farm'));
  }
  _updateBarnUI() {
    if (this.sceneName !== 'barn') return;
    const night = this.mode === 'night';
    document.getElementById('barn-actions').style.display = night ? 'flex' : 'none';
    this.$hint.textContent = night ? '🌙 Tap the sleeping animals to count them! Tap twice to hear them.' : '🌞 Everyone is outside! Tap the 🌙 button to make it night.';
  }

  /* ----- scene transitions ----- */
  // x, y: where on the stage the iris closes — on the thing the child tapped
  fade(cb, x = 640, y = 400) {
    const f = document.getElementById('fader');
    f.style.setProperty('--ix', x - VIEW.x0 + 'px'); f.style.setProperty('--iy', y - VIEW.y0 + 'px');   // world -> stage
    f.classList.add('on');
    setTimeout(() => { cb(); setTimeout(() => f.classList.remove('on'), 60); }, 380);
  }
  enterBarn() {
    if (this.sceneName === 'barn') return;
    Sfx.play('door'); this.barnVisited = true; this.$tapHint.classList.add('hidden');
    this.fade(() => {
      this.sceneName = 'barn'; this.barn.enter();
      this.farm.stopMiniGames();
      this.$barnUI.classList.remove('hidden'); this._updateFarmUI();
      Sfx.setMuffled(true);
      this._updateBarnUI();
      this.hideCard();
      if (this.mode === 'night') this.narrate('Shhh... all the animals are sleeping in the barn. Tap them to count them!');
      else this.narrate('The barn is empty right now — everyone is playing outside! Tap the moon button to make it night time.');
    }, 640, 300);
  }
  exitBarn() {
    if (this.sceneName === 'farm') return;
    Sfx.play('doorClose');
    this.fade(() => {
      this.sceneName = 'farm'; this.$barnUI.classList.add('hidden'); this._updateFarmUI();
      Sfx.setMuffled(false); this.barn.stopQuiz(); this.hideCard();
    }, 110, 110);
  }

  /* ----- learning helpers ----- */
  introduce(a) {
    // single tap: name + sound
    const cfg = a.cfg;
    a.poke(); const d = Sfx.play(cfg.sound, 1, a.x); a.talk(Math.min(2.6, d || 1)); a.say(cfg.says, Math.max(2, d + 0.5));
    this.showCard(a);
    const article = /^[aeiou]/i.test(cfg.name) ? 'an' : 'a';
    const sayText = cfg.says.replace(/!/g, '');
    setTimeout(() => this.narrate(`${cfg.name}! This is ${article} ${cfg.name.toLowerCase()}. The ${cfg.name.toLowerCase()} says ${sayText}!`), 350);
  }
  trick(a) {
    const cfg = a.cfg;
    Voice.cancel();
    a.doTrick(); a.poke(1.3);
    a.say(cfg.trickText, 1.8);
    const delay = ['munch', 'splash'].includes(cfg.trickSound) ? 500 : 0;
    setTimeout(() => Sfx.play(cfg.trickSound, 1, a.x), delay);
    if (cfg.trick === 'flap') setTimeout(() => Sfx.play('egg', 1, a.x), 900);
    if (cfg.trick === 'rear') Sfx.play('horse', 0.8, a.x);
    if (cfg.trick === 'jump') Sfx.play('cow', 0.7, a.x);
    if (cfg.trick === 'roll') Sfx.play('pig', 0.8, a.x);
    this.showCard(a, true);
  }
  showCard(a, trick = false) {
    const cfg = a.cfg;
    document.getElementById('card-emoji').textContent = cfg.emoji;
    document.getElementById('card-name').textContent = cfg.name.toUpperCase();
    document.getElementById('card-sub').innerHTML = trick ? `${cfg.trickText}` : `The ${cfg.name.toLowerCase()} says <b>${cfg.says}</b>`;
    this.$card.classList.remove('hidden');
    // restart pop animation
    this.$card.style.animation = 'none'; void this.$card.offsetWidth; this.$card.style.animation = '';
    clearTimeout(this.cardTimer); this.cardTimer = setTimeout(() => this.hideCard(), 3800);
  }
  hideCard() { this.$card.classList.add('hidden'); }
  narrate(text, opts = {}) {
    this.speaking = true;
    const id = this._narrId = (this._narrId || 0) + 1;
    Sfx.duck(true); // music & ambience dip so the voice is easy to hear
    Voice.say(text, { ...opts, onend: () => {
      if (id === this._narrId) { this.speaking = false; Sfx.duck(false); }
      if (opts.onend) opts.onend();
    } });
  }
  showQuiz(question, maxN, cb) {
    document.getElementById('quiz-q').textContent = question;
    const box = document.getElementById('quiz-choices'); box.innerHTML = '';
    const colors = ['#ff6b6b', '#ff9f43', '#ffd23f', '#48c774', '#54a0ff', '#a29bfe', '#fd79a8', '#00cec9'];
    for (let n = 1; n <= maxN; n++) {
      const b = document.createElement('button'); b.className = 'num-btn'; b.textContent = n; b.style.background = colors[(n - 1) % colors.length];
      b.style.animationDelay = (n - 1) * 0.05 + 's';
      b.addEventListener('click', () => cb(n)); box.appendChild(b);
    }
    this.$quiz.classList.remove('hidden'); this.$hint.classList.add('hidden');
    document.getElementById('btn-quiz').textContent = '✖ Stop Quiz';
    // one button is enough while a question is up (Stop Quiz also clears the counting), and it leaves the panel room
    document.getElementById('btn-recount').classList.add('hidden');
  }
  markQuizAnswer(n, right) { const btns = document.querySelectorAll('.num-btn'); const b = btns[n - 1]; if (b) b.classList.add(right ? 'right' : 'wrong'); if (right) btns.forEach((x, i) => { if (i !== n - 1) x.classList.add('wrong'); }); }
  resetQuizButtons() { document.querySelectorAll('.num-btn').forEach(b => b.classList.remove('right', 'wrong')); }
  hideQuiz() { this.$quiz.classList.add('hidden'); this.$hint.classList.remove('hidden'); document.getElementById('btn-quiz').textContent = '🧮 Quiz Me!'; document.getElementById('btn-recount').classList.remove('hidden'); }

  /* ----- main loop ----- */
  _frame(ts) {
    requestAnimationFrame(t => this._frame(t));
    if (!this.lastTime) this.lastTime = ts;
    let dt = (ts - this.lastTime) / 1000; this.lastTime = ts;
    if (dt > 0.1) dt = 0.1;
    this.t += dt;
    const sp = this.$splash || (this.$splash = document.getElementById('splash'));
    if (sp && !sp.classList.contains('hidden')) this._drawSplashAnimals(this.t);
    if (this.started) {
      // auto day/night cycle
      if (this.autoCycle) {
        this.dayTimer += dt;
        if (this.mode === 'day' && this.dayTimer > this.DAY_LEN) this.setMode('night', false);
        else if (this.mode === 'night' && this.dayTimer > this.NIGHT_LEN) this.setMode('day', false);
      }
      const target = this.mode === 'night' ? 1 : 0;
      this.dark += (target - this.dark) * Math.min(1, dt * 0.55);
      if (Math.abs(this.dark - target) < 0.004) this.dark = target;
      // hint
      if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0 || this.sceneName === 'barn') this.$tapHint.classList.add('hidden'); }
      Sfx.updateAmbient(dt, this.mode, { inside: this.sceneName === 'barn' });
    }
    // update both scenes lightly (farm keeps living while inside)
    this.farm.update(dt);
    if (this.sceneName === 'barn') this.barn.update(dt);
    if (this.sceneName === 'mini') this.mini.update(dt);
    // render
    const ctx = this.ctx;
    ctx.save();
    this.scene.render(ctx);
    ctx.restore();
  }
}
Object.assign(Game.prototype, StageFit);

window.addEventListener('load', () => {
  // Some canvas text (the barn's name plates) is baked into pre-rendered backgrounds,
  // so give the game font a moment to arrive first — but never hold the game up for it.
  // (not `if (!window.game)`: the canvas has id="game", so window.game is already that element)
  let booted = false; const go = () => { if (booted) return; booted = true; window.game = new Game(); };
  if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('700 24px Fredoka'), new Promise(r => setTimeout(r, 1500))]).then(go, go);
  else go();
});
