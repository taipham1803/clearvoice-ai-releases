/* ClearVoice AI — site behaviour. Vanilla JS, no trackers, no dependencies. */
(function () {
  'use strict';
  document.documentElement.classList.remove('no-js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Reveal on scroll ---------- */
  var els = document.querySelectorAll('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Screenshot fallbacks: remove images that fail to load ---------- */
  document.querySelectorAll('.shot img').forEach(function (img) {
    var drop = function () { img.remove(); };
    if (img.complete && img.naturalWidth === 0) drop();
    else img.addEventListener('error', drop);
  });

  /* ---------- Helpers ---------- */
  function cssVar(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function fitCanvas(c) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = c.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return dpr;
  }
  // Deterministic pseudo-noise so frames are smooth-ish
  function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
  // Speech-like envelope: syllable bumps that drift over time
  function voice(x, t) {
    var e = 0;
    for (var k = 0; k < 6; k++) {
      var c = ((k * 0.19 + t * 0.045) % 1.15) - 0.07;
      var w = 0.035 + 0.02 * hash(k + 3);
      e += (0.45 + 0.55 * hash(k + 11)) * Math.exp(-Math.pow((x - c) / w, 2));
    }
    return Math.min(1, e) * (0.75 + 0.25 * Math.sin(x * 90 + t * 6));
  }
  function noise(i, frame) { return 0.18 + 0.32 * hash(i * 1.37 + Math.floor(frame / 3) * 7.13); }

  /* ---------- Hero: video with canvas fallback ---------- */
  var device = document.getElementById('heroDevice');
  var video = document.getElementById('heroVideo');
  var heroCanvas = document.getElementById('heroCanvas');
  var heroDb = document.getElementById('heroDb');
  var heroStarted = false;

  function startHeroCanvas() {
    if (heroStarted || !heroCanvas) return;
    heroStarted = true;
    device.classList.add('fallback');
    if (video) { try { video.pause(); } catch (e) {} video.setAttribute('aria-hidden', 'true'); }
    var ctx = heroCanvas.getContext('2d');
    var acc = '#2EE6C5', ind = '#6C7BFF';
    var frame = 0, t0 = performance.now();

    function draw(now) {
      var dpr = fitCanvas(heroCanvas);
      var W = heroCanvas.width, H = heroCanvas.height;
      var time = (now - t0) / 1000;
      // Morph cycle: 2s noisy, 2.4s transition, 2.6s clean, 1s back
      var cyc = time % 8, m;
      if (cyc < 2) m = 0; else if (cyc < 4.4) m = (cyc - 2) / 2.4; else if (cyc < 7) m = 1; else m = 1 - (cyc - 7);
      m = m * m * (3 - 2 * m); // smoothstep
      if (reduce) m = -1;      // static: left noisy -> right clean

      ctx.fillStyle = '#070A0E'; ctx.fillRect(0, 0, W, H);
      // grid
      ctx.strokeStyle = 'rgba(46,230,197,0.06)'; ctx.lineWidth = 1;
      var g = 22 * dpr;
      for (var gx = 0; gx < W; gx += g) { ctx.beginPath(); ctx.moveTo(gx + .5, 0); ctx.lineTo(gx + .5, H); ctx.stroke(); }
      for (var gy = 0; gy < H; gy += g) { ctx.beginPath(); ctx.moveTo(0, gy + .5); ctx.lineTo(W, gy + .5); ctx.stroke(); }

      // header text
      var pad = 22 * dpr;
      ctx.fillStyle = '#E8EEF5'; ctx.font = '600 ' + (17 * dpr) + 'px -apple-system,BlinkMacSystemFont,sans-serif';
      ctx.fillText('Interview_take3', pad, 82 * dpr);
      ctx.fillStyle = '#8A96A8'; ctx.font = '500 ' + (11 * dpr) + 'px ui-monospace,Menlo,monospace';
      var mm = reduce ? 1 : m;
      ctx.fillText(mm > 0.5 ? 'CLEANED · STUDIO VOICE' : 'ORIGINAL · 48 kHz', pad, 102 * dpr);

      // waveform bars
      var top = H * 0.30, mid = H * 0.44, amp = H * 0.12;
      var n = 46, bw = (W - pad * 2) / n;
      for (var i = 0; i < n; i++) {
        var x = i / n;
        var local = m < 0 ? Math.min(1, Math.max(0, (x - 0.35) / 0.3)) : m;
        var v = voice(x, reduce ? 0 : time) * 0.9;
        var nz = noise(i, reduce ? 0 : frame);
        var a = Math.min(1, v + (1 - local) * nz);
        var h = Math.max(2 * dpr, a * amp);
        ctx.fillStyle = local > 0.5 ? acc : 'rgba(138,150,168,' + (0.55 + 0.4 * (1 - local)) + ')';
        if (local > 0 && local < 1) ctx.globalAlpha = 0.6 + 0.4 * Math.abs(local - 0.5) * 2;
        var bx = pad + i * bw + bw * 0.2;
        roundRect(ctx, bx, mid - h, bw * 0.6, h * 2, Math.min(bw * 0.3, 3 * dpr));
        ctx.globalAlpha = 1;
      }
      // scan line during transition
      if (m > 0.02 && m < 0.98) {
        var sx = pad + (W - pad * 2) * m;
        var grad = ctx.createLinearGradient(sx - 30 * dpr, 0, sx, 0);
        grad.addColorStop(0, 'rgba(46,230,197,0)'); grad.addColorStop(1, 'rgba(46,230,197,0.25)');
        ctx.fillStyle = grad; ctx.fillRect(sx - 30 * dpr, mid - amp * 1.4, 30 * dpr, amp * 2.8);
        ctx.fillStyle = acc; ctx.fillRect(sx, mid - amp * 1.4, 1.5 * dpr, amp * 2.8);
      }

      // spectrum-ish oscilloscope line
      var sy = H * 0.66;
      ctx.beginPath(); ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = ind;
      for (var px = 0; px <= 120; px++) {
        var xx = px / 120, lm = m < 0 ? Math.min(1, Math.max(0, (xx - 0.35) / 0.3)) : m;
        var yv = Math.sin(xx * 26 + time * 3) * voice(xx, time) * 0.8 + (1 - lm) * (hash(px + frame * 0.5) - 0.5) * 1.2;
        var X = pad + xx * (W - pad * 2), Y = sy + yv * 26 * dpr;
        if (px === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
      ctx.stroke();

      // preset pills
      var labels = ['Gentle', 'Recommended', 'Strong'], py = H * 0.78, pw = (W - pad * 2 - 12 * dpr) / 3;
      ctx.font = '600 ' + (11 * dpr) + 'px -apple-system,BlinkMacSystemFont,sans-serif';
      for (var p = 0; p < 3; p++) {
        var on = p === 1, lx = pad + p * (pw + 6 * dpr);
        ctx.fillStyle = on ? 'rgba(46,230,197,0.16)' : '#121821';
        roundRect(ctx, lx, py, pw, 30 * dpr, 12 * dpr);
        ctx.strokeStyle = on ? acc : 'rgba(232,238,245,0.1)'; ctx.lineWidth = 1 * dpr; ctx.stroke();
        ctx.fillStyle = on ? acc : '#8A96A8'; ctx.textAlign = 'center';
        ctx.fillText(labels[p], lx + pw / 2, py + 19 * dpr); ctx.textAlign = 'left';
      }
      // export button
      var by = H * 0.86;
      ctx.fillStyle = acc; roundRect(ctx, pad, by, W - pad * 2, 40 * dpr, 20 * dpr);
      ctx.fillStyle = '#04221C'; ctx.font = '700 ' + (13 * dpr) + 'px -apple-system,BlinkMacSystemFont,sans-serif';
      ctx.textAlign = 'center'; ctx.fillText(mm > 0.5 ? 'Export' : 'Clean', W / 2, by + 25 * dpr); ctx.textAlign = 'left';

      if (heroDb) heroDb.textContent = '−' + (mm * 18.4).toFixed(1) + ' dB';
      frame++;
      if (!reduce) requestAnimationFrame(draw);
    }
    if (reduce) {
      var redraw = function () { draw(performance.now()); };
      requestAnimationFrame(redraw);
      if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(heroCanvas);
      else window.addEventListener('resize', redraw);
    }
    else requestAnimationFrame(draw);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
  }

  if (video) {
    video.addEventListener('error', startHeroCanvas);
    if (video.error || video.networkState === 3 /* NETWORK_NO_SOURCE */) startHeroCanvas();
    // Confirm the file actually exists (covers browsers that don't preload)
    if (window.fetch && location.protocol !== 'file:') {
      fetch(video.currentSrc || video.getAttribute('src'), { method: 'HEAD' })
        .then(function (r) { if (!r.ok) startHeroCanvas(); })
        .catch(function () { /* network issue: rely on the media error event */ });
    }
    if (reduce) { try { video.removeAttribute('autoplay'); video.pause(); } catch (e) {} }
  } else {
    startHeroCanvas();
  }

  /* ---------- Before / after demo ---------- */
  var box = document.getElementById('demoBox');
  if (box) {
    var aN = document.getElementById('aNoisy'), aC = document.getElementById('aClean');
    var btn = document.getElementById('demoPlay'), segN = document.getElementById('segNoisy'), segC = document.getElementById('segClean');
    var icoPlay = document.getElementById('icoPlay'), icoPause = document.getElementById('icoPause');
    var nowEl = document.getElementById('demoNow'), timeEl = document.getElementById('demoTime');
    var scope = document.getElementById('demoScope'), sctx = scope.getContext('2d');
    var clean = false, playing = false, missing = false;

    function markMissing() {
      if (missing) return; missing = true;
      box.classList.add('no-audio');
      try { aN.pause(); aC.pause(); } catch (e) {}
    }
    [aN, aC].forEach(function (a) {
      a.addEventListener('error', markMissing);
      if (a.error || a.networkState === 3) markMissing();
    });
    if (window.fetch && location.protocol !== 'file:') {
      Promise.all([aN, aC].map(function (a) { return fetch(a.getAttribute('src'), { method: 'HEAD' }); }))
        .then(function (rs) { if (rs.some(function (r) { return !r.ok; })) markMissing(); })
        .catch(function () {});
    }

    function active() { return clean ? aC : aN; }
    function idle() { return clean ? aN : aC; }
    function setIcons() {
      icoPlay.hidden = playing; icoPause.hidden = !playing;
      btn.setAttribute('aria-label', playing ? 'Pause sample' : 'Play sample');
    }
    function setMode(c) {
      if (c === clean) return;
      var from = active(); clean = c; var to = active();
      segN.setAttribute('aria-pressed', String(!clean)); segC.setAttribute('aria-pressed', String(clean));
      nowEl.textContent = clean ? 'ClearVoice' : 'Original';
      nowEl.className = clean ? 'on' : '';
      try { to.currentTime = from.currentTime; } catch (e) {}
      if (playing) { from.pause(); to.play().catch(function () {}); }
    }
    btn.addEventListener('click', function () {
      if (missing) return;
      if (playing) { active().pause(); playing = false; }
      else {
        idle().pause();
        active().play().then(function () { playing = true; setIcons(); }).catch(markMissing);
      }
      setIcons();
    });
    segN.addEventListener('click', function () { setMode(false); });
    segC.addEventListener('click', function () { setMode(true); });
    box.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'BUTTON' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        setMode(e.key === 'ArrowRight'); (clean ? segC : segN).focus();
      }
    });
    [aN, aC].forEach(function (a) {
      a.addEventListener('timeupdate', function () {
        if (a !== active()) return;
        var s = Math.floor(a.currentTime); timeEl.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
      });
      a.addEventListener('pause', function () { if (a === active() && !a.seeking) { playing = !a.paused; setIcons(); } });
    });

    // Scope visual (stylised; shows noisy vs clean character)
    var sf = 0, level = 0, visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(scope);
    }
    function drawScope(now) {
      if (visible || reduce) {
        var dpr = fitCanvas(scope), W = scope.width, H = scope.height, t = now / 1000;
        var target = (playing || missing) ? 1 : 0.35;
        level += (target - level) * 0.08;
        var showClean = missing ? ((t % 6) > 3) : clean;
        sctx.clearRect(0, 0, W, H);
        sctx.strokeStyle = cssVar('--line', 'rgba(232,238,245,.09)'); sctx.lineWidth = 1;
        for (var gx = 0; gx < W; gx += 32 * dpr) { sctx.beginPath(); sctx.moveTo(gx + .5, 0); sctx.lineTo(gx + .5, H); sctx.stroke(); }
        sctx.beginPath(); sctx.moveTo(0, H / 2 + .5); sctx.lineTo(W, H / 2 + .5); sctx.stroke();
        var n = Math.floor(W / (5 * dpr));
        var accC = cssVar('--acc', '#2EE6C5'), mutC = cssVar('--mut', '#8A96A8');
        for (var i = 0; i < n; i++) {
          var x = i / n;
          var v = voice(x, reduce ? 0 : t) * 0.85;
          var nz = showClean ? 0.02 : noise(i, reduce ? 0 : sf) * 0.9;
          var a = Math.min(1, (v + nz) * level);
          var h = Math.max(1 * dpr, a * H * 0.42);
          sctx.fillStyle = showClean ? accC : mutC;
          sctx.globalAlpha = showClean ? 0.95 : 0.7;
          sctx.fillRect(i * 5 * dpr, H / 2 - h, 3 * dpr, h * 2);
        }
        sctx.globalAlpha = 1; sf++;
      }
      if (!reduce) requestAnimationFrame(drawScope);
    }
    if (reduce) {
      level = 1;
      var rs = function () { drawScope(performance.now()); };
      requestAnimationFrame(rs);
      if ('ResizeObserver' in window) new ResizeObserver(rs).observe(scope);
    } else requestAnimationFrame(drawScope);
  }
})();
