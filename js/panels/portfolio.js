/* ==========================================================================
   GT-9000 · panels/portfolio.js  (new in v2)
   A paper book: quantity and average cost per symbol, marked against the live
   feed. Buying an existing holding blends the average cost; selling reduces
   it and books nothing — this is a monitor, not an accounting system.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var K = GT.store.KEYS;
  var book = GT.store.get(K.portfolio, []) || [];

  function save() { GT.store.set(K.portfolio, book); }
  function find(sym) {
    for (var i = 0; i < book.length; i++) if (book[i].sym === sym) return book[i];
    return null;
  }

  function buy(sym, qty, px) {
    sym = (sym || '').toUpperCase().trim();
    if (!sym) { GT.ui.flashStatus('Enter a symbol to buy'); return; }
    GT.feed.ensureSymbol(sym);
    var st = GT.feed.get(sym);
    if (!isFinite(qty) || qty <= 0) { GT.ui.flashStatus('Enter a quantity above zero'); return; }
    if (!isFinite(px) || px <= 0) px = st.price;

    var pos = find(sym);
    if (pos) {
      var total = pos.qty + qty;
      pos.cost = (pos.cost * pos.qty + px * qty) / total;
      pos.qty = total;
    } else {
      book.push({ sym: sym, qty: qty, cost: px });
    }
    save();
    GT.badges.unlock('trader');
    GT.ui.toast('Bought ' + qty + ' ' + sym + ' at ' + U.fmtPx(px));
    render();
  }

  function sell(sym, qty) {
    sym = (sym || '').toUpperCase().trim();
    var pos = find(sym);
    if (!pos) { GT.ui.flashStatus('No holding in ' + sym); return; }
    if (!isFinite(qty) || qty <= 0) qty = pos.qty;
    pos.qty -= qty;
    if (pos.qty <= 0.0000001) book = book.filter(function (p) { return p !== pos; });
    save();
    GT.ui.toast('Sold ' + qty + ' ' + sym);
    render();
  }

  function render() {
    var body = U.$('#pfBody');
    if (!body) return;
    if (!book.length) {
      body.innerHTML = '<tr><td colspan="5" class="empty">No holdings. Enter a symbol and a quantity to open one.</td></tr>';
    } else {
      var h = '<tr><th>Symbol</th><th>Qty</th><th>Cost</th><th>Value</th><th>P&amp;L</th></tr>';
      book.forEach(function (p) {
        var k = U.safeId(p.sym);
        h += '<tr class="pickable" data-sym="' + U.esc(p.sym) + '">' +
             '<td>' + U.esc(p.sym) + '</td>' +
             '<td>' + (p.qty % 1 ? p.qty.toFixed(4) : p.qty) + '</td>' +
             '<td>' + U.fmtPx(p.cost) + '</td>' +
             '<td id="pv-' + k + '">--</td>' +
             '<td id="pl-' + k + '">--</td></tr>';
      });
      body.innerHTML = h;
    }
  }

  function mark() {
    var value = 0, cost = 0;
    book.forEach(function (p) {
      var st = GT.feed.get(p.sym);
      if (!st) return;
      var v = st.price * p.qty;
      var c = p.cost * p.qty;
      value += v; cost += c;
      var k = U.safeId(p.sym);
      var vEl = document.getElementById('pv-' + k);
      var lEl = document.getElementById('pl-' + k);
      if (vEl) vEl.textContent = U.fmtMoney(v);
      if (lEl) {
        var pnl = v - c;
        lEl.textContent = U.fmtMoney(pnl) + '  ' + U.fmtPct(c ? (v / c - 1) * 100 : 0);
        lEl.className = U.cls(pnl);
      }
    });
    var pnlTotal = value - cost;
    var foot = U.$('#pfTotal');
    if (foot) {
      foot.innerHTML = book.length
        ? '<span>Market value ' + U.fmtMoney(value) + '</span>' +
          '<b class="' + U.cls(pnlTotal) + '">' + U.fmtMoney(pnlTotal) + ' · ' +
          U.fmtPct(cost ? (value / cost - 1) * 100 : 0) + '</b>'
        : '';
    }
    var stat = U.$('#pfStats');
    if (stat) {
      stat.textContent = book.length ? U.fmtMoney(pnlTotal) + ' open' : 'flat';
      stat.style.color = book.length ? (pnlTotal >= 0 ? 'var(--grn)' : 'var(--red)') : '';
    }
  }

  GT.panels.register({
    id: 'w-portfolio',

    mount: function () {
      var symIn = U.$('#pfSym'), qtyIn = U.$('#pfQty'), pxIn = U.$('#pfPx');
      var buyBtn = U.$('#pfBuy'), sellBtn = U.$('#pfSell');

      if (buyBtn) buyBtn.addEventListener('click', function () {
        buy(symIn && symIn.value, parseFloat(qtyIn && qtyIn.value), parseFloat(pxIn && pxIn.value));
        if (qtyIn) qtyIn.value = '';
        if (pxIn) pxIn.value = '';
      });
      if (sellBtn) sellBtn.addEventListener('click', function () {
        sell(symIn && symIn.value, parseFloat(qtyIn && qtyIn.value));
        if (qtyIn) qtyIn.value = '';
      });

      var body = U.$('#pfBody');
      if (body) body.addEventListener('click', function (e) {
        var row = e.target.closest('[data-sym]');
        if (row) GT.bus.emit('cmd:chart', row.getAttribute('data-sym'));
      });

      GT.bus.on('cmd:buy', function (p) { buy(p.sym, p.qty, p.px); });
      GT.bus.on('cmd:sell', function (p) { sell(p.sym, p.qty); });
      render();
    },

    update: mark
  });
}(window.GT));
