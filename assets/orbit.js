/* aiKisaan orbit: turns the circles in every <div class="orbit" data-orbit> slowly around the farmer.
   data-turn="70" sets the seconds for one full turn. Without this script the circles stand still and the links still work. */
(function () {
  'use strict';
  var FULL = 2 * Math.PI, START = Math.PI * 0.625;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var touch = window.matchMedia('(hover: none)'); // no mouse: every name shows all the time

  function mount(root) {
    if (root.classList.contains('is-ready')) return;
    var items = [].slice.call(root.querySelectorAll('.orbit-item')), btn = root.querySelector('.orbit-pause');
    var turn = (Number(root.dataset.turn) || 70) * 1000, angle = 0, last = 0, stopped = false, seen = true;
    var held = null, focused = null, mouse = null; // held: the circle being looked at, which stops the ring
    function always() { return touch.matches || still.matches || root.clientWidth <= 700; }

    function draw() {
      items.forEach(function (el, i) {
        var t = START + angle + i * FULL / items.length, y = Math.sin(t);
        el.style.setProperty('--x', Math.cos(t).toFixed(4));
        el.style.setProperty('--y', y.toFixed(4));
        // behind the farmer at the back, in front of him at the front. Where every name shows (phones, small boxes, less motion),
        // only a circle right behind his head goes behind him, so names at the sides of the ring are never hidden by him.
        var back = y < 0 && (!always() || Math.abs(Math.cos(t)) < 0.45);
        el.style.zIndex = el === held ? 50 : back ? 10 : 30 + Math.round(y * 8);
      });
    }
    function step(now) {
      if (!root.isConnected) { document.removeEventListener('pointermove', onMove); return; } // the page was redrawn: stop
      var dt = last ? Math.min(now - last, 60) : 0; last = now;
      if (seen) look();
      if (seen && !stopped && !held && !still.matches) { angle = (angle + dt * FULL / turn) % FULL; draw(); }
      requestAnimationFrame(step);
    }
    // checked on every frame, so a circle that moves under a resting mouse stops too
    function look() {
      var hit = mouse && document.elementFromPoint(mouse[0], mouse[1]), item = hit && hit.closest('.orbit-item');
      var now = item && root.contains(item) ? item : focused;
      if (now === held) return;
      if (held) held.classList.remove('is-held');
      if (now) now.classList.add('is-held');
      held = now; draw();
    }
    function onMove(e) { mouse = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; }
    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { mouse = null; });

    items.forEach(function (el) {
      el.addEventListener('focus', function () { if (el.matches(':focus-visible')) focused = el; });
      el.addEventListener('blur', function () { if (focused === el) focused = null; });
      el.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); el.click(); } }); // Enter already opens a link, Space doesn't
    });
    if (btn) btn.addEventListener('click', function () {
      stopped = !stopped;
      btn.setAttribute('aria-pressed', String(stopped));
      root.classList.toggle('is-stopped', stopped);
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (r) { seen = r[r.length - 1].isIntersecting; }).observe(root);
    root.classList.add('is-ready');
    draw();
    requestAnimationFrame(step);
  }

  function mountAll() { [].forEach.call(document.querySelectorAll('[data-orbit]'), mount); }
  window.AikOrbit = { mount: mount };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll); else mountAll();
})();
