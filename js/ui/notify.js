/* ==========================================================================
   GT-9000 · ui/notify.js
   Status line and toasts — the terminal's only two ways of talking back.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;

  function setStatus(msg) {
    var el = U.$('#statusMsg');
    if (el) el.textContent = msg;
  }
  function flashStatus(msg) {
    setStatus(msg);
    var el = U.$('#statusMsg');
    if (!el) return;
    el.style.color = 'var(--red)';
    setTimeout(function () { el.style.color = ''; }, 1600);
  }
  function toast(msg, kind) {
    var box = U.$('#toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast' + (kind ? ' ' + kind : '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.style.transition = 'opacity .4s'; t.style.opacity = '0'; }, 3200);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3700);
  }

  GT.ui = GT.ui || {};
  GT.ui.setStatus = setStatus;
  GT.ui.flashStatus = flashStatus;
  GT.ui.toast = toast;
}(window.GT));
