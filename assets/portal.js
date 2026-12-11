/* aiKisaan portal: the phone tab bar's "More" sheet. */
(function () {
  var d = document.getElementById('pMore'), b = document.getElementById('pMoreBtn');
  if (!d || !b || typeof d.showModal !== 'function') return;
  b.addEventListener('click', function () { d.showModal(); b.setAttribute('aria-expanded', 'true'); });
  d.addEventListener('close', function () { b.setAttribute('aria-expanded', 'false'); b.focus(); });
  d.addEventListener('click', function (e) { if (e.target === d || (e.target.closest && e.target.closest('[data-x]'))) d.close(); });
})();
