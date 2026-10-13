/* ==========================================================================
   GT-9000 · panels/chart.js
   The main chart. Any symbol in the universe, line or candles, an optional
   moving average, three window lengths, and a crosshair that reads the bar
   under the pointer. Other panels drive it by emitting cmd:chart.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var view = { sym: 'AAPL', style: 'line', bars: 60, ma: true };
  var hover = -1;
  var canvas, tip;

  function symbolOptions() {
    return GT.UNIVERSE.map(function (u) {
      return '<option value="' + u.s + '">' + u.s + ' · ' + U.esc(u.n) + '</option>';
    }).join('');
  }

  function setSymbol(sym) {
    sym = (sym || '').toUpperCase();
    if (!sym || !GT.feed.get(sym)) { GT.ui.flashStatus('No such symbol: ' + sym); return; }
    view.sym = sym;
    var sel = U.$('#chartSym');
    if (sel) sel.value = sym;
    var title = U.$('#chartTitle');
    if (title) title.textContent = '◈ ' + sym;
    draw();
  }

  function setStyle(style) {
    if (style !== 'line' && style !== 'candle') return;
    view.style = style;
    if (style === 'candle') GT.badges.unlock('candles');
    U.$$('#chartStyle .abtn').forEach(function (b) {
      b.classList.toggle('on', b.dataset.style === style);
    });
    draw();
  }

  function draw() {
    if (!canvas) return;
    var st = GT.feed.get(view.sym);
    if (!st) return;
    var g = GT.charts.prep(canvas);
    if (!g) return;

    var bars = st.bars.slice(-view.bars);
    var closes = bars.map(function (b) { return b.c; });
    closes[closes.length - 1] = st.price;
    bars[bars.length - 1] = Object.assign({}, bars[bars.length - 1], { c: st.price });

    var lo = Math.min.apply(null, bars.map(function (b) { return b.l; }));
    var hi = Math.max.apply(null, bars.map(function (b) { return b.h; }));
    if (view.style === 'line') {
      lo = Math.min.apply(null, closes);
      hi = Math.max.apply(null, closes);
    }

    var f = GT.charts.frame(g, lo, hi, bars.length, function (i, n) { return 'T-' + (n - 1 - i); });
    var accent = U.cssVar('--grn', '#39ff6a');
    var glow = U.cssVar('--glow', '57,255,106');
    var down = U.cssVar('--red', '#ff4444');

    if (view.ma) {
      GT.charts.drawOverlay(g, f, U.sma(closes, Math.min(20, Math.max(3, Math.round(bars.length / 3)))),
        U.cssVar('--amber', '#ffb000'));
    }
    if (view.style === 'candle') GT.charts.drawCandles(g, f, bars, { accent: accent, down: down });
    else GT.charts.drawLine(g, f, closes, { accent: accent, glow: glow });

    var chg = GT.feed.chg(view.sym);
    GT.charts.drawLastTag(g, f, st.price, chg >= 0);
    if (hover >= 0 && hover < bars.length) GT.charts.drawCrosshair(g, f, f.X(hover));

    var head = U.$('#chartStats');
    if (head) {
      var maSeries = U.sma(closes, 20);
      var maVal = maSeries[maSeries.length - 1];
      head.textContent = U.fmtPx(st.price) + '  ' + U.fmtPct(chg) + (maVal ? '  MA ' + U.fmtPx(maVal) : '');
      head.style.color = chg >= 0 ? 'var(--grn)' : 'var(--red)';
    }
    positionTip(f, bars);
  }

  function positionTip(f, bars) {
    if (!tip) return;
    if (hover < 0 || hover >= bars.length) { tip.style.display = 'none'; return; }
    var b = bars[hover];
    tip.style.display = 'block';
    tip.textContent =
      'T-' + (bars.length - 1 - hover) + '\n' +
      'O ' + U.fmtPx(b.o) + '  H ' + U.fmtPx(b.h) + '\n' +
      'L ' + U.fmtPx(b.l) + '  C ' + U.fmtPx(b.c);
    var x = f.X(hover);
    var w = canvas.clientWidth;
    tip.style.left = (x > w - 120 ? x - 108 : x + 10) + 'px';
    tip.style.top = (f.padT + 6) + 'px';
  }

  GT.panels.register({
    id: 'w-chart',

    mount: function () {
      var bar = U.$('#chartTools');
      if (bar) {
        bar.innerHTML =
          '<select class="aform" id="chartSym" aria-label="Chart symbol">' + symbolOptions() + '</select>' +
          '<span class="seg" id="chartStyle">' +
            '<button class="abtn on" data-style="line" type="button">Line</button>' +
            '<button class="abtn" data-style="candle" type="button">Candles</button>' +
          '</span>' +
          '<span class="seg" id="chartRange">' +
            '<button class="abtn" data-bars="30" type="button">30</button>' +
            '<button class="abtn on" data-bars="60" type="button">60</button>' +
            '<button class="abtn" data-bars="80" type="button">80</button>' +
          '</span>' +
          '<button class="abtn on" id="chartMA" type="button">MA</button>';
      }
      canvas = U.$('#chartCanvas');
      tip = U.$('#chartTip');

      var sel = U.$('#chartSym');
      if (sel) sel.addEventListener('change', function () { setSymbol(sel.value); });

      var styleWrap = U.$('#chartStyle');
      if (styleWrap) styleWrap.addEventListener('click', function (e) {
        var b = e.target.closest('[data-style]');
        if (b) setStyle(b.dataset.style);
      });

      var rangeWrap = U.$('#chartRange');
      if (rangeWrap) rangeWrap.addEventListener('click', function (e) {
        var b = e.target.closest('[data-bars]');
        if (!b) return;
        view.bars = parseInt(b.dataset.bars, 10);
        U.$$('#chartRange .abtn').forEach(function (x) { x.classList.toggle('on', x === b); });
        draw();
      });

      var maBtn = U.$('#chartMA');
      if (maBtn) maBtn.addEventListener('click', function () {
        view.ma = !view.ma;
        maBtn.classList.toggle('on', view.ma);
        draw();
      });

      if (canvas) {
        canvas.addEventListener('pointermove', function (e) {
          var r = canvas.getBoundingClientRect();
          var padL = 8, padR = 62;
          var iw = r.width - padL - padR;
          var n = Math.min(view.bars, (GT.feed.get(view.sym) || { bars: [] }).bars.length);
          if (n < 2 || iw <= 0) return;
          var rel = (e.clientX - r.left - padL) / iw;
          hover = rel < 0 || rel > 1 ? -1 : Math.round(rel * (n - 1));
          draw();
        });
        canvas.addEventListener('pointerleave', function () { hover = -1; draw(); });
      }

      GT.bus.on('cmd:chart', setSymbol);
      GT.bus.on('cmd:style', setStyle);
      GT.bus.on('theme', draw);
      GT.bus.on('symbols', function () {
        var s = U.$('#chartSym');
        if (s) { s.innerHTML = symbolOptions(); s.value = view.sym; }
      });

      setSymbol(view.sym);
    },

    update: draw,
    resize: draw
  });
}(window.GT));
