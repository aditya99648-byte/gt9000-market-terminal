/* ==========================================================================
   GT-9000 · panels/indices.js
   Eight headline indices with an advance/decline tally in the header.
   Rows are clickable: picking one loads it into the chart panel.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var LIST = [];

  GT.panels.register({
    id: 'w-indices',

    mount: function () {
      LIST = GT.feed.bySector('idx');
      var body = U.$('#indicesBody');
      if (!body) return;
      var h = '<table><tr><th>Index</th><th>Last</th><th>Chg%</th><th>Chg</th></tr>';
      LIST.forEach(function (u) {
        h += '<tr class="pickable" data-sym="' + u.s + '" title="' + U.esc(u.n) + '">' +
             '<td>' + u.s + '</td>' +
             '<td id="ip-' + u.s + '">--</td>' +
             '<td id="ic-' + u.s + '">--</td>' +
             '<td id="id-' + u.s + '">--</td></tr>';
      });
      body.innerHTML = h + '</table>';
      body.addEventListener('click', function (e) {
        var row = e.target.closest('[data-sym]');
        if (row) GT.bus.emit('cmd:chart', row.getAttribute('data-sym'));
      });
    },

    update: function () {
      var adv = 0, dec = 0;
      LIST.forEach(function (u) {
        var st = GT.feed.get(u.s);
        if (!st) return;
        var chg = GT.feed.chg(u.s);
        if (chg >= 0) adv++; else dec++;
        var p = document.getElementById('ip-' + u.s);
        var c = document.getElementById('ic-' + u.s);
        var d = document.getElementById('id-' + u.s);
        if (p) p.textContent = U.fmtPx(st.price);
        if (c) { c.textContent = U.fmtPct(chg); c.className = U.cls(chg); }
        if (d) { d.textContent = U.fmtPx(st.price - st.prev); d.className = U.cls(chg); }
      });
      var el = U.$('#idxStats');
      if (el) el.textContent = adv + ' up / ' + dec + ' down';
    }
  });
}(window.GT));
