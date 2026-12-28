/* 音效与烟花引擎：全部由 WebAudio / Canvas 实时合成，无外部资源 */
(function () {
  'use strict';

  var reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------- 音效 ---------------- */
  var Sound = {
    enabled: false,
    ctx: null,
    master: null,
    noise: null,

    init: function () {
      if (this.ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.68;
        this.master.connect(this.ctx.destination);
        var len = Math.floor(this.ctx.sampleRate * 1);
        var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noise = buf;
        return true;
      } catch (e) {
        this.ctx = null;
        return false;
      }
    },

    unlock: function () {
      if (this.ctx && this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (e) {}
      }
    },

    setEnabled: function (on) {
      if (on) {
        if (!this.init()) return false;
        this.unlock();
      }
      this.enabled = !!on;
      return true;
    },

    noiseSource: function () {
      var s = this.ctx.createBufferSource();
      s.buffer = this.noise;
      return s;
    },

    launch: function () {
      if (!this.enabled || !this.ctx) return;
      this.unlock();
      var t = this.ctx.currentTime;
      var src = this.noiseSource();
      var bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.4;
      bp.frequency.setValueAtTime(480, t);
      bp.frequency.exponentialRampToValueAtTime(1900, t + 0.42);
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.055, t + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(t);
      src.stop(t + 0.5);
    },

    boom: function (intensity) {
      if (!this.enabled || !this.ctx) return;
      this.unlock();
      var t = this.ctx.currentTime;
      var k = Math.max(0.5, Math.min(1.25, intensity || 1));

      var osc = this.ctx.createOscillator();
      var og = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.34);
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.42 * k, t + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(og);
      og.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.55);

      var src = this.noiseSource();
      var lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, t);
      lp.frequency.exponentialRampToValueAtTime(140, t + 0.5);
      var ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.26 * k, t + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.master);
      src.start(t);
      src.stop(t + 0.65);

      for (var i = 0; i < 5; i++) {
        var ct = t + 0.12 + Math.random() * 0.42;
        var cs = this.noiseSource();
        var hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1600 + Math.random() * 1500;
        var cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, ct);
        cg.gain.exponentialRampToValueAtTime(0.045 * k, ct + 0.008);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.08);
        cs.connect(hp);
        hp.connect(cg);
        cg.connect(this.master);
        cs.start(ct);
        cs.stop(ct + 0.1);
      }
    },

    shake: function () {
      if (!this.enabled || !this.ctx) return;
      this.unlock();
      var t = this.ctx.currentTime;
      for (var i = 0; i < 6; i++) {
        var st = t + i * 0.1;
        var s = this.noiseSource();
        var bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1100 + Math.random() * 700;
        bp.Q.value = 2.2;
        var g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(0.055, st + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.075);
        s.connect(bp);
        bp.connect(g);
        g.connect(this.master);
        s.start(st);
        s.stop(st + 0.09);
      }
    },

    chime: function () {
      if (!this.enabled || !this.ctx) return;
      this.unlock();
      var notes = [523.25, 659.25, 783.99, 1046.5];
      var t0 = this.ctx.currentTime + 0.02;
      for (var i = 0; i < notes.length; i++) {
        (function (f, i) {
          var t = t0 + i * 0.1;
          var osc = this.ctx.createOscillator();
          var osc2 = this.ctx.createOscillator();
          var g = this.ctx.createGain();
          var g2 = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = f;
          osc2.type = 'triangle';
          osc2.frequency.value = f * 2.01;
          g2.gain.value = 0.13;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          osc.connect(g);
          osc2.connect(g2);
          g2.connect(g);
          g.connect(this.master);
          osc.start(t);
          osc2.start(t);
          osc.stop(t + 1.2);
          osc2.stop(t + 1.2);
        }).call(this, notes[i], i);
      }
    }
  };

  /* ---------------- 烟花 ---------------- */
  var canvas = document.getElementById('fx');
  var ctx = canvas.getContext('2d');
  var W = 0;
  var H = 0;
  var dpr = 1;
  var rockets = [];
  var particles = [];
  var raf = null;
  var lastTime = 0;
  var running = false;
  var MAX_PARTICLES = reducedMotion ? 180 : 950;

  var RAW_PALETTES = [
    ['#ffe6a8', '#f6c36b', '#ff9d5c', '#fff6dc'],
    ['#ff8a6b', '#ff5a45', '#ffb199', '#ffe0c2'],
    ['#9ff0d4', '#6fd6bd', '#d9fff2', '#f6d590'],
    ['#ffb0c2', '#ff7d9b', '#ffd9df', '#ffe9b8'],
    ['#cfd8ff', '#a8b8ff', '#fff0c9', '#ffe6a8'],
    ['#ffd27a', '#ff8a5c', '#fff2cc', '#e8b45a']
  ];

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    return {
      r: parseInt(h.substring(0, 2), 16),
      g: parseInt(h.substring(2, 4), 16),
      b: parseInt(h.substring(4, 6), 16)
    };
  }

  var PALETTES = RAW_PALETTES.map(function (pal) {
    return pal.map(hexToRgb);
  });

  /* 每种身份对应专属的烟花颜色与字形 */
  var ROLE_FX_HEX = {
    friend: { shape: '友', colors: ['#ffd6a8', '#ff9d7a', '#ffc4a3', '#fff0d2'] },
    guide: { shape: '光', colors: ['#d9ecff', '#a8c8f0', '#9ff0d4', '#fff0c9'] },
    family: { shape: '家', colors: ['#ffe6a8', '#ffb36b', '#ff7a55', '#fff6dc'] },
    love: { shape: '心', colors: ['#ffd0dc', '#ff8fae', '#ffb8c8', '#fff0d8'] },
    classmate: { shape: '念', colors: ['#c8f5e3', '#7fd9c0', '#ffe6a8', '#fff6dc'] },
    self: { shape: '安', colors: ['#fff2d0', '#d9e6f2', '#9ff0d4', '#ffe6a8'] }
  };

  var ROLE_FX = {};
  Object.keys(ROLE_FX_HEX).forEach(function (k) {
    ROLE_FX[k] = {
      shape: ROLE_FX_HEX[k].shape,
      palette: ROLE_FX_HEX[k].colors.map(hexToRgb)
    };
  });

  function rand(min, max) { return Math.random() * (max - min) + min; }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () {
    setTimeout(resize, 120);
  });

  /* 将文字采样为粒子目标点，用于“福 / 春 / 2027”等字形烟花 */
  var shapeCache = {};
  function sampleShape(text) {
    if (shapeCache[text]) return shapeCache[text];
    var off = document.createElement('canvas');
    off.width = 340;
    off.height = 210;
    var c = off.getContext('2d');
    var size = text.length === 1 ? 172 : (text.length === 2 ? 146 : 86);
    c.font = '900 ' + size + 'px "Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    c.fillText(text, 170, 105);

    var data = c.getImageData(0, 0, 340, 210).data;
    var step = text.length > 2 ? 4 : 3;
    var pts = [];
    var minX = 9999, maxX = -1, minY = 9999, maxY = -1;
    for (var y = 0; y < 210; y += step) {
      for (var x = 0; x < 340; x += step) {
        if (data[(y * 340 + x) * 4 + 3] > 128) {
          pts.push([x, y]);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (!pts.length) {
      shapeCache[text] = [[0, 0]];
      return shapeCache[text];
    }
    var cx = (minX + maxX) / 2;
    var cy = (minY + maxY) / 2;
    var span = Math.max(maxX - minX, maxY - minY) || 1;
    var norm = pts.map(function (p) {
      return [(p[0] - cx) / span, (p[1] - cy) / span];
    });
    var maxPts = reducedMotion ? 110 : 215;
    var out = [];
    if (norm.length > maxPts) {
      var stride = norm.length / maxPts;
      for (var i = 0; i < maxPts; i++) out.push(norm[Math.floor(i * stride)]);
    } else {
      out = norm;
    }
    shapeCache[text] = out;
    return out;
  }

  function addParticle(x, y, vx, vy, color, opt) {
    if (particles.length >= MAX_PARTICLES) return;
    opt = opt || {};
    particles.push({
      shape: false,
      x: x, y: y, px: x, py: y,
      vx: vx, vy: vy,
      color: color,
      life: opt.life || 1.5,
      maxLife: opt.life || 1.5,
      size: opt.size || 2.2,
      gravity: opt.gravity == null ? 0.045 : opt.gravity,
      drag: opt.drag == null ? 0.973 : opt.drag,
      trail: opt.trail || 2.2,
      fade: opt.fade || 0.65,
      twinkle: !!opt.twinkle,
      phase: rand(0, 6.28),
      age: 0,
      alpha: 1
    });
  }

  function launch(x, y, opts) {
    opts = opts || {};
    if (particles.length > MAX_PARTICLES * 0.92) return;
    var pal = opts.palette || pick(PALETTES);
    var sx = clamp(x + rand(-Math.min(120, W * 0.22), Math.min(120, W * 0.22)), W * 0.08, W * 0.92);
    rockets.push({
      x: sx, y: H + 8, px: sx, py: H + 8,
      sx: sx, sy: H + 8,
      tx: x, ty: y,
      t: 0,
      dur: opts.dur || rand(0.55, 0.78),
      palette: pal,
      color: pal[0],
      type: opts.type || pick(['peony', 'peony', 'ring', 'chrysanthemum', 'willow', 'double']),
      shape: opts.shape || null,
      scale: opts.scale || 1,
      sound: opts.sound !== false
    });
    start();
    if (opts.sound !== false) Sound.launch();
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function updateRocket(r, dt) {
    r.px = r.x;
    r.py = r.y;
    r.t += dt / (r.dur * 60);
    var t = Math.min(1, r.t);
    var e = 1 - Math.pow(1 - t, 2.1);
    r.x = r.sx + (r.tx - r.sx) * t;
    r.y = r.sy + (r.ty - r.sy) * e;

    if (Math.random() < 0.72 && particles.length < MAX_PARTICLES) {
      addParticle(
        r.x + rand(-1.5, 1.5), r.y + rand(0, 4),
        rand(-0.3, 0.3), rand(0.25, 0.9),
        r.palette[0],
        { life: rand(0.22, 0.4), size: rand(1, 1.6), gravity: 0.012, drag: 0.95, trail: 1.6, fade: 0.3 }
      );
    }

    if (t >= 1) {
      explode(r);
      return false;
    }
    return true;
  }

  function explode(r) {
    var cx = r.tx;
    var cy = r.ty;
    var pal = r.palette;
    var scale = r.scale || 1;
    var m = reducedMotion ? 0.42 : 1;

    if (r.sound) Sound.boom(scale);

    if (r.shape) {
      spawnShape(r);
      return;
    }

    var i, a, sp, n;

    if (r.type === 'ring') {
      n = Math.round(58 * scale * m);
      for (i = 0; i < n; i++) {
        a = (i / n) * Math.PI * 2 + rand(-0.02, 0.02);
        sp = rand(3.0, 3.7) * scale;
        addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[i % pal.length], {
          life: rand(1.3, 1.8), size: 2.3, gravity: 0.032, drag: 0.972, twinkle: i % 3 === 0
        });
      }
      n = Math.round(24 * scale * m);
      for (i = 0; i < n; i++) {
        a = rand(0, Math.PI * 2);
        sp = rand(0.9, 2.0) * scale;
        addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[3], {
          life: rand(0.8, 1.2), size: 1.8, gravity: 0.03, drag: 0.97
        });
      }
      return;
    }

    if (r.type === 'willow') {
      n = Math.round(84 * scale * m);
      for (i = 0; i < n; i++) {
        a = rand(0, Math.PI * 2);
        sp = Math.pow(Math.random(), 0.65) * 3.4 * scale + 0.6;
        addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[i % 2 === 0 ? 0 : 2], {
          life: rand(2.1, 2.9), size: rand(1.7, 2.2), gravity: 0.075, drag: 0.986, trail: 3.4, fade: 1.1, twinkle: i % 4 === 0
        });
      }
      return;
    }

    if (r.type === 'chrysanthemum') {
      n = Math.round(66 * scale * m);
      for (i = 0; i < n; i++) {
        a = (i / n) * Math.PI * 2 + rand(-0.08, 0.08);
        sp = rand(3.6, 4.7) * scale;
        addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[i % pal.length], {
          life: rand(1.8, 2.4), size: 2.2, gravity: 0.052, drag: 0.966, trail: 2.8, twinkle: i % 5 === 0
        });
      }
      n = Math.round(38 * scale * m);
      for (i = 0; i < n; i++) {
        a = (i / n) * Math.PI * 2 + rand(-0.1, 0.1);
        sp = rand(1.6, 2.7) * scale;
        addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[3], {
          life: rand(1.4, 2.0), size: 1.9, gravity: 0.048, drag: 0.97, trail: 2.4
        });
      }
      return;
    }

    if (r.type === 'double') {
      n = Math.round(40 * scale * m);
      for (i = 0; i < n; i++) {
        a = (i / n) * Math.PI * 2;
        sp = 2.2 * scale + rand(-0.12, 0.12);
        addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[0], {
          life: rand(1.2, 1.7), size: 2.2, gravity: 0.035, drag: 0.97
        });
      }
      n = Math.round(64 * scale * m);
      for (i = 0; i < n; i++) {
        a = (i / n) * Math.PI * 2;
        sp = 4.0 * scale + rand(-0.2, 0.2);
        addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[2], {
          life: rand(1.4, 2.0), size: 2.3, gravity: 0.045, drag: 0.968, twinkle: i % 3 === 0
        });
      }
      n = Math.round(22 * scale * m);
      for (i = 0; i < n; i++) {
        a = rand(0, Math.PI * 2);
        sp = rand(0.8, 1.8) * scale;
        addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[3], {
          life: rand(0.8, 1.2), size: 1.8, gravity: 0.03, drag: 0.97
        });
      }
      return;
    }

    // 默认：牡丹型
    n = Math.round(rand(66, 90) * scale * m);
    for (i = 0; i < n; i++) {
      a = rand(0, Math.PI * 2);
      sp = Math.pow(Math.random(), 0.55) * 4.6 * scale + 0.55;
      addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[Math.floor(Math.random() * pal.length)], {
        life: rand(1.1, 1.9), size: rand(1.8, 2.6), gravity: 0.045, drag: 0.973, twinkle: Math.random() < 0.35
      });
    }
  }

  function spawnShape(r) {
    var pts = sampleShape(r.shape);
    var isWord = r.shape.length > 2;
    var size = isWord ? Math.min(W * 0.64, 300) : Math.min(W * 0.42, 182);
    var cx = clamp(r.tx, size / 2 + 18, W - size / 2 - 18);
    var cy = clamp(r.ty, size * 0.32 + 86, H * 0.52);
    var pal = r.palette;
    var m = reducedMotion ? 0.55 : 1;

    for (var i = 0; i < pts.length; i++) {
      var tx = cx + pts[i][0] * size;
      var ty = cy + pts[i][1] * size;
      var col = pal[i % 4 === 0 ? 3 : (i % 2 === 0 ? 0 : 1)];
      var x0 = cx + rand(-10, 10);
      var y0 = cy + rand(-10, 10);
      particles.push({
        shape: true,
        x: x0, y: y0, px: x0, py: y0,
        x0: x0, y0: y0, tx: tx, ty: ty,
        age: -rand(0, 0.07),
        riseDur: 0.58,
        hold: rand(0.48, 0.62),
        vx: rand(-0.28, 0.28) * m,
        vy: rand(-0.16, 0.08),
        gravity: 0.022,
        drag: 0.99,
        color: col,
        life: 2.35 + rand(0, 0.3),
        maxLife: 2.6,
        size: 2.5,
        trail: 2.0,
        twinkle: i % 5 === 0,
        phase: rand(0, 6.28),
        alpha: 0
      });
    }

    // 外圈补一圈小星点
    var ringN = Math.round(26 * m);
    for (var j = 0; j < ringN; j++) {
      var a = (j / ringN) * Math.PI * 2;
      var sp = rand(2.8, 3.9);
      addParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, pal[j % pal.length], {
        life: rand(1.0, 1.5), size: 1.9, gravity: 0.035, drag: 0.972, twinkle: j % 3 === 0
      });
    }
  }

  function updateParticle(p, dt) {
    p.px = p.x;
    p.py = p.y;
    p.age += dt / 60;

    if (p.shape) {
      var t = clamp(p.age / p.riseDur, 0, 1);
      if (t < 1) {
        var e = 1 - Math.pow(1 - t, 3);
        p.x = p.x0 + (p.tx - p.x0) * e;
        p.y = p.y0 + (p.ty - p.y0) * e;
      } else if (p.age > p.riseDur + p.hold) {
        p.vx *= Math.pow(p.drag, dt);
        p.vy = p.vy * Math.pow(p.drag, dt) + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      p.life -= dt / 60;
      var a = 1;
      if (p.age < 0) a = 0;
      else if (p.age < 0.08) a = p.age / 0.08;
      if (p.life < 0.75) a *= Math.max(0, p.life / 0.75);
      p.alpha = a;
      return p.life > 0;
    }

    p.vx *= Math.pow(p.drag, dt);
    p.vy = p.vy * Math.pow(p.drag, dt) + p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt / 60;
    p.alpha = clamp(p.life / p.fade, 0, 1);
    return p.life > 0;
  }

  function drawRocket(r) {
    var dx = r.x - r.px;
    var dy = r.y - r.py;
    ctx.strokeStyle = 'rgba(255,236,190,0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x - dx * 3.2, r.y - dy * 3.2);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,250,232,0.96)';
    ctx.beginPath();
    ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawParticle(p) {
    var a = p.alpha;
    if (a <= 0.01) return;
    if (p.twinkle) {
      a *= 0.62 + 0.38 * Math.sin(p.phase + p.age * 14);
      if (a <= 0.01) return;
    }
    var c = p.color;
    var dx = p.x - p.px;
    var dy = p.y - p.py;
    var k = p.trail || 2.2;
    var tx = p.x - dx * k;
    var ty = p.y - dy * k;
    ctx.strokeStyle = 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a.toFixed(3) + ')';
    ctx.lineWidth = p.size;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    var h = p.size * 1.15;
    ctx.fillStyle = 'rgba(' + Math.min(255, c.r + 45) + ',' + Math.min(255, c.g + 45) + ',' + Math.min(255, c.b + 45) + ',' + (a * 0.9).toFixed(3) + ')';
    ctx.fillRect(p.x - h / 2, p.y - h / 2, h, h);
  }

  function frame(now) {
    if (!running) return;
    var dtMs = Math.min(50, Math.max(4, now - lastTime));
    lastTime = now;
    var dt = dtMs / 16.667;

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    var i;
    for (i = rockets.length - 1; i >= 0; i--) {
      if (!updateRocket(rockets[i], dt)) {
        rockets.splice(i, 1);
      } else {
        drawRocket(rockets[i]);
      }
    }

    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      if (!updateParticle(p, dt)) {
        particles.splice(i, 1);
      } else {
        drawParticle(p);
      }
    }

    ctx.globalCompositeOperation = 'source-over';

    if (rockets.length || particles.length) {
      raf = requestAnimationFrame(frame);
    } else {
      running = false;
      raf = null;
      ctx.clearRect(0, 0, W, H);
    }
  }

  function launchAt(x, y, role) {
    var tx = clamp(x, 42, W - 42);
    var ty = clamp(y, 112, H * 0.62);
    var cfg = role && ROLE_FX[role];
    var pal = cfg ? cfg.palette : pick(PALETTES);
    var shapeChance = cfg ? 0.24 : 0.16;
    if (Math.random() < shapeChance) {
      var ch = cfg ? cfg.shape : pick(['福', '春', '吉', '安', '喜']);
      launch(tx, ty, { shape: ch, palette: pal, scale: 1 });
    } else {
      launch(tx, ty, {
        palette: pal,
        type: pick(['peony', 'peony', 'peony', 'ring', 'chrysanthemum', 'willow', 'double']),
        scale: rand(0.82, 1.05)
      });
    }
  }

  function roleFinale(role) {
    var cfg = (role && ROLE_FX[role]) || { shape: '福', palette: PALETTES[0] };
    var pal = cfg.palette;
    var cy = Math.max(150, H * 0.25);
    launch(W * 0.5, cy, { shape: cfg.shape, palette: pal, scale: 1.12, dur: 0.72 });
    setTimeout(function () {
      launch(W * 0.2, H * 0.31, { type: 'peony', palette: pal, scale: 0.98 });
    }, 180);
    setTimeout(function () {
      launch(W * 0.8, H * 0.29, { type: 'ring', palette: pal, scale: 0.94 });
    }, 350);
    setTimeout(function () {
      launch(W * 0.5, Math.max(130, H * 0.19), { shape: cfg.shape, palette: pal, scale: 0.86, dur: 0.64 });
    }, 880);
    setTimeout(function () {
      launch(W * 0.31, H * 0.41, { type: 'willow', palette: pal, scale: 0.88 });
    }, 1120);
    setTimeout(function () {
      launch(W * 0.69, H * 0.41, { type: 'chrysanthemum', palette: pal, scale: 0.88 });
    }, 1280);
  }

  function finale() {
    var cy = Math.max(150, H * 0.25);
    launch(W * 0.5, cy, { shape: '2027', palette: PALETTES[0], scale: 1.15, dur: 0.72 });
    setTimeout(function () {
      launch(W * 0.2, H * 0.31, { type: 'peony', palette: PALETTES[1], scale: 1 });
    }, 170);
    setTimeout(function () {
      launch(W * 0.8, H * 0.29, { type: 'ring', palette: PALETTES[2], scale: 0.95 });
    }, 340);
    setTimeout(function () {
      launch(W * 0.5, Math.max(130, H * 0.19), { shape: '福', palette: PALETTES[0], scale: 1.08, dur: 0.64 });
    }, 820);
    setTimeout(function () {
      launch(W * 0.31, H * 0.41, { type: 'willow', palette: PALETTES[3], scale: 0.92 });
    }, 1080);
    setTimeout(function () {
      launch(W * 0.69, H * 0.41, { type: 'chrysanthemum', palette: PALETTES[5], scale: 0.92 });
    }, 1240);
  }

  window.Sound = Sound;
  window.Fireworks = {
    launchAt: launchAt,
    finale: finale,
    roleFinale: roleFinale,
    resize: resize
  };
})();
