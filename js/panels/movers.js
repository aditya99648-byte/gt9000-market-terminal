/* ==========================================================================
   GT-9000 · panels/movers.js  (new in v2)
   Session leaders and laggards across the whole universe, ranked every tick.
   Bar length is relative to the biggest mover on screen, so the panel reads
   the same in a quiet session and a violent one.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var COUNT = 6;

  function ranked() {
    return GT.UNIVERSE
      .filter(function (u) { return u.sec !== 'w' && GT.feed.get(u.s); })
      .map(function (u) { return { s: u.s, n: u.n, chg: GT.feed.chg(u.s), px: GT.feed.get(u.s).price }; })
      .sort(function (a, b) { return b.chg - a.chg; });
  }

  function column(rows, scale, up) {
    if (!rows.length) return '<div class="empty">No data</div>';
    return '<table>' + rows.map(function (r) {
      var w = Math.min(100, Math.abs(r.chg) / scale * 100);
      return '<tr class="pickable" data-sym="' + r.s + '" title="' + U.esc(r.n) + '">' +
        '<td>' + r.s +
          '<span class="mv-bar ' + (up ? 'up' : 'dn') + '"><i style="width:' + w.toFixed(0) + '%"></i></span>' +
        '</td>' +
        '<td>' + U.fmtPx(r.px) + '</td>' +
        '<td class="' + U.cls(r.chg) + '">' + U.fmtPct(r.chg) + '</td></tr>';
    }).join('') + '</table>';
  }

  GT.panels.register({
    id: 'w-movers',

    mount: function () {
      var body = U.$('#moversBody');
      if (!body) return;
      body.innerHTML =
        '<div class="mv-col">' +
          '<div><div class="hgroup">Leaders</div><div id="mvUp"></div></div>' +
          '<div><div class="hgroup">Laggards</div><div id="mvDn"></div></div>' +
        '</div>';
      body.addEventListener('click', function (e) {
        var row = e.target.closest('[data-sym]');
        if (row) GT.bus.emit('cmd:chart', row.getAttribute('data-sym'));
      });
    },

    update: function () {
      var all = ranked();
      if (!all.length) return;
      var up = all.slice(0, COUNT);
      var dn = all.slice(-COUNT).reverse();
      var scale = Math.max(0.2, Math.abs(up[0].chg), Math.abs(dn[0].chg));
      var u = U.$('#mvUp'), d = U.$('#mvDn');
      if (u) u.innerHTML = column(up, scale, true);
      if (d) d.innerHTML = column(dn, scale, false);
      var stat = U.$('#moversStats');
      if (stat) {
        var breadth = all.filter(function (r) { return r.chg > 0; }).length;
        stat.textContent = breadth + ' of ' + all.length + ' up';
      }
    }
  });
}(window.GT));
