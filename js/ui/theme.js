/* ==========================================================================
   GT-9000 · ui/theme.js
   Phosphor palettes plus the CRT-overlay switch. Themes are CSS-variable
   swaps on <body>, so canvases must be redrawn after a change — hence the
   'theme' event rather than a direct call into the chart panel.
   ========================================================================== */
(function (GT) {
  'use strict';

  var THEMES = ['green', 'amber', 'cyan', 'red', 'mono', 'violet'];
  var K = GT.store.KEYS;

  function prefs() { return GT.store.get(K.prefs, {}) || {}; }

  function setTheme(name, silent) {
    if (THEMES.indexOf(name) < 0) return false;
    document.body.setAttribute('data-theme', name);
    GT.store.set(K.theme, name);
    if (!silent) {
      GT.badges.unlock('theme');
      GT.ui.setStatus('Theme set to ' + name);
    }
    GT.bus.emit('theme', name);
    return true;
  }
  function cycle() {
    var cur = document.body.getAttribute('data-theme') || 'green';
    var next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
    setTheme(next);
    return next;
  }
  function setCRT(on) {
    document.body.classList.toggle('no-crt', !on);
    var p = prefs();
    p.crt = !!on;
    GT.store.set(K.prefs, p);
    if (!on) GT.badges.unlock('quiet');
    var btn = GT.util.$('#btnCRT');
    if (btn) btn.classList.toggle('on', !!on);
    return on;
  }
  function toggleCRT() { return setCRT(document.body.classList.contains('no-crt')); }

  function init() {
    setTheme(GT.store.get(K.theme, 'green'), true);
    var p = prefs();
    setCRT(p.crt === undefined ? true : !!p.crt);
  }

  GT.theme = { THEMES: THEMES, set: setTheme, cycle: cycle, toggleCRT: toggleCRT, init: init };
}(window.GT));
