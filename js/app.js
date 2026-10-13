/* ==========================================================================
   GT-9000 · app.js
   Boot sequence. Loaded last: wires the top bar, starts the clock and the
   feed, mounts every registered panel, then hands control to the event bus.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;
  var pendingFrame = null;

  /* Render at most once per animation frame no matter how many ticks land. */
  function scheduleRender() {
    if (pendingFrame) return;
    pendingFrame = requestAnimationFrame(function () {
      pendingFrame = null;
      GT.panels.updateAll();
      GT.tape.build();
    });
  }

  function wireTopbar() {
    var demo = U.$('#btnDemo'), live = U.$('#btnLive');
    if (demo) demo.addEventListener('click', function () { GT.feed.setMode('demo'); });
    if (live) live.addEventListener('click', function () { GT.feed.setMode('live'); });

    GT.bus.on('mode', function (m) {
      if (demo) demo.classList.toggle('on', m === 'demo');
      if (live) live.classList.toggle('on', m === 'live');
      var fs = U.$('#feedState');
      if (fs) {
        fs.textContent = m === 'live' ? 'live' : 'demo';
        fs.style.color = m === 'live' ? 'var(--amber)' : 'var(--grn)';
      }
    });

    var tile = U.$('#btnTile');
    if (tile) tile.addEventListener('click', GT.layout.tile);

    var theme = U.$('#btnTheme');
    if (theme) theme.addEventListener('click', function () { GT.theme.cycle(); });

    var crt = U.$('#btnCRT');
    if (crt) crt.addEventListener('click', function () { GT.theme.toggleCRT(); });

    var snd = U.$('#btnSound');
    function paintSound() {
      if (snd) {
        snd.classList.toggle('on', GT.audio.isEnabled());
        snd.textContent = GT.audio.isEnabled() ? 'Sound on' : 'Sound off';
      }
    }
    if (snd) snd.addEventListener('click', function () { GT.audio.toggle(); paintSound(); });
    GT.bus.on('prefs', paintSound);
    paintSound();
  }

  function boot() {
    GT.theme.init();
    GT.panels.mountAll();
    GT.layout.init();
    GT.commands.init();
    GT.help.init();
    wireTopbar();

    GT.bus.on('tick', scheduleRender);
    GT.bus.on('theme', scheduleRender);
    GT.bus.on('symbols', scheduleRender);

    GT.feed.start();
    scheduleRender();

    if (new Date().getHours() < 5) GT.badges.unlock('night');

    GT.feed.setMode('demo');
    GT.ui.setStatus('Terminal ready — press ? for the reference, ` for commands');

    /* Give the shell a beat to paint before reaching for the network. */
    setTimeout(function () { GT.feed.probeLive(); }, 800);

    /* Service workers do not run from file://, so only register over http(s). */
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}(window.GT));
