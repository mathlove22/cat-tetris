(function () {
  'use strict';

  var C = window.CatCats;
  var BREEDS = C.BREEDS, PIECE_BREEDS = C.PIECE_BREEDS, EXPRESSIONS = C.EXPRESSIONS,
    catSVG = C.catSVG, pieceHTML = C.pieceHTML;
  var Core = window.CatTetrisCore;

  var CELL = 40, COLS = 10, ROWS = 20, W = COLS * CELL, H = ROWS * CELL;
  var DAS = 150, ARR = 45, SOFT_REPEAT = 45;
  var STAGGER = 60, SURPRISE_MS = 400, POP_MS = 480;
  var EXPR_KEYS = EXPRESSIONS.map(function (e) { return e.key; });

  var $ = function (id) { return document.getElementById(id); };

  // ------------------------------------------------------------------ storage
  function loadLS(key, def) {
    try { var v = localStorage.getItem(key); return v === null ? def : v; } catch (e) { return def; }
  }
  function saveLS(key, val) {
    try { localStorage.setItem(key, String(val)); } catch (e) { /* ignore */ }
  }

  // ------------------------------------------------------------------ easing
  function easeOutCubic(t) { t = Math.min(1, Math.max(0, t)); return 1 - Math.pow(1 - t, 3); }
  function easeInCubic(t) { t = Math.min(1, Math.max(0, t)); return t * t * t; }
  function easeOutBack(t) {
    t = Math.min(1, Math.max(0, t));
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  // ------------------------------------------------------------------ audio
  var sfx = (function () {
    var actx = null;
    var enabled = loadLS('cat-tetris-sound', 'on') !== 'off';

    // Human-made "nyang~" clips: people imitating a cat with their mouth (CC0 1.0).
    // meow-1: AntumDeluge / OpenGameArt "Kitten Mew"; meow-2..5: Joseph Sardin / BigSoundBank "Cat Meow Made with Mouth".
    // They are embedded as data URIs in meow-clips.js so decoding works from file:// too.
    var clips = [];
    var clipsLoading = false;
    var meowPlays = 0;
    var lastMeowMode = 'none';

    function dataURIToBuffer(uri) {
      var bin = atob(uri.slice(uri.indexOf(',') + 1));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes.buffer;
    }

    function loadClips(c) {
      if (clipsLoading || clips.length) return;
      var list = window.CatMeowClips;
      if (!list || !list.length) return;
      clipsLoading = true;
      list.forEach(function (item) {
        try {
          var buf = dataURIToBuffer(item.data);
          var done = function (decoded) {
            if (decoded) clips.push({ id: item.id, buffer: decoded });
          };
          var p = c.decodeAudioData(buf, done, function () { /* fall back to synth */ });
          if (p && p.catch) p.catch(function () { /* ignore */ });
        } catch (e) { /* ignore */ }
      });
    }

    function ctx() {
      if (!enabled) return null;
      try {
        if (!actx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          actx = new AC();
          loadClips(actx);
        }
        if (actx.state === 'suspended') actx.resume();
        return actx;
      } catch (e) { return null; }
    }

    // Plays one recorded meow per cleared row, staggered by the row stagger and pitched up a little each time.
    function meowClip(rows) {
      var c = ctx();
      if (!c) { lastMeowMode = 'off'; return false; }
      if (!clips.length) { lastMeowMode = 'synth'; return false; }
      var count = Math.min(Math.max(1, rows), 4);
      for (var i = 0; i < count; i++) {
        var clip = clips[(Math.floor(Math.random() * clips.length) + i) % clips.length];
        // meow-1 is already a ~1.1kHz squeaky kitten mew, so it climbs more gently than the +6 st clips
        var rate = (clip.id === 'meow-1' ? 0.98 + i * 0.05 : 1 + i * 0.075) + (Math.random() * 0.04 - 0.02);
        try {
          var src = c.createBufferSource();
          src.buffer = clip.buffer;
          src.playbackRate.value = rate;
          var g = c.createGain();
          g.gain.value = i === 0 ? 0.62 : 0.46;
          src.connect(g); g.connect(c.destination);
          src.start(c.currentTime + i * 0.06);
        } catch (e) { /* ignore */ }
      }
      meowPlays += 1;
      lastMeowMode = 'clip';
      return true;
    }

    function tone(freq, dur, o) {
      var c = ctx(); if (!c) return;
      o = o || {};
      try {
        var t0 = c.currentTime + (o.delay || 0);
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = o.type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
        var v = o.vol == null ? 0.07 : o.vol;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g); g.connect(c.destination);
        osc.start(t0); osc.stop(t0 + dur + 0.04);
      } catch (e) { /* ignore */ }
    }

    function meow(freqs, times, o) {
      var c = ctx(); if (!c) return;
      o = o || {};
      try {
        var t0 = c.currentTime + (o.delay || 0);
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = o.type || 'sine';
        osc.frequency.setValueAtTime(freqs[0], t0);
        for (var i = 1; i < freqs.length; i++) osc.frequency.exponentialRampToValueAtTime(freqs[i], t0 + times[i]);
        var v = o.vol || 0.08;
        var end = times[times.length - 1];
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(v, t0 + 0.03);
        g.gain.setValueAtTime(v, t0 + end * 0.55);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
        osc.connect(g); g.connect(c.destination);
        osc.start(t0); osc.stop(t0 + end + 0.04);
      } catch (e) { /* ignore */ }
    }

    function arp(notes, step, dur, vol, type) {
      notes.forEach(function (f, i) {
        tone(f, dur, { type: type || 'triangle', vol: vol, delay: i * step });
      });
    }

    var api = {
      isEnabled: function () { return enabled; },
      unlock: function () { ctx(); },
      toggle: function () {
        enabled = !enabled;
        saveLS('cat-tetris-sound', enabled ? 'on' : 'off');
        if (enabled) { ctx(); api.start(); }
        return enabled;
      },
      move: function () { tone(540, 0.045, { type: 'triangle', vol: 0.03 }); },
      rotate: function () { tone(700, 0.06, { type: 'triangle', vol: 0.045, to: 900 }); },
      hold: function () { tone(600, 0.09, { type: 'sine', vol: 0.055, to: 860 }); },
      drop: function () { tone(200, 0.09, { type: 'square', vol: 0.028, to: 95 }); },
      lock: function () { tone(260, 0.08, { type: 'sine', vol: 0.065, to: 170 }); },
      surprise: function () { meow([600, 1020, 840], [0, 0.09, 0.2], { type: 'sine', vol: 0.09 }); },
      pop: function (n) {
        var used = meowClip(n);
        var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
        var count = Math.min(notes.length, Math.max(2, n + 1));
        for (var i = 0; i < count; i++) tone(notes[i], 0.17, { type: 'triangle', vol: used ? 0.036 : 0.06, delay: 0.02 + i * 0.05 });
        if (!used) meow([600, 1020, 840], [0, 0.09, 0.2], { type: 'sine', vol: 0.08, delay: 0.02 });
        tone(1200, 0.1, { type: 'sine', vol: used ? 0.03 : 0.045, to: 1900, delay: 0.02 });
      },
      debug: function () {
        return { enabled: enabled, ctxState: actx ? actx.state : 'none', clips: clips.length, meowPlays: meowPlays, lastMeowMode: lastMeowMode };
      },
      popSmall: function () { tone(900, 0.09, { type: 'sine', vol: 0.045, to: 1500 }); },
      combo: function (n) { tone(700 + n * 60, 0.11, { type: 'triangle', vol: 0.055, to: 920 + n * 80 }); },
      level: function () { arp([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.07, 0.17, 0.065); },
      gameover: function () { arp([440, 392, 330, 262], 0.17, 0.3, 0.075); },
      start: function () { arp([523.25, 659.25, 783.99, 1046.5], 0.06, 0.14, 0.06); }
    };
    return api;
  })();

  // ------------------------------------------------------------------ DOM refs
  var canvas = $('board');
  var ctx = canvas.getContext('2d');
  var DPR = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  var bgCanvas = null;

  var scoreEl = $('score'), levelEl = $('level'), linesEl = $('lines'), comboEl = $('combo'), bestEl = $('best');
  var holdPreviewEl = $('holdPreview'), nextPreviewEl = $('nextPreview');
  var overlayStart = $('overlayStart'), overlayPause = $('overlayPause'), overlayOver = $('overlayOver');
  var btnPause = $('btnPause'), btnSound = $('btnSound');

  var ICON_SOUND_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16.5 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M19 6a8.4 8.4 0 0 1 0 12"/></svg>';
  var ICON_SOUND_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.6"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.6"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.53.85l10-6.4a1 1 0 0 0 0-1.7l-10-6.4A1 1 0 0 0 8 5.6z"/></svg>';
  var PAW_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="12" cy="15.6" rx="5.6" ry="4.6"/><ellipse cx="5.6" cy="10.2" rx="2.2" ry="2.9" transform="rotate(-20 5.6 10.2)"/><ellipse cx="9.8" cy="6.6" rx="2.2" ry="2.9"/><ellipse cx="14.2" cy="6.6" rx="2.2" ry="2.9"/><ellipse cx="18.4" cy="10.2" rx="2.2" ry="2.9" transform="rotate(20 18.4 10.2)"/></svg>';

  // ------------------------------------------------------------------ state
  var core = new Core();
  var ui = 'ready'; // ready | playing | paused | over
  var animTime = 0;
  var clear = null;
  var particles = [];
  var floaters = [];
  var shakeT = 0, shakeDur = 1, shakeAmp = 0;
  var dropTimer = 0, lockTimer = 0, lockResets = 0;
  var trackedActive = core.active;
  var softHeld = false, softNext = 0;
  var held = { left: { down: false, next: 0 }, right: { down: false, next: 0 } };
  var best = parseInt(loadLS('cat-tetris-best', '0'), 10) || 0;
  var lastHoldSig = null, lastNextSig = null;

  // ------------------------------------------------------------------ sprites
  var SPR = 160;
  var sprites = {};
  var spritesReady = false;

  function sprite(breed, expr) {
    return sprites[breed + ':' + expr] || sprites[breed + ':idle'] || null;
  }

  function loadSprites() {
    if (spritesReady) return Promise.resolve();
    var tasks = [];
    Object.keys(BREEDS).forEach(function (breed) {
      EXPR_KEYS.forEach(function (expr) {
        tasks.push(new Promise(function (resolve) {
          var img = new Image();
          img.onload = function () {
            try {
              var c = document.createElement('canvas');
              c.width = c.height = SPR;
              c.getContext('2d').drawImage(img, 0, 0, SPR, SPR);
              sprites[breed + ':' + expr] = c;
            } catch (e) { /* ignore */ }
            resolve();
          };
          img.onerror = function () { resolve(); };
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(catSVG(breed, expr, { prefix: 's' }));
        }));
      });
    });
    return Promise.all(tasks).then(function () { spritesReady = true; });
  }

  // ------------------------------------------------------------------ canvas helpers
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function starPath(g, cx, cy, R, r) {
    g.beginPath();
    for (var i = 0; i < 8; i++) {
      var rad = i % 2 === 0 ? R : r;
      var ang = (-90 + i * 45) * Math.PI / 180;
      var x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  }

  function pawPath(g) {
    g.beginPath();
    g.ellipse(0, 5, 11.5, 9.5, 0, 0, Math.PI * 2);
    g.ellipse(-13, -7, 4.6, 6.2, -0.38, 0, Math.PI * 2);
    g.ellipse(-4.5, -13.5, 4.6, 6.2, 0, 0, Math.PI * 2);
    g.ellipse(4.5, -13.5, 4.6, 6.2, 0, 0, Math.PI * 2);
    g.ellipse(13, -7, 4.6, 6.2, 0.38, 0, Math.PI * 2);
    g.fill();
  }

  function buildBoardBg() {
    var c = document.createElement('canvas');
    c.width = W * DPR; c.height = H * DPR;
    var g = c.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, 0, 0);

    var grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#30254F');
    grad.addColorStop(0.55, '#281E45');
    grad.addColorStop(1, '#1F1738');
    roundRect(g, 0, 0, W, H, 28);
    g.fillStyle = grad; g.fill();

    g.fillStyle = 'rgba(255,255,255,0.028)';
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        if ((x + y) % 2 === 0) {
          roundRect(g, x * CELL + 3, y * CELL + 3, CELL - 6, CELL - 6, 10);
          g.fill();
        }
      }
    }

    g.save();
    g.translate(W / 2, H * 0.5);
    g.rotate(-0.12);
    g.scale(4.8, 4.8);
    g.globalAlpha = 0.045;
    g.fillStyle = '#ffffff';
    pawPath(g);
    g.restore();

    g.fillStyle = 'rgba(255,255,255,0.075)';
    [[48, 92, 5], [352, 214, 4], [58, 418, 4], [338, 566, 6], [44, 712, 4], [348, 756, 4], [206, 34, 3.5]]
      .forEach(function (s) { starPath(g, s[0], s[1], s[2], s[2] * 0.36); g.fill(); });

    roundRect(g, 1.5, 1.5, W - 3, H - 3, 27);
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    g.lineWidth = 3;
    g.stroke();
    return c;
  }

  function setupCanvas() {
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    bgCanvas = buildBoardBg();
  }

  function drawCat(breed, expr, px, py, size, scale, alpha, rot) {
    if (alpha <= 0.004) return;
    var img = sprite(breed, expr);
    if (!img) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px + size / 2, py + size / 2);
    if (rot) ctx.rotate(rot);
    if (scale !== 1) ctx.scale(scale, scale);
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // ------------------------------------------------------------------ effects
  function addShake(amp, dur) {
    var cur = shakeT > 0 ? shakeAmp * (shakeT / shakeDur) : 0;
    shakeAmp = Math.max(cur, amp);
    shakeDur = dur;
    shakeT = dur;
  }

  function addParticle(p) {
    if (particles.length > 520) return;
    p.age = 0;
    particles.push(p);
  }

  function addFloater(text, x, y, opts) {
    opts = opts || {};
    floaters.push({
      text: text, x: x, y: y, size: opts.size || 26,
      color: opts.color || '#ffffff', stroke: opts.stroke || '#3a2450',
      life: opts.life || 0.95, maxLife: opts.life || 0.95, rise: opts.rise || 40
    });
  }

  function popRow(k) {
    if (!clear) return;
    var row = clear.rows[k];
    var cy = row * CELL + CELL / 2;
    var types = core.pendingTypes;
    for (var x = 0; x < COLS; x++) {
      var cx = x * CELL + CELL / 2;
      var breed = PIECE_BREEDS[types[x] || 'T'];
      var col = BREEDS[breed];
      addParticle({
        kind: 'cat', breed: breed, expr: 'star', size: 25 + Math.random() * 7,
        x: cx, y: cy, vx: (x - 4.5) * 34 + (Math.random() - 0.5) * 90, vy: -200 - Math.random() * 170,
        g: 640, rot: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 11,
        life: 0.85, maxLife: 0.85
      });
      addParticle({
        kind: 'circle', color: col.light, size: 3 + Math.random() * 5,
        x: cx + (Math.random() - 0.5) * 20, y: cy + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 200,
        g: 480, rot: 0, vr: 0, life: 0.5 + Math.random() * 0.25, maxLife: 0.75
      });
      addParticle({
        kind: 'star', color: Math.random() < 0.35 ? '#FFE45C' : '#ffffff', size: 5 + Math.random() * 5,
        x: cx + (Math.random() - 0.5) * 26, y: cy + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 300, vy: -90 - Math.random() * 210,
        g: 420, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 9,
        life: 0.55 + Math.random() * 0.3, maxLife: 0.85
      });
    }
    if (Math.random() < 0.75) {
      addParticle({
        kind: 'heart', color: '#FF8FB3', size: 8 + Math.random() * 4,
        x: 56 + Math.random() * 288, y: cy, vx: (Math.random() - 0.5) * 120, vy: -170 - Math.random() * 80,
        g: 260, rot: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 3, life: 0.9, maxLife: 0.9
      });
    }
    addParticle({
      kind: 'ring', color: '#ffffff', size: 18, x: W / 2, y: cy, vx: 0, vy: 0, g: 0,
      rot: 0, vr: 0, life: 0.34, maxLife: 0.34, grow: 190
    });

    if (k === 0) {
      sfx.pop(clear.rows.length);
      var meows = ['냥!', '야옹!', '냥냥!', '펑!', '냥~'];
      var meow = meows[Math.floor(Math.random() * meows.length)];
      var midRow = (clear.rows[0] + clear.rows[clear.rows.length - 1]) / 2;
      var midY = Math.max(86, midRow * CELL + CELL / 2);
      addFloater(meow, W / 2, midY - 30, { size: 24, color: '#FFE45C', stroke: '#5a2f6e', life: 1.0 });
      addFloater('+' + clear.gained, W / 2, midY + 8, { size: 34, color: '#ffffff', stroke: '#5a2f6e', life: 1.15 });
    } else {
      sfx.popSmall();
    }
  }

  var FONT_STACK = 'Jua, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

  function drawParticle(g, p) {
    var k = Math.max(0, p.life / p.maxLife);
    var age = 1 - k;
    g.save();
    if (p.kind === 'circle') {
      g.globalAlpha = Math.min(1, k * 1.8);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size * (0.5 + 0.5 * k), 0, Math.PI * 2);
      g.fill();
    } else if (p.kind === 'star') {
      g.globalAlpha = Math.min(1, k * 1.8);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      starPath(g, 0, 0, p.size, p.size * 0.38);
      g.fill();
    } else if (p.kind === 'heart') {
      g.globalAlpha = Math.min(1, k * 1.8);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.scale(p.size / 12, p.size / 12);
      g.fillStyle = p.color;
      g.beginPath();
      g.moveTo(0, 5);
      g.bezierCurveTo(-9.5, -2.5, -6.5, -10.5, 0, -4.6);
      g.bezierCurveTo(6.5, -10.5, 9.5, -2.5, 0, 5);
      g.closePath();
      g.fill();
    } else if (p.kind === 'ring') {
      g.globalAlpha = Math.max(0, 0.55 * (1 - age));
      g.strokeStyle = p.color;
      g.lineWidth = 3.5 * (1 - age) + 0.5;
      g.beginPath();
      g.arc(p.x, p.y, p.size + p.grow * easeOutCubic(age), 0, Math.PI * 2);
      g.stroke();
    } else if (p.kind === 'cat') {
      var img = sprite(p.breed, p.expr);
      if (img) {
        g.globalAlpha = k < 0.42 ? k / 0.42 : 1;
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.drawImage(img, -p.size / 2, -p.size / 2, p.size, p.size);
      }
    }
    g.restore();
  }

  function drawFx(g) {
    for (var i = 0; i < particles.length; i++) drawParticle(g, particles[i]);
    for (var j = 0; j < floaters.length; j++) {
      var f = floaters[j];
      var k = Math.max(0, f.life / f.maxLife);
      var age = 1 - k;
      var sc = 1 + 0.28 * (1 - easeOutBack(Math.min(1, age / 0.22)));
      g.save();
      g.globalAlpha = k < 0.3 ? k / 0.3 : 1;
      g.translate(f.x, f.y);
      g.scale(sc, sc);
      g.font = f.size + 'px ' + FONT_STACK;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = Math.max(4, f.size * 0.2);
      g.strokeStyle = f.stroke;
      g.strokeText(f.text, 0, 0);
      g.fillStyle = f.color;
      g.fillText(f.text, 0, 0);
      g.restore();
    }
  }

  function updateFx(dt) {
    var s = dt / 1000;
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= s;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += (p.g || 0) * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.rot += p.vr * s;
    }
    for (var j = floaters.length - 1; j >= 0; j--) {
      var f = floaters[j];
      f.life -= s;
      if (f.life <= 0) { floaters.splice(j, 1); continue; }
      f.y -= f.rise * s;
    }
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
  }

  // ------------------------------------------------------------------ render
  function render() {
    var now = animTime;
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, W, H);

    var sx = 0, sy = 0;
    if (shakeT > 0 && ui !== 'paused') {
      var sk = shakeT / shakeDur;
      sx = (Math.random() * 2 - 1) * shakeAmp * sk;
      sy = (Math.random() * 2 - 1) * shakeAmp * sk;
    }
    ctx.translate(sx, sy);

    var a = core.active;
    if (a && core.phase === 'playing') {
      var gh = core.ghostY();
      var gcol = BREEDS[PIECE_BREEDS[a.type]].light;
      var gcells = core.cellsOf(a.type, a.rot, a.x, gh);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = hexA(gcol, 0.62);
      ctx.fillStyle = hexA(gcol, 0.12);
      for (var gi = 0; gi < gcells.length; gi++) {
        var gx = gcells[gi][0], gy = gcells[gi][1];
        if (gy < 0) continue;
        roundRect(ctx, gx * CELL + 4, gy * CELL + 4, CELL - 8, CELL - 8, 11);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    var clearMap = {};
    if (clear) {
      for (var ci = 0; ci < clear.rows.length; ci++) clearMap[clear.rows[ci]] = ci;
    }

    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var cell = core.board[y][x];
        if (!cell) continue;
        var breed = PIECE_BREEDS[cell.type];
        var expr = 'idle', scale = 1, alpha = 1, dx = 0, dy = 0, rot = 0;
        var px = x * CELL, py = y * CELL;

        if (clear && clearMap[y] !== undefined) {
          var k = clearMap[y];
          var local = now - clear.start - k * STAGGER;
          if (local < 0) {
            expr = 'idle';
          } else if (local < SURPRISE_MS) {
            expr = 'surprised';
            var sp = Math.min(1, local / 170);
            scale = 0.94 + 0.16 * easeOutBack(sp);
            dx = Math.sin(local * 0.055 + x * 1.9) * 1.8 * sp;
            dy = -Math.abs(Math.sin(local * 0.036 + x * 0.9)) * 2.6 * sp;
          } else {
            expr = 'star';
            var pp = Math.min(1, (local - SURPRISE_MS) / POP_MS);
            var pe = easeOutCubic(pp);
            scale = 1.1 + 0.5 * pe;
            alpha = pp < 0.45 ? 1 : 1 - easeInCubic((pp - 0.45) / 0.55);
            dy = -12 * pe;
            rot = (x % 2 === 0 ? 1 : -1) * 0.24 * pe;
          }
        } else if (core.phase === 'over') {
          expr = 'dizzy';
        } else if (now - cell.lockAt < 300) {
          expr = 'happy';
        } else if (((now + (x * 397 + y * 613) % 4600) % 4600) < 130) {
          expr = 'blink';
        }
        drawCat(breed, expr, px + dx, py + dy, CELL, scale, alpha, rot);
      }
    }

    if (core.active) {
      var ab = PIECE_BREEDS[core.active.type];
      var resting = core.phase === 'playing' && core.isGrounded() && lockTimer > 140;
      var aexpr = core.phase === 'over' ? 'dizzy' : resting ? 'surprised' : 'idle';
      var acells = core.activeCells();
      for (var ai = 0; ai < acells.length; ai++) {
        if (acells[ai][1] < 0) continue;
        drawCat(ab, aexpr, acells[ai][0] * CELL, acells[ai][1] * CELL, CELL, 1, 1, 0);
      }
    }

    if (clear) {
      for (var bi = 0; bi < clear.rows.length; bi++) {
        var bl = now - clear.start - bi * STAGGER;
        if (bl < 0) continue;
        var bandA;
        if (bl < SURPRISE_MS) bandA = 0.10 + 0.10 * Math.sin(bl * 0.045);
        else bandA = 0.3 * (1 - Math.min(1, (bl - SURPRISE_MS) / POP_MS));
        if (bandA <= 0.006) continue;
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,' + bandA.toFixed(3) + ')';
        roundRect(ctx, 4, clear.rows[bi] * CELL + 3, W - 8, CELL - 6, 12);
        ctx.fill();
        ctx.restore();
      }
    }

    drawFx(ctx);
    ctx.restore();
  }

  // ------------------------------------------------------------------ HUD
  function renderHold() {
    if (!core.holdType) {
      holdPreviewEl.innerHTML = '<div class="empty-hold"><span class="paw-ico">' + PAW_SVG + '</span><span>보관한 냥이 없음</span></div>';
      return;
    }
    holdPreviewEl.innerHTML = '<div class="' + (core.canHold ? '' : 'held-used') + '">' +
      pieceHTML(core.holdType, { size: 32, expr: 'idle' }) + '</div>';
  }

  function renderNext() {
    var html = '';
    core.queue.slice(0, 5).forEach(function (t, i) {
      html += '<div class="next-item' + (i === 0 ? ' current' : '') + '">' +
        pieceHTML(t, { size: i === 0 ? 32 : 26, expr: 'idle' }) + '</div>';
    });
    nextPreviewEl.innerHTML = html;
  }

  function updateScoreOnly() {
    scoreEl.textContent = core.score;
    bestEl.textContent = Math.max(best, core.score);
  }

  function updateHud(bump) {
    scoreEl.textContent = core.score;
    levelEl.textContent = core.level;
    linesEl.textContent = core.lines;
    comboEl.textContent = core.combo >= 2 ? '×' + core.combo : '-';
    comboEl.classList.toggle('hot', core.combo >= 2);
    bestEl.textContent = Math.max(best, core.score);
    if (bump) {
      scoreEl.classList.remove('bump');
      void scoreEl.offsetWidth;
      scoreEl.classList.add('bump');
    }
    var holdSig = (core.holdType || '-') + (core.canHold ? '1' : '0');
    if (holdSig !== lastHoldSig) { lastHoldSig = holdSig; renderHold(); }
    var nextSig = core.queue.slice(0, 5).join('');
    if (nextSig !== lastNextSig) { lastNextSig = nextSig; renderNext(); }
  }

  function updateSoundBtn() {
    var on = sfx.isEnabled();
    btnSound.innerHTML = on ? ICON_SOUND_ON : ICON_SOUND_OFF;
    btnSound.setAttribute('aria-pressed', on ? 'true' : 'false');
    btnSound.title = on ? '소리 끄기 (M)' : '소리 켜기 (M)';
  }

  function toggleSound() {
    sfx.toggle();
    updateSoundBtn();
  }

  // ------------------------------------------------------------------ game flow
  function releaseInputs() {
    held.left.down = false;
    held.right.down = false;
    softHeld = false;
  }

  function focusBoard() {
    if (window.innerWidth > 1040) return;
    var col = document.querySelector('.board-col');
    if (!col || !col.scrollIntoView) return;
    try { col.scrollIntoView({ behavior: 'smooth', block: 'end' }); }
    catch (e) { col.scrollIntoView(false); }
  }

  function startGame() {
    core.reset();
    clear = null;
    particles = [];
    floaters = [];
    shakeT = 0; shakeAmp = 0;
    dropTimer = 0; lockTimer = 0; lockResets = 0;
    releaseInputs();
    trackedActive = core.active;
    lastHoldSig = null; lastNextSig = null;
    overlayStart.hidden = true;
    overlayPause.hidden = true;
    overlayOver.hidden = true;
    ui = 'playing';
    animTime += 1;
    btnPause.innerHTML = ICON_PAUSE;
    updateHud(true);
    sfx.unlock();
    sfx.start();
    focusBoard();
  }

  function pauseGame() {
    if (ui !== 'playing') return;
    ui = 'paused';
    releaseInputs();
    overlayPause.hidden = false;
    btnPause.innerHTML = ICON_PLAY;
  }

  function resumeGame() {
    if (ui !== 'paused') return;
    ui = 'playing';
    overlayPause.hidden = true;
    btnPause.innerHTML = ICON_PAUSE;
    sfx.unlock();
  }

  function togglePause() {
    if (ui === 'playing') pauseGame();
    else if (ui === 'paused') resumeGame();
  }

  function gameOver() {
    ui = 'over';
    releaseInputs();
    clear = null;
    var s = core.score;
    var isNew = s > best && s > 0;
    if (s > best) { best = s; saveLS('cat-tetris-best', best); }
    $('finalScore').textContent = s;
    $('finalBest').textContent = best;
    $('finalLines').textContent = core.lines;
    $('newBest').hidden = !isNew;
    btnPause.innerHTML = ICON_PAUSE;
    overlayOver.hidden = false;
    sfx.gameover();
    updateHud();
  }

  // ------------------------------------------------------------------ actions
  function noteManipulation() {
    if (core.isGrounded() && lockTimer > 0 && lockResets < 15) {
      lockTimer = 0;
      lockResets += 1;
    }
  }

  function doMove(dir) {
    if (ui !== 'playing' || core.phase !== 'playing') return false;
    if (core.move(dir)) {
      noteManipulation();
      sfx.move();
      return true;
    }
    return false;
  }

  function pressMove(dir) {
    if (ui !== 'playing' || core.phase !== 'playing') return;
    if (dir === -1) {
      held.right.down = false;
      held.left.down = true;
      held.left.next = animTime + DAS;
    } else {
      held.left.down = false;
      held.right.down = true;
      held.right.next = animTime + DAS;
    }
    doMove(dir);
  }

  function pressSoft() {
    if (ui !== 'playing' || core.phase !== 'playing') return;
    softHeld = true;
    softNext = animTime;
  }

  function doRotate(dir) {
    if (ui !== 'playing' || core.phase !== 'playing') return;
    var res = core.rotate(dir);
    if (res) {
      noteManipulation();
      sfx.rotate();
    }
  }

  function handleLockEvent(ev) {
    if (!ev) return;
    trackedActive = core.active;
    dropTimer = 0; lockTimer = 0; lockResets = 0;
    if (ev.rows && ev.rows.length) {
      clear = {
        rows: ev.rows,
        start: animTime,
        popped: ev.rows.map(function () { return false; }),
        gained: ev.gain
      };
      sfx.surprise();
      addShake(2.5 + ev.rows.length * 1.3, 380);
    } else {
      sfx.lock();
      if (ev.over) gameOver();
    }
    updateHud();
  }

  function doHardDrop() {
    if (ui !== 'playing' || core.phase !== 'playing' || !core.active) return;
    var res = core.hardDrop(animTime);
    if (!res) return;
    if (res.distance > 0) sfx.drop();
    updateScoreOnly();
    handleLockEvent(res.lock);
  }

  function doHold() {
    if (ui !== 'playing' || core.phase !== 'playing') return;
    var res = core.hold();
    if (!res) return;
    sfx.hold();
    trackedActive = core.active;
    dropTimer = 0; lockTimer = 0; lockResets = 0;
    if (res.over) gameOver();
    updateHud();
  }

  function resolveEffects(res) {
    updateHud(true);
    var rows = res.rows || [];
    var midRow = rows.length ? (rows[0] + rows[rows.length - 1]) / 2 : 9;
    var midY = Math.max(120, Math.min(H - 150, midRow * CELL + CELL / 2));
    if (res.levelUp) {
      addFloater('레벨 업!', W / 2, midY - 92, { size: 30, color: '#FFE45C', stroke: '#5a2f6e', life: 1.3, rise: 26 });
      sfx.level();
    }
    if (res.combo >= 2) {
      addFloater('콤보 ×' + res.combo + '!', W / 2, midY - 64, { size: 21, color: '#9BF0E1', stroke: '#3a2a55', life: 1.15, rise: 26 });
      sfx.combo(res.combo);
    }
    if (res.over) gameOver();
  }

  // ------------------------------------------------------------------ update
  function gravityMs() {
    return Math.max(85, 850 * Math.pow(0.82, core.level - 1));
  }

  function sameActive(a, b) {
    return a === b || (!!a && !!b && a.type === b.type && a.rot === b.rot && a.x === b.x && a.y === b.y);
  }

  function updatePlaying(dt) {
    var now = animTime;

    if (core.phase === 'clearing' && clear) {
      var n = clear.rows.length;
      for (var k = 0; k < n; k++) {
        var local = now - clear.start - k * STAGGER;
        if (!clear.popped[k] && local >= SURPRISE_MS) {
          clear.popped[k] = true;
          popRow(k);
        }
      }
      var lastLocal = now - clear.start - (n - 1) * STAGGER;
      if (lastLocal >= SURPRISE_MS + POP_MS) {
        var res = core.resolveClear();
        clear = null;
        trackedActive = core.active;
        dropTimer = 0; lockTimer = 0; lockResets = 0;
        if (res) resolveEffects(res);
      }
      return;
    }

    if (core.phase !== 'playing' || !core.active) return;

    if (!sameActive(core.active, trackedActive)) {
      trackedActive = core.active;
      dropTimer = 0; lockTimer = 0; lockResets = 0;
    }

    if (held.left.down && now >= held.left.next) {
      doMove(-1);
      held.left.next = now + ARR;
    }
    if (held.right.down && now >= held.right.next) {
      doMove(1);
      held.right.next = now + ARR;
    }

    if (softHeld) {
      if (now >= softNext) {
        if (core.softDrop()) {
          softNext = now + SOFT_REPEAT;
          updateScoreOnly();
          noteManipulation();
        } else {
          softNext = now + 30;
        }
      }
      dropTimer = 0;
    } else {
      dropTimer += dt;
      var g = gravityMs();
      if (dropTimer >= g) {
        dropTimer = 0;
        core.moveDown();
      }
    }

    if (core.isGrounded()) {
      lockTimer += dt;
      if (lockTimer >= Core.LOCK_DELAY) {
        var ev = core.lock(now);
        handleLockEvent(ev);
      }
    } else if (lockTimer > 0) {
      lockTimer = 0;
      lockResets = 0;
    }
  }

  // ------------------------------------------------------------------ loop
  var lastTs = performance.now();

  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = ts - lastTs;
    lastTs = ts;
    if (dt < 0) dt = 0;
    if (dt > 48) dt = 48;
    if (ui !== 'paused') animTime += dt;
    if (ui === 'playing') updatePlaying(dt);
    if (ui !== 'paused') updateFx(dt);
    render();
  }

  // ------------------------------------------------------------------ input
  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === ' ' || k === 'Spacebar' || k.indexOf('Arrow') === 0) e.preventDefault();
    if (e.repeat) return;

    if (k === 'Enter') {
      if (ui === 'ready' || ui === 'over') { startGame(); return; }
      if (ui === 'paused') { resumeGame(); return; }
    }
    if (k === 'p' || k === 'P' || k === 'Escape') { togglePause(); return; }
    if (k === 'm' || k === 'M') { toggleSound(); return; }
    if (k === 'r' || k === 'R') {
      if (ui === 'over' || ui === 'paused') startGame();
      return;
    }
    if (ui === 'ready' && (k === ' ' || k === 'Spacebar')) { startGame(); return; }
    if (ui !== 'playing') return;

    switch (k) {
      case 'ArrowLeft': pressMove(-1); break;
      case 'ArrowRight': pressMove(1); break;
      case 'ArrowDown': pressSoft(); break;
      case 'ArrowUp': case 'x': case 'X': case 'd': case 'D': doRotate(1); break;
      case 'z': case 'Z': case 'a': case 'A': doRotate(-1); break;
      case ' ': case 'Spacebar': doHardDrop(); break;
      case 'c': case 'C': case 'Shift': doHold(); break;
    }
  });

  window.addEventListener('keyup', function (e) {
    switch (e.key) {
      case 'ArrowLeft': held.left.down = false; break;
      case 'ArrowRight': held.right.down = false; break;
      case 'ArrowDown': softHeld = false; break;
    }
  });

  window.addEventListener('blur', releaseInputs);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && ui === 'playing') pauseGame();
  });

  function wireTouchControls() {
    var btns = document.querySelectorAll('.tbtn');
    Array.prototype.forEach.call(btns, function (btn) {
      var act = btn.getAttribute('data-act');
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        sfx.unlock();
        if (btn.setPointerCapture) { try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
        if (act === 'left') pressMove(-1);
        else if (act === 'right') pressMove(1);
        else if (act === 'down') pressSoft();
        else if (act === 'cw') doRotate(1);
        else if (act === 'ccw') doRotate(-1);
        else if (act === 'hard') doHardDrop();
        else if (act === 'hold') doHold();
      });
      function up() {
        if (act === 'left') held.left.down = false;
        else if (act === 'right') held.right.down = false;
        else if (act === 'down') softHeld = false;
      }
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
  }

  // ------------------------------------------------------------------ init
  function init() {
    setupCanvas();

    $('brandCat').innerHTML = catSVG('cream', 'happy');
    $('heroCat').innerHTML = catSVG('cream', 'happy');
    $('pauseCat').innerHTML = catSVG('blue', 'blink');
    $('overCat').innerHTML = catSVG('british', 'dizzy');

    btnSound.innerHTML = ICON_SOUND_ON;
    updateSoundBtn();
    btnPause.innerHTML = ICON_PAUSE;

    $('btnStart').addEventListener('click', startGame);
    $('btnResume').addEventListener('click', resumeGame);
    $('btnAgain').addEventListener('click', startGame);
    btnPause.addEventListener('click', togglePause);
    btnSound.addEventListener('click', toggleSound);

    wireTouchControls();
    bestEl.textContent = best;
    updateHud();
    overlayStart.hidden = false;
    overlayPause.hidden = true;
    overlayOver.hidden = true;

    loadSprites();
    requestAnimationFrame(function (ts) { lastTs = ts; requestAnimationFrame(frame); });
    setTimeout(focusBoard, 400);
  }

  window.__catTetris = {
    core: core,
    startGame: startGame,
    pauseGame: pauseGame,
    resumeGame: resumeGame,
    doMove: doMove,
    doRotate: doRotate,
    doHardDrop: doHardDrop,
    doHold: doHold,
    get ui() { return ui; },
    get audio() { return sfx.debug(); },
    get animTime() { return animTime; },
    get clear() { return clear; },
    get spritesReady() { return spritesReady; }
  };

  init();
})();
