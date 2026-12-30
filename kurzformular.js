/* Nordic Awareness – gemeinsames Skript für die kurzen Formulare „Buch-Interesse“ und „Gesundheitsspanne“.
   Gesendet wird an unseren eigenen Empfang auf kinkerlitzchen.info (weiter an Agent OS in Boost.space). Keine Analyse, keine Cookies. */
window.kurzformular = function (form, o) {
  var API = 'https://kinkerlitzchen.info/kontakt/seiten.php';
  var btn = form.querySelector('button[type=submit]'), label = btn.textContent, frage = form.querySelector('[data-frage]'), antwort = form.elements.aufgabe;
  var task = null, busy = false, last = '', id = '';
  function val(n) { var e = form.elements[n]; return e && e.value ? e.value.trim() : ''; }
  function request(q, data) {
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 18000);
    var opt = { method: data ? 'POST' : 'GET', credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal: ctl.signal };
    if (data) { opt.headers = { 'Content-Type': 'application/json' }; opt.body = JSON.stringify(data); }
    return fetch(API + q, opt).then(function (r) {
      return r.json().then(function (j) { if (r.ok && j.ok) return j; throw new Error('request'); });
    }).finally(function () { clearTimeout(timer); });
  }
  function neueAufgabe() {
    task = null; btn.disabled = true; antwort.value = ''; frage.textContent = 'lädt …';
    return request('?challenge=1').then(function (d) { task = d; frage.textContent = d.a + ' + ' + d.b + ' ='; btn.disabled = false; })
      .catch(function () { frage.textContent = 'nicht verfügbar'; o.fehler(); });
  }
  function beleg(ticket, n) {
    return new Promise(function (ok) { setTimeout(ok, n < 5 ? 1400 : 2300); }).then(function () { return request('?status=1', { ticket: ticket }); })
      .then(function (r) { return r.state === 'waiting' && n < 15 ? beleg(ticket, n + 1) : r.state; });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy || !task || val('website')) return;
    var thema = o.thema();
    if (!thema) return;
    antwort.setCustomValidity(Number(antwort.value) === task.a + task.b ? '' : 'Die Rechenaufgabe stimmt noch nicht.');
    if (!form.reportValidity()) return;
    var data = { source: o.quelle, first: val('vorname'), last: val('nachname'), email: val('email'), phone: '', company: '', message: val('nachricht'), callback: false,
      privacy: form.elements.datenschutz.checked, seminar: thema, titel: '', gruppe: '', ort_termin: '', newsletter: false, buchung: null };
    var now = JSON.stringify(data);
    if (now !== last) { id = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); last = now; }
    data.id = id; data.website = ''; data.challenge = task.challenge; data.answer = Number(antwort.value);
    busy = true; btn.disabled = true; btn.textContent = 'Wird gesendet …';
    request('', data).then(function (r) { return beleg(r.ticket, 0); }).then(function (state) {
      if (state !== 'stored') throw new Error('state');
      o.fertig();
    }).catch(function () { o.fehler(); return neueAufgabe(); }).then(function () { busy = false; btn.textContent = label; });
  });
  antwort.addEventListener('input', function () { antwort.setCustomValidity(''); });
  if ('IntersectionObserver' in window) {
    var w = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { w.disconnect(); neueAufgabe(); } }, { rootMargin: '600px' });
    btn.disabled = true; w.observe(form);
  } else neueAufgabe();
};
