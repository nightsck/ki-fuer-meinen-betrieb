/* =========================================================================
   KI für meinen Betrieb – allgemeine Seitenfunktionen
   - Header-Schatten beim Scrollen
   - Mobiles Menü
   - Dezentes Einblenden beim Scrollen
   - Kontaktformular (vorerst per mailto:)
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

  /* --- Kontaktformular: öffnet das E-Mail-Programm mit vorausgefüllter Nachricht --- */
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
      var subject = 'Anfrage Erstgespräch – ' + v('betrieb');
      var body =
        'Name: ' + v('name') + '\n' +
        'Betrieb: ' + v('betrieb') + '\n' +
        'Branche: ' + v('branche') + '\n' +
        'Telefon: ' + v('telefon') + '\n' +
        'E-Mail: ' + v('email') + '\n\n' +
        'Nachricht:\n' + v('nachricht');

      window.location.href = 'mailto:' + CONTACT_EMAIL +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      status.style.color = '';
      status.textContent = 'Ihr E-Mail-Programm wurde geöffnet. Bitte senden Sie die Nachricht dort ab. Falls sich nichts geöffnet hat, schreiben Sie uns direkt an ' + CONTACT_EMAIL + '.';
    });
  }
})();
