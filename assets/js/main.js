/* =========================================================================
   KI für meinen Betrieb – allgemeine Seitenfunktionen
   - Header-Schatten beim Scrollen
   - Mobiles Menü
   - Dezentes Einblenden beim Scrollen
   - Kontaktformular (Versand über unseren Cloudflare Worker + Brevo, Rückfall auf mailto:)
   - Verlust-Rechner
   ========================================================================= */
(function () {
  'use strict';

  /* E-Mail-Adresse für den mailto:-Rückfall. Hier ändern, falls nötig. */
  var CONTACT_EMAIL = 'info@xn--ki-fr-meinen-betrieb-sec.de';
  /* Dieselbe Adresse in lesbarer Schreibweise, für Texte auf der Seite. */
  var CONTACT_EMAIL_TEXT = 'info@ki-für-meinen-betrieb.de';
  /* Unser eigener Worker nimmt das Formular an und schickt es per Mail (Brevo, EU). */
  var FORM_URL = 'https://primedetailing-chat.tom-schindler999.workers.dev/api/kontakt';

  /* --- Header: feine Linie, sobald gescrollt wird --- */
  var header = document.querySelector('.site-header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* --- Mobiles Menü --- */
  var toggle = document.querySelector('.menu-toggle');
  var mobileNav = document.getElementById('mobile-nav');
  if (toggle && mobileNav) {
    var setMenu = function (open) {
      mobileNav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
      toggle.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
    };
    toggle.addEventListener('click', function () { setMenu(!mobileNav.classList.contains('is-open')); });
    mobileNav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  /* --- Einblenden beim Scrollen --- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* --- Ablauf-Seite: Schritte färben sich ein, sobald man sie erreicht --- */
  var schritte = document.querySelectorAll('.ablauf-step');
  if (schritte.length) {
    var mag = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!('IntersectionObserver' in window) || mag) {
      schritte.forEach(function (el) { el.classList.add('is-reached'); });
    } else {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { entry.target.classList.add('is-reached'); io2.unobserve(entry.target); }
        });
      }, { rootMargin: '0px 0px -35% 0px', threshold: 0.01 });
      schritte.forEach(function (el) { io2.observe(el); });
    }
  }

  /* --- Jahr im Footer --- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* --- Kontaktformular: verschickt die Anfrage über unseren Worker --- */
  var form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = document.getElementById('form-status');
      var required = form.querySelectorAll('[required]');
      var firstInvalid = null;

      required.forEach(function (field) {
        var ok = field.type === 'checkbox' ? field.checked : field.value.trim() !== '';
        if (ok && field.type === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim());
        field.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        status.style.color = '#b42318';
        status.textContent = 'Bitte füllen Sie Name, Betrieb und E-Mail aus und bestätigen Sie den Datenschutzhinweis.';
        firstInvalid.focus();
        return;
      }

      var v = function (name) { return (form.elements[name].value || '').trim() || '–'; };
      var button = form.querySelector('button[type=submit]');
      var mailtoFallback = function () {
        var body =
          'Name: ' + v('name') + '\n' +
          'Betrieb: ' + v('betrieb') + '\n' +
          'Branche: ' + v('branche') + '\n' +
          'Telefon: ' + v('telefon') + '\n' +
          'E-Mail: ' + v('email') + '\n\n' +
          'Nachricht:\n' + v('nachricht');
        window.location.href = 'mailto:' + CONTACT_EMAIL +
          '?subject=' + encodeURIComponent('Anfrage Erstgespräch – ' + v('betrieb')) +
          '&body=' + encodeURIComponent(body);
      };

      button.disabled = true;
      status.style.color = '';
      status.textContent = 'Wird gesendet …';

      fetch(FORM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          name: v('name'),
          betrieb: v('betrieb'),
          branche: form.elements['branche'].value,
          telefon: form.elements['telefon'].value.trim(),
          email: v('email'),
          nachricht: form.elements['nachricht'].value.trim(),
          einwilligung: form.elements['f-consent'] ? form.elements['f-consent'].checked : document.getElementById('f-consent').checked,
          _honey: form.elements['_honey'] ? form.elements['_honey'].value : ''
        })
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok || res.d.ok !== true) throw new Error('send failed');
          form.reset();
          status.style.color = '#067647';
          status.textContent = 'Vielen Dank! Ihre Anfrage ist bei uns angekommen. Wir melden uns schnellstmöglich bei Ihnen.';
        })
        .catch(function () {
          status.style.color = '#b42318';
          status.textContent = 'Das Senden hat leider nicht geklappt. Wir öffnen stattdessen Ihr E-Mail-Programm. Sie können uns auch direkt an ' + CONTACT_EMAIL_TEXT + ' schreiben.';
          mailtoFallback();
        })
        .then(function () { button.disabled = false; });
    });
  }

  /* --- Verlust-Rechner: was verpasste Anrufe im Monat kosten --- */
  var rechner = document.getElementById('rechner');
  if (rechner) {
    var zahl = function (id) { var n = parseFloat(String(document.getElementById(id).value).replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
    var euro = function (n) { return Math.round(n).toLocaleString('de-DE') + ' €'; };
    var rechne = function () {
      var anrufe = zahl('r-anrufe'), wert = zahl('r-wert'), quote = Math.min(zahl('r-quote'), 100) / 100;
      var auftraege = anrufe * 4.33 * quote;
      document.getElementById('r-ergebnis').textContent = euro(auftraege * wert);
      document.getElementById('r-auftraege').textContent = auftraege.toLocaleString('de-DE', { maximumFractionDigits: 1 });
    };
    rechner.addEventListener('input', rechne);
    rechne();
  }
})();
