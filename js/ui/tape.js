/* ==========================================================================
   GT-9000 · ui/tape.js
   Scrolling ticker. The marquee content is duplicated so the CSS translate
   loop is seamless; hovering pauses it for reading.
   ========================================================================== */
(function (GT) {
  'use strict';

  var U = GT.util;

  function build() {
    var inner = U.$('#tapeInner');
    if (!inner) return;
    var items = GT.UNIVERSE.map(function (u) {
      var st = GT.feed.get(u.s);
      if (!st) return '';
      var ch = GT.feed.chg(u.s);
      return '<span class="tp"><b>' + U.esc(u.s) + '</b> ' + U.fmtPx(st.price) +
             ' <i class="' + U.cls(ch) + '">' + U.fmtPct(ch) + '</i></span>';
    }).join('<span class="tsep">|</span>');
    inner.innerHTML = '<span class="tgroup">' + items + '</span>' +
                      '<span class="tsep"> </span>' +
                      '<span class="tgroup">' + items + '</span>';
  }

  GT.tape = { build: build };
}(window.GT));
