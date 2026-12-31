/* Log in and sign up on the website. The accounts are in Amazon Cognito (backend/README.md), called here directly, without a library.
   With no client id (data-client on the page) accounts are closed, and nothing is sent. */
(function () {
  var box = document.querySelector('.lo'), client = box.dataset.client, KEY = 'aikisaan-login', waiting = null;
  function el(id) { return document.getElementById(id); }
  function both(en, hi) { return '<span lang="en">' + en + '</span><span lang="hi">' + hi + '</span>'; }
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

  function ten(el) { return el.value.replace(/[\s-]/g, '').replace(/^(\+91|91(?=\d{10}$)|0)/, ''); }
  function good(el) {
    if (el.dataset.need === 'agree') return el.checked;
    if (el.dataset.need === 'mobile') return /^[6-9]\d{9}$/.test(ten(el));
    if (el.dataset.need === 'newpass') return el.value.length >= 8 && el.value === el.value.trim();
    if (el.dataset.need === 'pass') return el.value !== '';
    return el.value.trim() !== '';
  }
  function mark(el) {
    var ok = good(el);
    el.setAttribute('aria-invalid', !ok); document.getElementById(el.id + 'E').hidden = ok;
    return ok;
  }
  var SAY = {
    closed: both('Website accounts are not open yet. Nothing was sent.', 'वेबसाइट पर खाते अभी शुरू नहीं हुए हैं। कुछ भी भेजा नहीं गया।'),
    wait: both('Please wait.', 'कृपया रुकें।'),
    NotAuthorizedException: both('The mobile number or password is wrong.', 'मोबाइल नंबर या पासवर्ड गलत है।'),
    UsernameExistsException: both('This number already has an account. Log in, or call us if you forgot the password.', 'इस नंबर का खाता पहले से है। लॉगिन करें, या पासवर्ड भूल गए हों तो हमें फ़ोन करें।'),
    InvalidPasswordException: both('Choose a different password, with at least 8 letters or numbers.', 'दूसरा पासवर्ड चुनें, कम से कम 8 अक्षर या अंक का।'),
    TooManyRequestsException: both('Too many tries. Wait a few minutes and try again.', 'बहुत बार कोशिश हुई। कुछ मिनट रुककर फिर कोशिश करें।'),
    cancelled: both('Login was stopped. Try again, or use your mobile number.', 'लॉगिन बीच में रुक गया। फिर कोशिश करें, या अपने मोबाइल नंबर से लॉगिन करें।'),
    offline: both('Could not connect. Check your internet and try again.', 'कनेक्ट नहीं हो सका। इंटरनेट देखें और फिर कोशिश करें।'),
    other: both('That did not work. Try again, or call us.', 'यह नहीं हो सका। फिर कोशिश करें, या हमें फ़ोन करें।')
  };
  SAY.LimitExceededException = SAY.TooManyFailedAttemptsException = SAY.TooManyRequestsException;
  function call(action, body) {
    return fetch('https://cognito-idp.' + box.dataset.region + '.amazonaws.com/', { method: 'POST', headers: { 'Content-Type': 'application/x-amz-json-1.1', 'X-Amz-Target': 'AWSCognitoIdentityProviderService.' + action }, body: JSON.stringify(body) })
      .catch(function () { throw { why: 'offline' }; })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.ok) return d;
        var why = String(d.__type || 'other').split('#').pop();
        throw { why: /attempts exceeded/i.test(d.message || '') ? 'TooManyRequestsException' : why };
      }); });
  }
  function saved() { try { var s = JSON.parse(sessionStorage.getItem(KEY)); return s && s.until > Date.now() ? s : null; } catch (e) { return null; } }
  function view() {
    var s = client && saved();
    box.querySelector('[data-forms]').hidden = !!(s || waiting); el('renew').hidden = !!s || !waiting; el('account').hidden = !s;
    if (s) box.querySelector('[data-name]').textContent = s.name;
    if (s) document.documentElement.setAttribute('data-in', ''); else document.documentElement.removeAttribute('data-in');
  }
  /* kept only for this tab and for one hour; the long-lived token is thrown away */
  function enter(d) {
    if (d.ChallengeName === 'NEW_PASSWORD_REQUIRED') { waiting = { session: d.Session, user: d.ChallengeParameters.USER_ID_FOR_SRP }; view(); el('rePass').focus(); return; }
    if (!d.AuthenticationResult) throw { why: 'other' };
    var r = d.AuthenticationResult, part = r.IdToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    var who = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part), function (c) { return c.charCodeAt(0); })));
    sessionStorage.setItem(KEY, JSON.stringify({ token: r.AccessToken, name: who.name || '', until: Date.now() + r.ExpiresIn * 1000, via: d.via }));
    waiting = null; [].forEach.call(box.querySelectorAll('input[data-need$=pass]'), function (i) { i.value = ''; });
    view(); window.scrollTo(0, 0); el('account').querySelector('p').focus({ preventScroll: true });
  }
  function login(number, pass) { return call('InitiateAuth', { AuthFlow: 'USER_PASSWORD_AUTH', ClientId: client, AuthParameters: { USERNAME: number, PASSWORD: pass } }); }
  function send(form) {
    var out = form.querySelector('[data-answer]'), go = form.querySelector('[type=submit]'), job;
    if (!client) { out.innerHTML = SAY.closed; return; }
    out.innerHTML = SAY.wait; go.disabled = true;
    if (form.id === 'login') job = login('+91' + ten(el('loMobile')), el('loPass').value);
    else if (form.id === 'renew') job = call('RespondToAuthChallenge', { ChallengeName: 'NEW_PASSWORD_REQUIRED', ClientId: client, Session: waiting.session, ChallengeResponses: { USERNAME: waiting.user, NEW_PASSWORD: el('rePass').value } })
      .catch(function (e) { if (e.why === 'NotAuthorizedException') { waiting = null; view(); el('loPass').focus(); } throw e; });
    else {
      var number = '+91' + ten(el('suMobile')), pass = el('suPass').value;
      job = call('SignUp', { ClientId: client, Username: number, Password: pass, UserAttributes: [{ Name: 'name', Value: el('suName').value.trim() }, { Name: 'custom:agreed', Value: new Date().toISOString() }] })
        .then(function () { return login(number, pass); });
    }
    job.then(enter).then(function () { out.innerHTML = ''; }, function (e) { out.innerHTML = SAY[e.why] || SAY.other; }).then(function () { go.disabled = false; });
  }
  box.querySelector('[data-out]').addEventListener('click', function () {
    var s = saved(); sessionStorage.removeItem(KEY); view(); show('login', true);
    if (s) call('GlobalSignOut', { AccessToken: s.token }).catch(function () {}).then(function () {
      /* on a shared phone the next person must not get into this account, so the login domain has to forget it too */
      if (s.via && domain) location.assign(domain + '/logout?' + new URLSearchParams({ client_id: client, logout_uri: back }));
    });
  });
  [].forEach.call(box.querySelectorAll('[data-show]'), function (b) {
    b.addEventListener('click', function () { var i = el(b.dataset.show), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); });
  });
  /* Google and Facebook. Cognito sends the person there and back to this page with a one-time code, which only this tab can use (PKCE).
     Shown on aikisaan.com only when set up; on the test site they show, but do nothing. */
  var TRIP = 'aikisaan-trip', domain = box.dataset.domain, back = location.origin + '/login.html', vias = box.querySelector('[data-vias]'), viaOut = vias.querySelector('[data-answer]');
  var ready = domain ? box.dataset.social.split(' ') : [], open = 0;
  function secret() { return b64(crypto.getRandomValues(new Uint8Array(32))); }
  function b64(bytes) { return btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function busy(on) { [].forEach.call(vias.querySelectorAll('button'), function (b) { b.disabled = on; }); }
  [].forEach.call(vias.querySelectorAll('[data-via]'), function (b) {
    b.hidden = !!client && ready.indexOf(b.dataset.via) < 0; if (!b.hidden) open++;
    b.addEventListener('click', function () {
      if (!client) { viaOut.innerHTML = SAY.closed; return; }
      viaOut.innerHTML = SAY.wait; busy(true);
      var trip = { state: secret(), proof: secret(), via: b.dataset.via };
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(trip.proof)).then(function (h) {
        sessionStorage.setItem(TRIP, JSON.stringify(trip));
        location.assign(domain + '/oauth2/authorize?' + new URLSearchParams({ identity_provider: trip.via, response_type: 'code', client_id: client, redirect_uri: back, scope: 'openid profile aws.cognito.signin.user.admin', state: trip.state, code_challenge_method: 'S256', code_challenge: b64(new Uint8Array(h)) }));
      }).catch(function () { viaOut.innerHTML = SAY.other; busy(false); });
    });
  });
  vias.hidden = !open;
  window.addEventListener('pageshow', function (e) { if (e.persisted) { viaOut.innerHTML = ''; busy(false); } });
  function returned() {
    var q = new URLSearchParams(location.search), code = q.get('code'), trip = null;
    if (!client || !domain || !(code || q.get('error'))) return;
    history.replaceState(null, '', location.pathname);
    try { trip = JSON.parse(sessionStorage.getItem(TRIP)); } catch (e) {}
    sessionStorage.removeItem(TRIP);
    if (!code || !trip || trip.state !== q.get('state')) { viaOut.innerHTML = SAY.cancelled; return; }
    viaOut.innerHTML = SAY.wait; busy(true);
    fetch(domain + '/oauth2/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'authorization_code', client_id: client, code: code, redirect_uri: back, code_verifier: trip.proof }) })
      .catch(function () { throw { why: 'offline' }; })
      .then(function (r) { if (!r.ok) throw { why: 'other' }; return r.json(); })
      .then(function (d) { enter({ via: trip.via, AuthenticationResult: { AccessToken: d.access_token, IdToken: d.id_token, ExpiresIn: d.expires_in } }); viaOut.innerHTML = ''; })
      .catch(function (e) { viaOut.innerHTML = SAY[e.why] || SAY.other; })
      .then(function () { busy(false); });
  }
  view(); returned();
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
