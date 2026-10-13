/* ==========================================================================
   GT-9000 · core/panels.js
   Panel registry. Each panel file calls register() at load time; app.js mounts
   them once and then lets the bus drive updates. A panel whose <section> is
   missing from the markup is skipped silently.
   ========================================================================== */
(function (GT) {
  'use strict';

  var list = [];

  /* def: { id, mount(), update(), resize(), tick(ms) } */
  function register(def) { list.push(def); }

  function mountAll() {
    list.forEach(function (p) {
      if (!document.getElementById(p.id)) return;
      p._live = true;
      try { if (p.mount) p.mount(); } catch (e) {}
    });
  }
  function updateAll() {
    list.forEach(function (p) {
      if (!p._live || !p.update) return;
      try { p.update(); } catch (e) {}
    });
  }
  function resizeAll() {
    list.forEach(function (p) {
      if (!p._live || !p.resize) return;
      try { p.resize(); } catch (e) {}
    });
  }
  function resizeOne(id) {
    list.forEach(function (p) {
      if (p._live && p.id === id && p.resize) { try { p.resize(); } catch (e) {} }
    });
  }
  function ids() { return list.map(function (p) { return p.id; }); }

  GT.panels = {
    register: register, mountAll: mountAll, updateAll: updateAll,
    resizeAll: resizeAll, resizeOne: resizeOne, ids: ids
  };
}(window.GT));
