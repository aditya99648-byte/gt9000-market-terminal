/* ==========================================================================
   GT-9000 · core/achievements.js
   Unlockable badges. Purely cosmetic, stored locally, and safe to call
   repeatedly — unlock() is idempotent.
   ========================================================================== */
(function (GT) {
  'use strict';

  var BADGES = {
    first_drag:  'FIRST CONTACT — moved your first panel',
    drag_master: 'TETRIS MASTER — moved panels 5 times',
    resize:      'STRETCH — resized a panel',
    theme:       'CHAMELEON — switched theme',
    live:        'LIVE WIRE — attached the live feed',
    cmd:         'OPERATOR — used command mode',
    alert:       'SENTINEL — armed a price alert',
    watch:       'HAWKEYE — added a watchlist symbol',
    night:       'NIGHT OWL — trading at 00:00–05:00 local',
    trader:      'POSITION — opened a portfolio holding',
    candles:     'CHARTIST — switched the chart to candles',
    tiler:       'ARCHITECT — auto-tiled the board',
    exporter:    'ARCHIVIST — exported a terminal snapshot',
    quiet:       'DARK ROOM — turned the CRT overlay off'
  };

  var unlocked = GT.store.get(GT.store.KEYS.badges, {}) || {};

  function unlock(id) {
    if (!BADGES[id] || unlocked[id]) return false;
    unlocked[id] = 1;
    GT.store.set(GT.store.KEYS.badges, unlocked);
    GT.ui.toast('ACHIEVEMENT UNLOCKED — ' + BADGES[id], 'badge');
    GT.audio.cue('badge');
    return true;
  }

  function progress() {
    var keys = Object.keys(BADGES);
    var got = keys.filter(function (k) { return unlocked[k]; });
    return { got: got, total: keys.length, count: got.length };
  }

  GT.badges = {
    table: BADGES,
    unlock: unlock,
    progress: progress,
    has: function (id) { return !!unlocked[id]; }
  };
}(window.GT));
