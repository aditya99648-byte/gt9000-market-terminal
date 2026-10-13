/* ==========================================================================
   GT-9000 · core/store.js
   Every localStorage call is guarded: a locked-down file:// context throws on
   access, and the terminal must degrade to defaults instead of erroring.
   ========================================================================== */
(function (GT) {
  'use strict';

  var KEYS = {
    layout:    'gt9000_layout_v2',
    visible:   'gt9000_visible_v2',
    watch:     'gt9000_watch_v1',
    alerts:    'gt9000_alerts_v2',
    badges:    'gt9000_badges_v1',
    theme:     'gt9000_theme_v1',
    drags:     'gt9000_drags_v1',
    portfolio: 'gt9000_portfolio_v1',
    prefs:     'gt9000_prefs_v1',
    history:   'gt9000_cmdhist_v1'
  };

  function get(k, d) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }
    catch (e) { return d; }
  }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* Snapshot of everything the operator owns — used by `export`. */
  function dump() {
    var out = { app: 'GT-9000', version: 2, saved: new Date().toISOString(), data: {} };
    Object.keys(KEYS).forEach(function (name) { out.data[name] = get(KEYS[name], null); });
    return out;
  }
  function load(obj) {
    if (!obj || !obj.data) return false;
    Object.keys(KEYS).forEach(function (name) {
      if (obj.data[name] !== undefined && obj.data[name] !== null) set(KEYS[name], obj.data[name]);
    });
    return true;
  }
  function wipe() { Object.keys(KEYS).forEach(function (n) { del(KEYS[n]); }); }

  GT.store = { KEYS: KEYS, get: get, set: set, del: del, dump: dump, load: load, wipe: wipe };
}(window.GT));
