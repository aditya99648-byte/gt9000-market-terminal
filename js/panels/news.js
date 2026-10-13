/* ==========================================================================
   GT-9000 · panels/news.js  (new in v2)
   A synthetic wire. Headlines are generated from whatever the feed is
   actually doing, so the panel stays consistent with the board and keeps
   working with no network. Nothing here is real reporting.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var MAX = 14;
  var EVERY_MS = 12000;
  var items = [];
  var timer = null;

  var RISE = [
    '{n} extends gains, up {p} on the session',
    'Buyers step into {n} — {p} and holding the high',
    '{n} breaks its intraday range, {p}',
    'Desk flow turns positive in {n}, {p}'
  ];
  var FALL = [
    '{n} slips {p} as sellers press the low',
    'Pressure builds on {n}, {p} on the session',
    '{n} gives back earlier gains, {p}',
    'Profit taking hits {n}, {p}'
  ];
  var MACRO = [
    'Session overlap approaching — liquidity expected to thicken',
    'Volatility gauge steady; breadth doing the talking',
    'Metals quiet while the dollar proxy drifts',
    'Crypto desks report thin books into the roll',
    'Index futures track the cash open with no surprises'
  ];

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function stamp() {
    var d = new Date();
    return U.pad2(d.getHours()) + ':' + U.pad2(d.getMinutes()) + ':' + U.pad2(d.getSeconds());
  }

  function compose() {
    var pool = GT.UNIVERSE.filter(function (u) { return u.sec !== 'w' && GT.feed.get(u.s); });
    if (!pool.length) return null;
    /* Three in four headlines follow a real mover; the rest are colour. */
    if (Math.random() < 0.75) {
      var ranked = pool.map(function (u) { return { u: u, chg: GT.feed.chg(u.s) }; })
                       .sort(function (a, b) { return Math.abs(b.chg) - Math.abs(a.chg); })
                       .slice(0, 8);
      var hit = pick(ranked);
      var tpl = hit.chg >= 0 ? pick(RISE) : pick(FALL);
      return {
        t: stamp(),
        kind: hit.chg >= 0 ? 'hot' : 'bad',
        text: tpl.replace('{n}', hit.u.n).replace('{p}', U.fmtPct(hit.chg)),
        sym: hit.u.s
      };
    }
    return { t: stamp(), kind: '', text: pick(MACRO), sym: '' };
  }

  function render() {
    var body = U.$('#newsBody');
    if (!body) return;
    if (!items.length) {
      body.innerHTML = '<div class="empty">Wire is quiet. Headlines start arriving shortly.</div>';
      return;
    }
    body.innerHTML = items.map(function (n) {
      return '<div class="nitem ' + n.kind + '"' + (n.sym ? ' data-sym="' + n.sym + '"' : '') + '>' +
        '<div class="nt">' + n.t + (n.sym ? ' · ' + U.esc(n.sym) : '') + '</div>' +
        '<div class="nh">' + U.esc(n.text) + '</div></div>';
    }).join('');
    var stat = U.$('#newsStats');
    if (stat) stat.textContent = items.length + ' headlines';
  }

  function push() {
    var n = compose();
    if (!n) return;
    items.unshift(n);
    items = items.slice(0, MAX);
    render();
  }

  GT.panels.register({
    id: 'w-news',

    mount: function () {
      var body = U.$('#newsBody');
      if (body) body.addEventListener('click', function (e) {
        var it = e.target.closest('[data-sym]');
        if (it) GT.bus.emit('cmd:chart', it.getAttribute('data-sym'));
      });
      render();
      setTimeout(function () { push(); push(); push(); }, 1200);
      timer = setInterval(push, EVERY_MS);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) { clearInterval(timer); timer = null; }
        else if (!timer) timer = setInterval(push, EVERY_MS);
      });
    }
  });
}(window.GT));
