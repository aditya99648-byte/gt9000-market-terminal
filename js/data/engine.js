/* ==========================================================================
   GT-9000 · data/engine.js
   The price source behind every panel. Two adapters share one state shape:

     DEMO  seeded random walk, deterministic per symbol, 1.5 s steps
     LIVE  Stooq free CSV quotes, polled every 15 s, applied over the walk

   Per symbol the engine keeps a rolling close series (for sparklines) and a
   rolling OHLC bar series (for the candle chart). Failures are silent by
   design: three bad polls and LIVE stands down to DEMO.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var HIST = 120;          /* closes kept per symbol */
  var BARS = 80;           /* OHLC bars kept per symbol */
  var TICKS_PER_BAR = 6;   /* ~9 s of demo time per bar */
  var STEP_MS = 1500;

  var state = {};
  var mode = 'demo';
  var liveFails = 0;
  var liveTimer = null;
  var demoTimer = null;
  var tickCount = 0;
  var paused = false;

  /* ---- seeding ---------------------------------------------------------- */
  function seed(u) {
    var rnd = U.mulberry32(U.hashStr(u.s));
    var p = u.base, hist = [], bars = [];
    for (var i = 0; i < HIST; i++) {
      p *= 1 + (rnd() - 0.5) * u.vol;
      hist.push(p);
    }
    for (var b = 0; b < BARS; b++) {
      var o = hist[hist.length - BARS + b - 1] || hist[0];
      var c = hist[hist.length - BARS + b];
      var wick = Math.abs(c) * u.vol * 0.5 * rnd();
      bars.push({ o: o, h: Math.max(o, c) + wick, l: Math.min(o, c) - wick, c: c });
    }
    state[u.s] = {
      meta: u,
      price: hist[hist.length - 1],
      prev: hist[hist.length - 2],
      open: bars[bars.length - 1].o,
      hist: hist,
      bars: bars
    };
  }
  GT.UNIVERSE.forEach(seed);

  /* Unknown tickers get a synthetic feed so the watchlist never dead-ends. */
  function ensureSymbol(sym) {
    if (state[sym]) return state[sym];
    var u = { s: sym, n: sym, sec: 'w', base: 20 + (U.hashStr(sym) % 480), vol: 0.02, stooq: null };
    GT.UNIVERSE.push(u);
    seed(u);
    GT.bus.emit('symbols', sym);
    return state[sym];
  }

  /* ---- price application ------------------------------------------------ */
  function applyPrice(sym, price) {
    var st = state[sym];
    if (!st || !isFinite(price) || price <= 0) return;
    st.price = price;
    st.hist.push(price);
    if (st.hist.length > HIST) st.hist.shift();
    var bar = st.bars[st.bars.length - 1];
    bar.c = price;
    if (price > bar.h) bar.h = price;
    if (price < bar.l) bar.l = price;
  }
  function rollBar(sym) {
    var st = state[sym];
    var last = st.bars[st.bars.length - 1];
    st.bars.push({ o: last.c, h: last.c, l: last.c, c: last.c });
    if (st.bars.length > BARS) st.bars.shift();
  }

  function demoStep() {
    if (paused) return;
    tickCount++;
    var roll = tickCount % TICKS_PER_BAR === 0;
    GT.UNIVERSE.forEach(function (u) {
      var st = state[u.s];
      if (!st) return;
      if (mode === 'demo') applyPrice(u.s, st.price * (1 + (Math.random() - 0.5) * u.vol * 0.22));
      if (roll) rollBar(u.s);
    });
    GT.bus.emit('tick');
  }

  /* ---- live adapter ----------------------------------------------------- */
  var S2U = {};
  GT.UNIVERSE.forEach(function (u) { if (u.stooq) S2U[u.stooq] = u; });

  function quoteURL(codes) {
    return 'https://stooq.com/q/l/?s=' + encodeURIComponent(codes) + '&f=sd2t2ohlcv&h&e=csv';
  }

  function pollLive() {
    if (mode !== 'live' || paused) return;
    var codes = Object.keys(S2U).join(',');
    fetch(quoteURL(codes), { cache: 'no-store' })
      .then(function (res) { return res.text(); })
      .then(function (txt) {
        var hits = 0;
        txt.trim().split(/\r?\n/).slice(1).forEach(function (line) {
          var c = line.split(',');
          var u = S2U[(c[0] || '').trim().toLowerCase()];
          if (!u) return;
          var open = parseFloat(c[3]), close = parseFloat(c[6]);
          if (!isFinite(close) || close <= 0) return;
          if (isFinite(open) && open > 0) { state[u.s].prev = open; state[u.s].open = open; }
          applyPrice(u.s, close);
          hits++;
        });
        liveFails = hits > 0 ? 0 : liveFails + 1;
        GT.bus.emit('tick');
      })
      .catch(function () { liveFails++; })
      .finally(function () {
        if (liveFails >= 3 && mode === 'live') {
          setMode('demo');
          GT.ui.flashStatus('Live feed unreachable — back on the demo adapter');
        }
      });
  }

  function setMode(m) {
    mode = m === 'live' ? 'live' : 'demo';
    if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
    if (mode === 'live') {
      liveFails = 0;
      GT.badges.unlock('live');
      pollLive();
      liveTimer = setInterval(pollLive, 15000);
      GT.ui.setStatus('Live adapter attached — polling Stooq every 15s');
    } else {
      GT.ui.setStatus('Demo adapter attached — seeded random walk');
    }
    GT.bus.emit('mode', mode);
  }

  /* One quiet probe at boot: if the endpoint answers, upgrade to live. */
  function probeLive() {
    if (!navigator.onLine) return;
    fetch(quoteURL('aapl.us'), { cache: 'no-store' })
      .then(function (r) { if (r.ok && mode === 'demo') setMode('live'); })
      .catch(function () {});
  }

  /* A backgrounded tab does not need to burn CPU on a toy terminal. */
  document.addEventListener('visibilitychange', function () {
    paused = document.hidden;
    if (!paused) GT.bus.emit('tick');
  });

  function start() {
    if (demoTimer) return;
    demoTimer = setInterval(demoStep, STEP_MS);
  }

  function chg(sym) {
    var st = state[sym];
    if (!st || !st.prev) return 0;
    return (st.price / st.prev - 1) * 100;
  }

  GT.feed = {
    state: state,
    start: start,
    setMode: setMode,
    probeLive: probeLive,
    ensureSymbol: ensureSymbol,
    chg: chg,
    get: function (sym) { return state[sym]; },
    mode: function () { return mode; },
    bySector: function (sec) {
      return GT.UNIVERSE.filter(function (u) { return u.sec === sec; });
    }
  };
}(window.GT));
