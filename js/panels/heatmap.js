/* ==========================================================================
   GT-9000 · panels/heatmap.js
   Sector tiles shaded by percentage move. Intensity saturates at ±2.5% so a
   quiet session still shows structure instead of a flat wash.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var GROUPS = ['ai', 'nrg', 'fin'];
  var SYMS = [];

  GT.panels.register({
    id: 'w-heat',

    mount: function () {
      var body = U.$('#heatBody');
      if (!body) return;
      var h = '';
      SYMS = [];
      GROUPS.forEach(function (sec) {
        h += '<div class="hgroup">' + GT.SECTORS[sec] + '</div><div class="tiles">';
        GT.feed.bySector(sec).forEach(function (u) {
          SYMS.push(u.s);
          h += '<div class="tile" id="t-' + u.s + '" data-sym="' + u.s + '" title="' + U.esc(u.n) + '">' +
               '<b>' + u.s + '</b>' +
               '<span id="tp-' + u.s + '">--</span>' +
               '<i id="ti-' + u.s + '">--</i></div>';
        });
        h += '</div>';
      });
      body.innerHTML = h;
      body.addEventListener('click', function (e) {
        var tile = e.target.closest('[data-sym]');
        if (tile) GT.bus.emit('cmd:chart', tile.getAttribute('data-sym'));
      });
    },

    update: function () {
      SYMS.forEach(function (s) {
        var st = GT.feed.get(s);
        if (!st) return;
        var chg = GT.feed.chg(s);
        var tile = document.getElementById('t-' + s);
        if (!tile) return;
        var intensity = Math.min(1, Math.abs(chg) / 2.5);
        var rgb = chg >= 0 ? U.cssVar('--glow', '57,255,106') : '255,68,68';
        tile.style.background = 'rgba(' + rgb + ',' + (0.08 + intensity * 0.62).toFixed(3) + ')';
        var tp = document.getElementById('tp-' + s);
        var ti = document.getElementById('ti-' + s);
        if (tp) { tp.textContent = U.fmtPct(chg); tp.style.color = chg >= 0 ? 'var(--ink)' : '#ffd9d9'; }
        if (ti) ti.textContent = U.fmtPx(st.price);
      });
    }
  });
}(window.GT));
