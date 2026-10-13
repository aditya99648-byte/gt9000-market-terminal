/* ==========================================================================
   GT-9000 · ui/charts.js
   Canvas drawing shared by the chart panel, the sparkline rows and the
   session timeline. Everything here is stateless: pass data in, get pixels.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;

  /* Size the backing store to the device pixel ratio once per resize, then
     work in CSS pixels for the rest of the draw. */
  function prep(canvas) {
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var dpr = window.devicePixelRatio || 1;
    var W = canvas.clientWidth || canvas.width;
    var H = canvas.clientHeight || canvas.height;
    if (W < 8 || H < 8) return null;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.font = '10px ' + U.cssVar('--mono', 'monospace');
    return { ctx: ctx, W: W, H: H };
  }

  function sparkline(canvasId, data, color) {
    var c = document.getElementById(canvasId);
    if (!c || !data || data.length < 2) return;
    var ctx = c.getContext('2d');
    if (!ctx) return;
    var w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    var mn = Math.min.apply(null, data), mx = Math.max.apply(null, data);
    var rng = (mx - mn) || 1;
    ctx.beginPath();
    data.forEach(function (v, i) {
      var x = 1 + (i / (data.length - 1)) * (w - 2);
      var y = h - 2 - ((v - mn) / rng) * (h - 4);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  /* Shared scaffolding for the big chart: price grid, session axis, scales. */
  function frame(g, lo, hi, n, labelFn) {
    var ctx = g.ctx;
    var padR = 62, padT = 12, padB = 20, padL = 8;
    var iw = g.W - padL - padR, ih = g.H - padT - padB;
    var rng = (hi - lo) || 1;
    lo -= rng * 0.08; hi += rng * 0.08; rng = hi - lo;

    var X = function (i) { return padL + (n > 1 ? (i / (n - 1)) * iw : iw / 2); };
    var Y = function (v) { return padT + (1 - (v - lo) / rng) * ih; };

    ctx.strokeStyle = 'rgba(' + U.cssVar('--glow', '57,255,106') + ',0.10)';
    ctx.fillStyle = U.cssVar('--mut', '#3f7a4d');
    ctx.lineWidth = 1;
    for (var k = 0; k <= 4; k++) {
      var v = lo + rng * k / 4, y = Y(v);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + iw, y); ctx.stroke();
      ctx.fillText(U.fmtPx(v), padL + iw + 6, y + 3);
    }
    var step = Math.max(1, Math.round(n / 6));
    for (var t = 0; t < n; t += step) {
      ctx.fillText(labelFn ? labelFn(t, n) : String(t), X(t) - 8, g.H - 6);
    }
    return { X: X, Y: Y, padL: padL, padR: padR, padT: padT, padB: padB, iw: iw, ih: ih, lo: lo, hi: hi };
  }

  function drawLine(g, f, closes, opts) {
    var ctx = g.ctx;
    var accent = opts.accent, glow = opts.glow;
    var n = closes.length;

    var grad = ctx.createLinearGradient(0, f.padT, 0, f.padT + f.ih);
    grad.addColorStop(0, 'rgba(' + glow + ',0.28)');
    grad.addColorStop(1, 'rgba(' + glow + ',0)');
    ctx.beginPath();
    ctx.moveTo(f.X(0), f.Y(closes[0]));
    for (var i = 1; i < n; i++) ctx.lineTo(f.X(i), f.Y(closes[i]));
    ctx.lineTo(f.X(n - 1), f.padT + f.ih);
    ctx.lineTo(f.X(0), f.padT + f.ih);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(f.X(0), f.Y(closes[0]));
    for (var j = 1; j < n; j++) ctx.lineTo(f.X(j), f.Y(closes[j]));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 6;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  function drawCandles(g, f, bars, opts) {
    var ctx = g.ctx;
    var n = bars.length;
    var slot = f.iw / Math.max(1, n);
    var bw = Math.max(1.5, Math.min(9, slot * 0.62));
    bars.forEach(function (b, i) {
      var x = f.X(i);
      var up = b.c >= b.o;
      var col = up ? opts.accent : opts.down;
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, f.Y(b.h));
      ctx.lineTo(x, f.Y(b.l));
      ctx.stroke();
      var yo = f.Y(b.o), yc = f.Y(b.c);
      var top = Math.min(yo, yc);
      var hgt = Math.max(1, Math.abs(yc - yo));
      if (up) ctx.fillRect(x - bw / 2, top, bw, hgt);
      else { ctx.globalAlpha = 0.85; ctx.fillRect(x - bw / 2, top, bw, hgt); ctx.globalAlpha = 1; }
    });
  }

  function drawOverlay(g, f, series, color, dash) {
    var ctx = g.ctx;
    ctx.setLineDash(dash || [3, 3]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    var started = false;
    series.forEach(function (v, i) {
      if (v === null || v === undefined) return;
      if (!started) { ctx.moveTo(f.X(i), f.Y(v)); started = true; }
      else ctx.lineTo(f.X(i), f.Y(v));
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /* Dashed last-price rule plus the tag box on the right gutter. */
  function drawLastTag(g, f, price, up) {
    var ctx = g.ctx;
    var y = f.Y(price);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(f.padL, y); ctx.lineTo(f.padL + f.iw, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = up ? U.cssVar('--grn', '#39ff6a') : U.cssVar('--red', '#ff4444');
    ctx.fillRect(f.padL + f.iw + 2, y - 8, f.padR - 4, 16);
    ctx.fillStyle = U.cssVar('--bg', '#040604');
    ctx.fillText(U.fmtPx(price), f.padL + f.iw + 6, y + 3);
  }

  function drawCrosshair(g, f, x) {
    var ctx = g.ctx;
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, f.padT); ctx.lineTo(x, f.padT + f.ih); ctx.stroke();
    ctx.setLineDash([]);
  }

  GT.charts = {
    prep: prep, frame: frame, sparkline: sparkline,
    drawLine: drawLine, drawCandles: drawCandles, drawOverlay: drawOverlay,
    drawLastTag: drawLastTag, drawCrosshair: drawCrosshair
  };
}(window.GT));
