/* aiKisaan portal: the phone tab bar's "More" sheet. */
(function () {
  var d = document.getElementById('pMore'), b = document.getElementById('pMoreBtn');
  if (!d || !b || typeof d.showModal !== 'function') return;
  var open = function () { d.showModal(); b.setAttribute('aria-expanded', 'true'); };
  b.addEventListener('click', open);
  [].forEach.call(document.querySelectorAll('[data-more]'), function (m) { m.addEventListener('click', open); }); // the More button on wide screens
  d.addEventListener('close', function () { b.setAttribute('aria-expanded', 'false'); b.focus(); });
  d.addEventListener('click', function (e) { if (e.target === d || (e.target.closest && e.target.closest('[data-x]'))) d.close(); });
})();
