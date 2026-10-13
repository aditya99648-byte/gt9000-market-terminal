/* ==========================================================================
   GT-9000 · panels/alerts.js
   Price alerts. An alert trips once when the level is crossed and re-arms
   itself when price comes back through, so a choppy market does not spam.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var K = GT.store.KEYS;
  var alerts = GT.store.get(K.alerts, []) || [];

  function save() { GT.store.set(K.alerts, alerts); }

  function add(sym, dir, px) {
    sym = (sym || '').toUpperCase().trim();
    if (!GT.feed.get(sym)) { GT.ui.flashStatus('No such symbol: ' + sym); return false; }
    if (dir !== 'above' && dir !== 'below') { GT.ui.flashStatus('Direction must be above or below'); return false; }
    if (!isFinite(px) || px <= 0) { GT.ui.flashStatus('Enter a price above zero'); return false; }
    alerts.push({ sym: sym, dir: dir, px: px, fired: false });
    save();
    GT.badges.unlock('alert');
    GT.ui.toast('Armed ' + sym + ' ' + dir + ' ' + U.fmtPx(px), 'warn');
    render();
    return true;
  }

  function render() {
    var list = U.$('#alertList');
    if (!list) return;
    if (!alerts.length) {
      list.innerHTML = '<div class="empty">No alerts armed. Pick a symbol, a direction and a level.</div>';
    } else {
      list.innerHTML = alerts.map(function (a, i) {
        return '<div class="arow">' +
          '<span class="sym">' + U.esc(a.sym) + '</span>' +
          '<span class="cond">' + a.dir + ' ' + U.fmtPx(a.px) + '</span>' +
          '<span class="st ' + (a.fired ? 'tripped' : 'armed') + '">' + (a.fired ? 'Tripped' : 'Armed') + '</span>' +
          '<button class="xbtn" data-del="' + i + '" type="button" title="Remove">x</button></div>';
      }).join('');
    }
    var stat = U.$('#alertStats');
    if (stat) {
      var armed = alerts.filter(function (a) { return !a.fired; }).length;
      stat.textContent = armed + ' armed';
    }
  }

  function check() {
    var changed = false;
    alerts.forEach(function (a) {
      var st = GT.feed.get(a.sym);
      if (!st) return;
      var crossed = a.dir === 'above' ? st.price >= a.px : st.price <= a.px;
      if (crossed && !a.fired) {
        a.fired = true; changed = true;
        GT.ui.toast(a.sym + ' crossed ' + a.dir + ' ' + U.fmtPx(a.px) + ' — now ' + U.fmtPx(st.price), 'err');
        GT.ui.flashStatus(a.sym + ' ' + a.dir + ' ' + U.fmtPx(a.px));
        GT.audio.cue('alert');
      } else if (!crossed && a.fired) {
        a.fired = false; changed = true;
      }
    });
    if (changed) { save(); render(); }
  }

  GT.panels.register({
    id: 'w-alerts',

    mount: function () {
      var sel = U.$('#alSym');
      if (sel) {
        var fill = function () {
          var cur = sel.value;
          sel.innerHTML = GT.UNIVERSE.map(function (u) {
            return '<option value="' + u.s + '">' + u.s + '</option>';
          }).join('');
          if (cur) sel.value = cur;
        };
        fill();
        GT.bus.on('symbols', fill);
        sel.addEventListener('change', function () {
          var st = GT.feed.get(sel.value), px = U.$('#alPx');
          if (st && px) px.value = st.price.toFixed(2);
        });
      }

      var addBtn = U.$('#alAdd');
      if (addBtn) addBtn.addEventListener('click', function () {
        add(sel ? sel.value : '', (U.$('#alDir') || {}).value || 'above',
            parseFloat((U.$('#alPx') || {}).value));
      });

      var list = U.$('#alertList');
      if (list) list.addEventListener('click', function (e) {
        var b = e.target.closest('[data-del]');
        if (!b) return;
        alerts.splice(parseInt(b.getAttribute('data-del'), 10) | 0, 1);
        save();
        render();
      });

      GT.bus.on('cmd:alert', function (p) { add(p.sym, p.dir, p.px); });
      render();
    },

    update: check
  });
}(window.GT));
