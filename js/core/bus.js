/* ==========================================================================
   GT-9000 · core/bus.js
   Minimal pub/sub. The data engine emits; panels listen. Nothing imports a
   panel directly, so a panel can be deleted without touching the engine.
   Events: tick (prices moved), symbols (universe changed), theme, chart.
   ========================================================================== */
(function (GT) {
  'use strict';

  var map = {};

  function on(evt, fn) { (map[evt] = map[evt] || []).push(fn); return fn; }
  function off(evt, fn) {
    if (!map[evt]) return;
    map[evt] = map[evt].filter(function (f) { return f !== fn; });
  }
  /* Listener errors are swallowed on purpose: one broken panel must not stop
     the tick loop for the other eight. */
  function emit(evt, payload) {
    (map[evt] || []).forEach(function (fn) { try { fn(payload); } catch (e) {} });
  }

  GT.bus = { on: on, off: off, emit: emit };
}(window.GT));
