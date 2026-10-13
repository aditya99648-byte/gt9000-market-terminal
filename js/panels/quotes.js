/* ==========================================================================
   GT-9000 · panels/quotes.js
   One table implementation shared by metals, FX and crypto — the three panels
   differ only in which sector they draw from and what their header stat says.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;

  function makePanel(cfg) {
    var list = [];
    GT.panels.register({
      id: cfg.id,

      mount: function () {
        list = GT.feed.bySector(cfg.sector);
        var body = U.$(cfg.body);
        if (!body) return;
        var h = '<table><tr><th>Symbol</th><th>Last</th><th>Chg%</th><th>Trend</th></tr>';
        list.forEach(function (u) {
          var k = U.safeId(u.s);
          h += '<tr class="pickable" data-sym="' + u.s + '" title="' + U.esc(u.n) + '">' +
               '<td>' + u.s + '</td>' +
               '<td id="' + cfg.pfx + 'p-' + k + '">--</td>' +
               '<td id="' + cfg.pfx + 'c-' + k + '">--</td>' +
               '<td><canvas id="' + cfg.pfx + 's-' + k + '" width="72" height="20"></canvas></td></tr>';
        });
        body.innerHTML = h + '</table>';
        body.addEventListener('click', function (e) {
          var row = e.target.closest('[data-sym]');
          if (row) GT.bus.emit('cmd:chart', row.getAttribute('data-sym'));
        });
      },

      update: function () {
        list.forEach(function (u) {
          var st = GT.feed.get(u.s);
          if (!st) return;
          var k = U.safeId(u.s);
          var chg = GT.feed.chg(u.s);
          var p = document.getElementById(cfg.pfx + 'p-' + k);
          var c = document.getElementById(cfg.pfx + 'c-' + k);
          if (p) p.textContent = U.fmtPx(st.price);
          if (c) { c.textContent = U.fmtPct(chg); c.className = U.cls(chg); }
          GT.charts.sparkline(cfg.pfx + 's-' + k, st.hist.slice(-40),
            chg >= 0 ? U.cssVar('--grn', '#39ff6a') : U.cssVar('--red', '#ff4444'));
        });
        var stat = U.$(cfg.stat);
        if (stat && cfg.summary) stat.textContent = cfg.summary();
      }
    });
  }

  makePanel({
    id: 'w-metals', sector: 'met', body: '#metalsBody', pfx: 'm', stat: '#metStats',
    summary: function () {
      var g = GT.feed.get('XAU');
      return g ? 'Gold ' + U.fmtPx(g.price) + ' ' + U.fmtPct(GT.feed.chg('XAU')) : '';
    }
  });

  makePanel({
    id: 'w-fx', sector: 'fx', body: '#fxBody', pfx: 'f', stat: '#fxStats',
    summary: function () {
      /* Rough dollar proxy — this is a monitoring toy, not an index licence. */
      var e = GT.feed.get('EURUSD');
      return e ? 'Dollar proxy ' + (100 - (e.price - 1.1) * 50).toFixed(2) : '';
    }
  });

  makePanel({
    id: 'w-crypto', sector: 'cry', body: '#cryBody', pfx: 'k', stat: '#cryStats',
    summary: function () {
      var b = GT.feed.get('BTC');
      return b ? 'BTC ' + U.fmtPx(b.price) + ' ' + U.fmtPct(GT.feed.chg('BTC')) : '';
    }
  });
}(window.GT));
