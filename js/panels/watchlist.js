/* ==========================================================================
   GT-9000 · panels/watchlist.js
   Symbols the operator picked. Unknown tickers are accepted: the engine seeds
   a synthetic feed for them so the row still moves.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var K = GT.store.KEYS;
  var watch = GT.store.get(K.watch, ['AAPL', 'NVDA', 'TSLA']) || [];

  function save() { GT.store.set(K.watch, watch); }

  function add(sym) {
    sym = (sym || '').toUpperCase().trim();
    if (!sym) return;
    if (watch.indexOf(sym) > -1) { GT.ui.setStatus(sym + ' is already on the watchlist'); return; }
    GT.feed.ensureSymbol(sym);
    watch.push(sym);
    save();
    GT.badges.unlock('watch');
    GT.ui.toast('Watching ' + sym);
    render();
  }

  function remove(sym) {
    watch = watch.filter(function (s) { return s !== sym; });
    save();
    render();
  }

  function render() {
    var body = U.$('#watchBody');
    if (!body) return;
    if (!watch.length) {
      body.innerHTML = '<tr><td colspan="5" class="empty">Nothing watched yet — add a ticker above.</td></tr>';
    } else {
      var h = '<tr><th>Symbol</th><th>Last</th><th>Chg%</th><th>Trend</th><th></th></tr>';
      watch.forEach(function (s) {
        GT.feed.ensureSymbol(s);
        var k = U.safeId(s);
        h += '<tr class="wrow pickable" data-sym="' + U.esc(s) + '">' +
             '<td>' + U.esc(s) + '</td>' +
             '<td id="wp-' + k + '">--</td>' +
             '<td id="wc-' + k + '">--</td>' +
             '<td><canvas id="ws-' + k + '" width="72" height="20"></canvas></td>' +
             '<td><button class="xbtn" data-unwatch="' + U.esc(s) + '" type="button" title="Remove">x</button></td></tr>';
      });
      body.innerHTML = h;
    }
    var stat = U.$('#watchStats');
    if (stat) stat.textContent = watch.length + ' symbol' + (watch.length === 1 ? '' : 's');
  }

  GT.panels.register({
    id: 'w-watch',

    mount: function () {
      var addBtn = U.$('#watchAdd');
      var input = U.$('#watchInput');
      if (addBtn) addBtn.addEventListener('click', function () {
        if (input) { add(input.value); input.value = ''; }
      });
      if (input) input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { add(input.value); input.value = ''; }
      });

      var body = U.$('#watchBody');
      if (body) body.addEventListener('click', function (e) {
        var x = e.target.closest('[data-unwatch]');
        if (x) { remove(x.getAttribute('data-unwatch')); return; }
        var row = e.target.closest('[data-sym]');
        if (row) GT.bus.emit('cmd:chart', row.getAttribute('data-sym'));
      });

      GT.bus.on('cmd:watch', add);
      GT.bus.on('cmd:unwatch', remove);
      render();
    },

    update: function () {
      watch.forEach(function (s) {
        var st = GT.feed.get(s);
        if (!st) return;
        var k = U.safeId(s);
        var chg = GT.feed.chg(s);
        var p = document.getElementById('wp-' + k);
        var c = document.getElementById('wc-' + k);
        if (p) p.textContent = U.fmtPx(st.price);
        if (c) { c.textContent = U.fmtPct(chg); c.className = U.cls(chg); }
        GT.charts.sparkline('ws-' + k, st.hist.slice(-40),
          chg >= 0 ? U.cssVar('--grn', '#39ff6a') : U.cssVar('--red', '#ff4444'));
      });
    }
  });
}(window.GT));
