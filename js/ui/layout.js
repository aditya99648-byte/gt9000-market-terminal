/* ==========================================================================
   GT-9000 · ui/layout.js
   The drag-and-drop board: default tiling, pointer drag/resize, collapse,
   show/hide, snapping and persistence.

   Defaults are expressed as a 12-column grid rather than fixed pixels, so the
   board tiles sensibly on a laptop and on an ultrawide, and collapses to a
   single column on narrow screens.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var K = GT.store.KEYS;
  var SNAP = 8;
  var MIN_W = 230, MIN_H = 120;
  var topZ = 10;

  /* id: [column, row, colSpan, rowSpan] on a 12-wide grid */
  var GRID = {
    'w-indices':   [0, 0, 3, 1],
    'w-heat':      [3, 0, 6, 1],
    'w-clocks':    [9, 0, 3, 1],
    'w-chart':     [0, 1, 7, 1.3],
    'w-movers':    [7, 1, 5, 1.3],
    'w-metals':    [0, 2.3, 3, 1],
    'w-fx':        [3, 2.3, 3, 1],
    'w-crypto':    [6, 2.3, 3, 1],
    'w-news':      [9, 2.3, 3, 1],
    'w-watch':     [0, 3.3, 4, 1],
    'w-alerts':    [4, 3.3, 4, 1],
    'w-portfolio': [8, 3.3, 4, 1]
  };

  function board() { return U.$('#board'); }
  function widgets() { return U.$$('.widget'); }

  function unit() {
    var b = board();
    var h = b ? b.clientHeight : 700;
    return U.clamp(Math.round(h / 3), 200, 340);
  }

  /* Narrow viewports get one column of full-width panels instead of a grid
     nobody can read. */
  function computeDefault() {
    var b = board();
    var bw = b ? b.clientWidth : 1280;
    var out = {};
    var rowH = unit();
    if (bw < 900) {
      var y = 8;
      Object.keys(GRID).forEach(function (id) {
        out[id] = { x: 8, y: y, w: Math.max(MIN_W, bw - 16), h: 240 };
        y += 248;
      });
      return out;
    }
    var gutter = 8;
    var colW = (bw - gutter) / 12;
    Object.keys(GRID).forEach(function (id) {
      var g = GRID[id];
      out[id] = {
        x: Math.round(g[0] * colW + gutter / 2),
        y: Math.round(g[1] * (rowH + gutter) + gutter),
        w: Math.round(g[2] * colW - gutter),
        h: Math.round(g[3] * rowH)
      };
    });
    return out;
  }

  /* The board scrolls, so the pad element stretches to the furthest panel and
     gives the scrollbars something to measure. */
  function updatePad() {
    var pad = U.$('#canvasPad'), b = board();
    if (!pad || !b) return;
    var maxX = 0, maxY = 0;
    widgets().forEach(function (w) {
      if (w.classList.contains('hidden')) return;
      maxX = Math.max(maxX, (parseFloat(w.style.left) || 0) + w.offsetWidth);
      maxY = Math.max(maxY, (parseFloat(w.style.top) || 0) + w.offsetHeight);
    });
    pad.style.width = Math.max(b.clientWidth, maxX + 16) + 'px';
    pad.style.height = Math.max(b.clientHeight, maxY + 16) + 'px';
  }

  function clampOne(w) {
    var b = board();
    if (!b) return;
    var maxW = Math.max(MIN_W, b.clientWidth - 16);
    if (w.offsetWidth > maxW) w.style.width = maxW + 'px';
    var x = parseFloat(w.style.left) || 0, y = parseFloat(w.style.top) || 0;
    w.style.left = Math.max(0, x) + 'px';
    w.style.top = Math.max(0, y) + 'px';
  }

  function saveLayout() {
    var map = {};
    widgets().forEach(function (w) {
      map[w.id] = {
        x: parseFloat(w.style.left) || 0,
        y: parseFloat(w.style.top) || 0,
        w: w.offsetWidth,
        h: w.classList.contains('collapsed') ? (w._openH || 240) : w.offsetHeight,
        c: w.classList.contains('collapsed') ? 1 : 0
      };
    });
    GT.store.set(K.layout, map);
    updatePad();
  }

  function applyLayout(map) {
    var def = computeDefault();
    widgets().forEach(function (w) {
      var d = (map && map[w.id]) || def[w.id];
      if (!d) return;
      w.style.left = d.x + 'px';
      w.style.top = d.y + 'px';
      w.style.width = d.w + 'px';
      w._openH = d.h;
      w.classList.toggle('collapsed', !!d.c);
      w.style.height = d.c ? '' : d.h + 'px';
      clampOne(w);
    });
    updatePad();
    GT.panels.resizeAll();
  }

  function tile() {
    GT.store.del(K.layout);
    applyLayout(null);
    GT.badges.unlock('tiler');
    GT.ui.setStatus('Board re-tiled to the default grid');
  }

  /* ---- visibility ------------------------------------------------------- */
  function visibleMap() { return GT.store.get(K.visible, {}) || {}; }

  function setVisible(id, on) {
    var w = document.getElementById(id);
    if (!w) return;
    w.classList.toggle('hidden', !on);
    var map = visibleMap();
    map[id] = !!on;
    GT.store.set(K.visible, map);
    updatePad();
    if (on) GT.panels.resizeOne(id);
    GT.bus.emit('panels');
  }
  function isVisible(id) {
    var w = document.getElementById(id);
    return !!w && !w.classList.contains('hidden');
  }
  function applyVisibility() {
    var map = visibleMap();
    widgets().forEach(function (w) {
      if (map[w.id] === false) w.classList.add('hidden');
    });
  }

  function toggleCollapse(w) {
    var open = w.classList.contains('collapsed');
    if (open) {
      w.classList.remove('collapsed');
      w.style.height = (w._openH || 240) + 'px';
    } else {
      w._openH = w.offsetHeight;
      w.classList.add('collapsed');
      w.style.height = '';
    }
    saveLayout();
    GT.panels.resizeOne(w.id);
  }

  /* ---- pointer drag / resize -------------------------------------------- */
  function snap(v, free) { return free ? Math.round(v) : Math.round(v / SNAP) * SNAP; }

  function startDrag(e, w, kind) {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    var b = board();
    var br = b.getBoundingClientRect();
    var startL = parseFloat(w.style.left) || 0;
    var startT = parseFloat(w.style.top) || 0;
    var startW = w.offsetWidth, startH = w.offsetHeight;
    var sx = e.clientX, sy = e.clientY;
    var scrollX = b.scrollLeft, scrollY = b.scrollTop;

    w.classList.add('dragging');
    w.style.zIndex = ++topZ;

    function move(ev) {
      var dx = ev.clientX - sx + (b.scrollLeft - scrollX);
      var dy = ev.clientY - sy + (b.scrollTop - scrollY);
      var free = ev.altKey;
      if (kind === 'resize') {
        GT.badges.unlock('resize');
        w.style.width = snap(Math.max(MIN_W, startW + dx), free) + 'px';
        w.style.height = snap(Math.max(MIN_H, startH + dy), free) + 'px';
        GT.panels.resizeOne(w.id);
      } else {
        w.style.left = Math.max(0, snap(startL + dx, free)) + 'px';
        w.style.top = Math.max(0, snap(startT + dy, free)) + 'px';
      }
      /* keep the panel reachable if it is dragged past the right edge */
      if (parseFloat(w.style.left) + w.offsetWidth > br.width + b.scrollLeft - 4) updatePad();
    }
    function up() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      w.classList.remove('dragging');
      if (kind === 'move') {
        GT.badges.unlock('first_drag');
        var n = (GT.store.get(K.drags, 0) | 0) + 1;
        GT.store.set(K.drags, n);
        if (n >= 5) GT.badges.unlock('drag_master');
      }
      saveLayout();
      GT.panels.resizeOne(w.id);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  /* ---- wiring ----------------------------------------------------------- */
  function init() {
    widgets().forEach(function (w) {
      var head = w.querySelector('.wh');
      var grip = w.querySelector('.rz');
      if (head) {
        head.addEventListener('pointerdown', function (e) {
          if (e.target.closest('.wtool')) return;
          startDrag(e, w, 'move');
        });
        head.addEventListener('dblclick', function (e) {
          if (e.target.closest('.wtool')) return;
          toggleCollapse(w);
        });
      }
      if (grip) grip.addEventListener('pointerdown', function (e) {
        e.stopPropagation();
        startDrag(e, w, 'resize');
      });
      var tools = w.querySelector('.tools');
      if (tools) tools.addEventListener('click', function (e) {
        var btn = e.target.closest('.wtool');
        if (!btn) return;
        if (btn.dataset.act === 'collapse') toggleCollapse(w);
        if (btn.dataset.act === 'close') { setVisible(w.id, false); GT.ui.setStatus(w.id.replace('w-', '') + ' panel hidden — reopen it from the help overlay (?)'); }
      });
      w.addEventListener('pointerdown', function () { w.style.zIndex = ++topZ; });
    });

    applyVisibility();
    applyLayout(GT.store.get(K.layout, null));

    var resizeJob = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeJob);
      resizeJob = setTimeout(function () {
        widgets().forEach(clampOne);
        updatePad();
        GT.panels.resizeAll();
      }, 120);
    });
  }

  GT.layout = {
    init: init, tile: tile, save: saveLayout, apply: applyLayout,
    setVisible: setVisible, isVisible: isVisible, updatePad: updatePad
  };
}(window.GT));
