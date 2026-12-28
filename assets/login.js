/* Log in and sign up on the website.
   NOT CONNECTED: there is no backend yet, so a filled-in form only shows the message below and sends nothing.
   When the backend is ready, call it inside send(), and take the "not open yet" note out of tools/pages/login.js. */
(function () {
  var tabs = [].slice.call(document.querySelectorAll('.lo-tabs [role=tab]'));
  function show(id, focus) {
    tabs.forEach(function (b) {
      var on = b.getAttribute('aria-controls') === id;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
      if (on && focus) b.focus();
    });
  }
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () { show(b.getAttribute('aria-controls')); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(tabs[1 - i].getAttribute('aria-controls'), true); }
    });
  });
  function fromLink() { if (location.hash === '#signup' || location.hash === '#login') show(location.hash.slice(1)); }
  window.addEventListener('hashchange', fromLink); fromLink();

  function good(el) {
    if (el.dataset.need === 'agree') return el.checked;
    if (el.dataset.need === 'mobile') return /^[6-9]\d{9}$/.test(el.value.replace(/[\s-]/g, '').replace(/^(\+91|91(?=\d{10}$)|0)/, ''));
    return el.value.trim() !== '';
  }
  function mark(el) {
    var ok = good(el);
    el.setAttribute('aria-invalid', !ok); document.getElementById(el.id + 'E').hidden = ok;
    return ok;
  }
  function send(form) {
    form.querySelector('[data-answer]').innerHTML = '<span lang="en">Website accounts are not open yet. Nothing was sent.</span><span lang="hi">वेबसाइट पर खाते अभी शुरू नहीं हुए हैं। कुछ भी भेजा नहीं गया।</span>';
  }
  [].forEach.call(document.querySelectorAll('.lo form'), function (form) {
    var fields = [].slice.call(form.querySelectorAll('[data-need]'));
    fields.forEach(function (el) { el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') mark(el); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); form.querySelector('[data-answer]').textContent = '';
      var wrong = fields.filter(function (el) { return !mark(el); });
      if (wrong.length) wrong[0].focus(); else send(form);
    });
  });
})();
