/* Home page: turns the eight topic circles slowly around the farmer. The links work, and stand in their places, without it. */
(function () {
  var st = document.getElementById('orbit'); if (!st) return;
  var items = [].slice.call(st.querySelectorAll('.o-i')), btn = document.getElementById('orbitBtn');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TURN = 70000, START = Math.PI * 0.625, a = 0, last = 0, held = null, stopped = false, seen = true;
  function draw() {
    items.forEach(function (e, i) {
      var t = START + a + i * 2 * Math.PI / items.length, y = Math.sin(t);
      e.style.setProperty('--x', Math.cos(t).toFixed(4)); e.style.setProperty('--y', y.toFixed(4));
      e.style.zIndex = e === held ? 50 : y < 0 ? 10 : 30 + Math.round(y * 8); /* behind the farmer at the back, in front of him at the front */
    });
  }
  function step(now) {
    var dt = last ? Math.min(now - last, 60) : 0; last = now;
    if (seen && !stopped && !held && !still.matches) { a = (a + dt * 2 * Math.PI / TURN) % (2 * Math.PI); draw(); }
    requestAnimationFrame(step);
  }
  function hold(e) { held = e; draw(); }
  function free(e) { if (held === e) { held = null; draw(); } }
  items.forEach(function (e) {
    e.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') hold(e); });
    e.addEventListener('pointerleave', function () { free(e); });
    e.addEventListener('focus', function () { if (e.matches(':focus-visible')) hold(e); });
    e.addEventListener('blur', function () { free(e); });
  });
  btn.addEventListener('click', function () { stopped = !stopped; btn.setAttribute('aria-pressed', String(stopped)); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (r) { seen = r[r.length - 1].isIntersecting; }).observe(st);
  requestAnimationFrame(step);
})();
