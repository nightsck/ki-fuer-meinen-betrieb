/* =========================================================================
   KI für meinen Betrieb – allgemeine Seitenfunktionen
   - Header-Schatten beim Scrollen
   - Mobiles Menü
   - Dezentes Einblenden beim Scrollen
   - Kontaktformular (Versand über FormSubmit, Rückfall auf mailto:)
   ========================================================================= */
(function () {
  'use strict';

  /* E-Mail-Adresse, an die das Formular geht. Hier ändern, falls nötig. */
  var CONTACT_EMAIL = 'kifuermeinenbetrieb@gmail.com';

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

  /* --- Jahr im Footer --- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* --- Kontaktformular: verschickt die Anfrage über FormSubmit (formsubmit.co) --- */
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

      fetch('https://formsubmit.co/ajax/' + CONTACT_EMAIL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: 'Anfrage Erstgespräch – ' + v('betrieb'),
          _template: 'table',
          _captcha: 'false',
          _replyto: v('email'),
          _honey: form.elements['_honey'] ? form.elements['_honey'].value : '',
          Name: v('name'),
          Betrieb: v('betrieb'),
          Branche: v('branche'),
          Telefon: v('telefon'),
          'E-Mail': v('email'),
          Nachricht: v('nachricht')
        })
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok || String(res.d.success) !== 'true') throw new Error('send failed');
          form.reset();
          status.style.color = '#067647';
          status.textContent = 'Vielen Dank! Ihre Anfrage ist bei uns angekommen. Wir melden uns schnellstmöglich bei Ihnen.';
        })
        .catch(function () {
          status.style.color = '#b42318';
          status.textContent = 'Das Senden hat leider nicht geklappt. Wir öffnen stattdessen Ihr E-Mail-Programm – oder schreiben Sie uns direkt an ' + CONTACT_EMAIL + '.';
          mailtoFallback();
        })
        .then(function () { button.disabled = false; });
    });
  }
})();
