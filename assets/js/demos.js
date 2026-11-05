/* =========================================================================
   KI für meinen Betrieb – Interaktive Demos
   -------------------------------------------------------------------------
   Alle Gesprächsverläufe stehen unten im Objekt DEMOS. Texte können dort
   einfach geändert werden. Mögliche Schritte:

     { sys: 'Text' }                 kleine Systemzeile (z. B. Uhrzeit)
     { bot: 'Text' }                 Nachricht des Bots (mit Tipp-Animation)
     { user: 'Text' }                Nachricht des Kunden
     { chips: ['A','B'], pick: 1 }   Auswahlknöpfe; Knopf Nr. 1 wird "angetippt"
     { file: 'Dateiname.pdf' }       Kunde schickt eine Datei
     { card: function () {...} }     Ergebnis-Karte (Kalender, E-Mail, Zusammenfassung)
     { call: true }                  (nur Handy) Anruf, bei dem niemand rangeht
     { ring: true }                  (Telefon) Anruf klingelt, KI-Assistent nimmt an
     { hangup: true }                (Telefon) Gespräch wird beendet
     { wait: 800 }                   kurze Pause in Millisekunden

   Läuft komplett im Browser, ohne Server.
   ========================================================================= */
(function () {
  'use strict';

  var BETRIEB = 'Autowerkstatt Müller';

  /* ---------- Hilfsfunktionen für Ergebnis-Karten ---------- */
  function resultCard(opts) {
    var rows = (opts.rows || []).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
    return '<div class="result ' + (opts.cls || '') + '">' +
      '<div class="result-head"><svg class="icon"><use href="#' + opts.icon + '"/></svg>' + opts.label + '</div>' +
      (opts.title ? '<div class="result-title">' + opts.title + '</div>' : '') +
      (opts.text ? '<div>' + opts.text + '</div>' : '') +
      (rows ? '<dl>' + rows + '</dl>' : '') +
      '</div>';
  }

  /* ---------- Die vier Demos ---------- */
  var DEMOS = {
    chat: {
      title: 'Kundenchat-Bot',
      text: 'Der Chat sitzt unten rechts auf Ihrer Website. Er beantwortet die Fragen, die sonst am Telefon landen – mit Ihren Öffnungszeiten, Preisen und Leistungen.',
      scenario: 'Sonntagabend, die Werkstatt ist geschlossen. Ein Kunde hat Fragen zu Öffnungszeiten, Preisen und einem Problem an seinem Auto.',
      device: 'chat',
      head: BETRIEB, sub: 'Digitaler Assistent · antwortet sofort',
      steps: [
        { sys: 'Sonntag, 22:47 Uhr' },
        { bot: 'Guten Abend! Ich bin der digitale Assistent der Autowerkstatt Müller. Wie kann ich Ihnen helfen?' },
        { user: 'Haben Sie samstags geöffnet?' },
        { bot: 'Ja, samstags sind wir von 9 bis 13 Uhr für Sie da, montags bis freitags von 7:30 bis 18 Uhr.' },
        { user: 'Was kostet ein Ölwechsel beim VW Golf?' },
        { bot: 'Ein Ölwechsel inklusive Ölfilter kostet beim Golf je nach Motor zwischen 89 € und 129 €. Den genauen Preis nennen wir Ihnen nach einem kurzen Blick auf Ihr Fahrzeug.' },
        { user: 'Seit gestern quietscht es beim Bremsen. Ist das schlimm?' },
        { bot: 'Das kann ich aus der Ferne nicht sicher beurteilen – das sollte sich ein Mechaniker ansehen. Ich gebe Ihr Anliegen gern an das Team weiter. Unter welcher Nummer erreichen wir Sie morgen früh?' },
        { user: '0176 1234567' },
        { bot: 'Danke, ist notiert. Herr Müller ruft Sie morgen bis 9 Uhr zurück. Bitte fahren Sie bis dahin vorsichtig.' },
        { card: function () {
            return resultCard({ cls: 'result--ok', icon: 'i-forward', label: 'An die Werkstatt weitergeleitet',
              title: 'Rückruf: Bremsen quietschen', rows: [['Telefon', '0176 1234567'], ['Bis', 'Montag, 9:00 Uhr']] });
          } }
      ]
    },

    termin: {
      title: 'Terminbuchungs-Bot',
      text: 'Kunden suchen sich selbst einen freien Termin aus. Der Bot schaut in Ihren Google-Kalender, trägt den Termin ein und verschickt die Bestätigung.',
      scenario: 'Ein Kunde möchte vor dem ersten Frost seine Winterreifen montieren lassen – und will dafür nicht anrufen.',
      device: 'chat',
      head: BETRIEB, sub: 'Online-Terminbuchung',
      steps: [
        { bot: 'Hallo! Ich helfe Ihnen, einen Termin zu buchen. Worum geht es?' },
        { chips: ['Inspektion', 'Reifenwechsel', 'HU / AU', 'Etwas anderes'], pick: 1 },
        { bot: 'Ein Reifenwechsel dauert etwa 30 Minuten. Das sind die nächsten freien Termine:' },
        { chips: ['Di · 08:00', 'Di · 14:30', 'Mi · 10:00', 'Do · 07:30'], pick: 2, echo: 'Mittwoch, 10:00 Uhr' },
        { bot: 'Gern. Auf welchen Namen darf ich buchen, und an welche E-Mail-Adresse soll die Bestätigung gehen?' },
        { user: 'Thomas Becker, t.becker@example.de' },
        { bot: 'Erledigt! Ihr Termin am Mittwoch um 10:00 Uhr ist gebucht. Die Bestätigung ist unterwegs. Falls Ihre Räder Felgenschlösser haben, bringen Sie bitte den Adapter mit.' },
        { card: function () {
            return resultCard({ cls: 'result--calendar', icon: 'i-calendar', label: 'Google Kalender · ' + BETRIEB,
              title: 'Reifenwechsel – Thomas Becker', rows: [['Wann', 'Mittwoch, 10:00 – 10:30 Uhr'], ['Kontakt', 't.becker@example.de']] });
          } },
        { card: function () {
            return resultCard({ icon: 'i-mail', label: 'E-Mail an den Kunden',
              title: 'Ihre Terminbestätigung', text: 'Guten Tag, Herr Becker! Ihr Termin für den Reifenwechsel am Mittwoch um 10:00 Uhr ist bestätigt. Ihre Autowerkstatt Müller' });
          } }
      ]
    },

    anruf: {
      title: 'Telefon-Assistent',
      text: 'Wenn Sie nicht rangehen können, nimmt der KI-Assistent den Anruf nach ein paar Klingeltönen an. Er fragt das Anliegen ab, hält alles fest und schickt Ihnen eine Zusammenfassung zum Zurückrufen.',
      scenario: 'Herr Müller liegt unter einem Auto, als das Telefon klingelt. Der Anrufer braucht dringend neue Winterreifen.',
      device: 'call',
      head: BETRIEB, sub: 'Mobil · 0151 2345678',
      steps: [
        { ring: true },
        { bot: 'Autowerkstatt Müller, guten Tag! Hier spricht der digitale Telefonassistent – ich bin eine KI. Das Team ist gerade in der Werkstatt. Wie kann ich Ihnen helfen?' },
        { user: 'Hallo, ich bräuchte bis Freitag neue Winterreifen für meinen Skoda Octavia.' },
        { bot: 'Gern. Haben Sie die Reifen schon, oder sollen wir welche besorgen?' },
        { user: 'Bitte besorgen. Größe 205/55 R16.' },
        { bot: 'Notiert: 205/55 R16 für einen Skoda Octavia, bis Freitag. Darf Herr Müller Sie unter dieser Nummer zurückrufen?' },
        { user: 'Ja, gerne.' },
        { bot: 'Danke! Herr Müller ruft Sie heute bis 16 Uhr mit einem Angebot zurück. Auf Wiederhören!' },
        { hangup: true },
        { card: function () {
            return resultCard({ cls: 'result--ok', icon: 'i-clipboard', label: 'Zusammenfassung an Herrn Müller',
              title: 'Rückruf bis 16:00 Uhr', rows: [['Anliegen', 'Winterreifen besorgen und montieren'], ['Fahrzeug', 'Skoda Octavia, 205/55 R16'], ['Bis', 'Freitag'], ['Telefon', '0151 2345678']] });
          } }
      ]
    },

    bewerbung: {
      title: 'Bewerbungs-Bot',
      text: 'Bewerber können sich in zwei Minuten bewerben – auch ohne Anschreiben. Der Bot stellt Ihre Vorab-Fragen und legt Ihnen eine kurze Zusammenfassung vor.',
      scenario: 'Ein Kfz-Mechatroniker sieht abends die Stellenanzeige auf dem Handy und bewirbt sich direkt.',
      device: 'chat',
      head: BETRIEB, sub: 'Karriere · Bewerbung in 2 Minuten',
      steps: [
        { bot: 'Schön, dass Sie sich für die Autowerkstatt Müller interessieren! Für welche Stelle möchten Sie sich bewerben?' },
        { chips: ['Kfz-Mechatroniker/in', 'Ausbildung', 'Aushilfe'], pick: 0 },
        { bot: 'Haben Sie eine abgeschlossene Ausbildung als Kfz-Mechatroniker/in?' },
        { user: 'Ja, abgeschlossen 2019. Danach war ich 4 Jahre in einem Autohaus.' },
        { bot: 'Ab wann könnten Sie bei uns anfangen?' },
        { user: 'Ab dem 1. Februar.' },
        { bot: 'Haben Sie einen Führerschein der Klasse B?' },
        { chips: ['Ja', 'Nein'], pick: 0 },
        { bot: 'Danke! Möchten Sie noch einen Lebenslauf anhängen? Das ist freiwillig.' },
        { file: 'Lebenslauf_Kaya.pdf' },
        { bot: 'Ihre Bewerbung ist eingegangen. Herr Müller meldet sich innerhalb von drei Werktagen bei Ihnen.' },
        { card: function () {
            return resultCard({ cls: 'result--ok', icon: 'i-users', label: 'Neue Bewerbung · Zusammenfassung',
              title: 'Deniz Kaya – Kfz-Mechatroniker', rows: [['Ausbildung', 'abgeschlossen 2019'], ['Erfahrung', '4 Jahre Autohaus'], ['Start', 'ab 1. Februar'], ['Führerschein', 'Klasse B'], ['Unterlagen', 'Lebenslauf (PDF)']] });
          } }
      ]
    }
  };

  /* ---------- Ab hier: Abspiel-Logik (normalerweise keine Änderung nötig) ---------- */
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SPEED = reduced ? 0.25 : 1.5;   // größer = langsamer

  var deviceWrap = document.getElementById('demo-device');
  var tabs = document.querySelectorAll('.demo-tab');
  var panel = document.getElementById('demo-panel');
  var playBtn = document.getElementById('demo-play');
  var restartBtn = document.getElementById('demo-restart');
  if (!deviceWrap) return;

  var current = 'chat';
  var runId = 0;          // erhöht sich bei jedem Neustart, damit alte Abläufe abbrechen
  var state = 'idle';     // idle | running | done
  var body = null;        // Nachrichtenbereich des aktuellen Geräts
  var callScreen = null;
  var callTimer = null;   // Gesprächsdauer im Telefon-Demo
  var isCall = false;

  function icon(id) { return '<svg class="icon"><use href="#' + id + '"/></svg>'; }

  function sleep(ms, id) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () { id === runId ? resolve() : reject('abgebrochen'); }, ms * SPEED);
    });
  }

  function stopTimer() { if (callTimer) { clearInterval(callTimer); callTimer = null; } }

  function buildDevice(demo) {
    stopTimer();
    isCall = demo.device === 'call';
    if (isCall) {
      deviceWrap.innerHTML =
        '<div class="phone phone--call" aria-label="Beispiel: Telefonat mit dem KI-Assistenten">' +
          '<div class="phone-screen">' +
            '<div class="phone-notch"></div>' +
            '<div class="phone-status"><span>14:32</span><span>5G</span></div>' +
            '<div class="call-top"><span class="chat-avatar">' + icon('i-wrench') + '</span>' +
              '<strong>' + demo.head + '</strong><span class="call-status">' + demo.sub + '</span>' +
              '<span class="call-badge is-hidden">' + icon('i-bot') + 'KI-Telefonassistent</span></div>' +
            '<div class="chat-body call-transcript"></div>' +
            '<div class="call-actions"><span class="call-end">' + icon('i-phone') + '</span></div>' +
          '</div>' +
        '</div>';
      callScreen = deviceWrap.querySelector('.phone--call');
    } else if (demo.device === 'phone') {
      deviceWrap.innerHTML =
        '<div class="phone" aria-label="Beispiel: Handy des Anrufers">' +
          '<div class="phone-screen">' +
            '<div class="phone-notch"></div>' +
            '<div class="phone-status"><span>14:32</span><span>5G</span></div>' +
            '<div class="phone-head"><span class="chat-avatar">' + icon('i-wrench') + '</span><strong>' + demo.head + '</strong><span>' + demo.sub + '</span></div>' +
            '<div class="chat-body"></div>' +
            '<div class="call-screen is-hidden"><span class="chat-avatar">' + icon('i-wrench') + '</span>' +
              '<strong>' + demo.head + '</strong><span class="call-status"></span>' +
              '<span class="call-end">' + icon('i-phone') + '</span></div>' +
          '</div>' +
        '</div>';
      callScreen = deviceWrap.querySelector('.call-screen');
    } else {
      deviceWrap.innerHTML =
        '<div class="chat-window" aria-label="Beispiel: Chatfenster auf der Website">' +
          '<div class="chat-head"><span class="chat-avatar">' + icon('i-bot') + '</span>' +
            '<div><div class="chat-title">' + demo.head + '</div><div class="chat-sub">' + demo.sub + '</div></div></div>' +
          '<div class="chat-body"></div>' +
          '<div class="chat-input"><span>Nachricht schreiben …</span>' + icon('i-send') + '</div>' +
        '</div>';
      callScreen = null;
    }
    body = deviceWrap.querySelector('.chat-body');
  }

  function append(el) {
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }

  function msg(cls, text) {
    var el = document.createElement('div');
    el.className = 'msg ' + cls;
    el.textContent = text;
    return append(el);
  }

  async function runStep(step, id) {
    if (step.wait) { await sleep(step.wait, id); return; }

    if (step.sys) {
      var s = document.createElement('div');
      s.className = 'msg msg--system';
      s.innerHTML = icon('i-clock');
      s.appendChild(document.createTextNode(step.sys));
      append(s);
      await sleep(500, id);
      return;
    }

    if (step.ring) {
      var st = callScreen.querySelector('.call-status');
      callScreen.classList.add('is-ringing');
      st.textContent = 'Klingelt …';
      await sleep(2200, id);
      callScreen.classList.remove('is-ringing');
      callScreen.querySelector('.call-badge').classList.remove('is-hidden');
      var start = Date.now();
      var fmt = function () { var secs = Math.floor((Date.now() - start) / 1000); return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'); };
      st.textContent = 'Verbunden · ' + fmt();
      stopTimer();
      callTimer = setInterval(function () {
        if (id !== runId) { stopTimer(); return; }
        st.textContent = 'Verbunden · ' + fmt();
      }, 250);
      var info = document.createElement('div');
      info.className = 'msg msg--system';
      info.innerHTML = icon('i-phone');
      info.appendChild(document.createTextNode('Niemand frei – der KI-Assistent nimmt an'));
      append(info);
      await sleep(600, id);
      return;
    }

    if (step.hangup) {
      await sleep(500, id);
      stopTimer();
      var st2 = callScreen.querySelector('.call-status');
      st2.textContent = st2.textContent.replace('Verbunden', 'Anruf beendet');
      callScreen.classList.add('is-ended');
      var end = document.createElement('div');
      end.className = 'msg msg--system';
      end.innerHTML = icon('i-forward');
      end.appendChild(document.createTextNode('Zusammenfassung an die Werkstatt geschickt'));
      append(end);
      await sleep(700, id);
      return;
    }

    if (step.call) {
      var status = callScreen.querySelector('.call-status');
      callScreen.classList.remove('is-hidden');
      status.textContent = 'Wird angerufen …';
      await sleep(1800, id);
      status.textContent = 'Keine Antwort';
      await sleep(1100, id);
      callScreen.classList.add('is-hidden');
      var sys = document.createElement('div');
      sys.className = 'msg msg--system';
      sys.innerHTML = icon('i-phone-missed');
      sys.appendChild(document.createTextNode('Anruf nicht angenommen · 14:32'));
      append(sys);
      await sleep(900, id);
      return;
    }

    if (step.bot) {
      var t = document.createElement('div');
      t.className = isCall ? 'typing speaking' : 'typing';
      t.setAttribute('aria-label', isCall ? 'spricht' : 'schreibt');
      t.innerHTML = isCall ? '<i></i><i></i><i></i><i></i><i></i>' : '<i></i><i></i><i></i>';
      append(t);
      await sleep(Math.min(2000, 700 + step.bot.length * 10), id);
      t.remove();
      msg('msg--bot', step.bot).setAttribute('data-who', isCall ? 'KI-Assistent' : '');
      // Lesezeit: je länger die Nachricht, desto länger die Pause
      await sleep(800 + step.bot.length * 20, id);
      return;
    }

    if (step.user) {
      await sleep(700, id);
      msg('msg--user', step.user).setAttribute('data-who', isCall ? 'Anrufer' : '');
      await sleep(700 + step.user.length * 15, id);
      return;
    }

    if (step.chips) {
      var wrap = document.createElement('div');
      wrap.className = 'chips';
      step.chips.forEach(function (c) {
        var chip = document.createElement('span');
        chip.className = 'chip';
        chip.textContent = c;
        wrap.appendChild(chip);
      });
      append(wrap);
      await sleep(1300, id);
      wrap.children[step.pick].classList.add('is-picked');
      wrap.classList.add('is-done');
      await sleep(450, id);
      msg('msg--user', step.echo || step.chips[step.pick]);
      await sleep(400, id);
      return;
    }

    if (step.file) {
      await sleep(500, id);
      var f = msg('msg--user msg--file', '');
      f.innerHTML = icon('i-paperclip');
      f.appendChild(document.createTextNode(step.file));
      await sleep(400, id);
      return;
    }

    if (step.card) {
      await sleep(400, id);
      var holder = document.createElement('div');
      holder.innerHTML = step.card();
      append(holder.firstChild);
      await sleep(700, id);
    }
  }

  function setPlayLabel() {
    var label = state === 'running' ? 'Läuft …' : state === 'done' ? 'Nochmal abspielen' : 'Beispiel abspielen';
    playBtn.innerHTML = icon(state === 'done' ? 'i-restart' : 'i-play') + label;
    playBtn.disabled = state === 'running';
  }

  async function play() {
    var demo = DEMOS[current];
    var id = ++runId;
    buildDevice(demo);
    state = 'running';
    setPlayLabel();
    try {
      for (var i = 0; i < demo.steps.length; i++) await runStep(demo.steps[i], id);
      state = 'done';
      setPlayLabel();
    } catch (e) { /* Ablauf wurde durch Tab-Wechsel oder Neustart abgebrochen */ }
  }

  function select(key, autoplay) {
    if (!DEMOS[key]) return;
    current = key;
    runId++;  // laufende Demo abbrechen
    var demo = DEMOS[key];
    tabs.forEach(function (tab) {
      var on = tab.dataset.demo === key;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on) panel.setAttribute('aria-labelledby', tab.id);
    });
    document.getElementById('demo-heading').textContent = demo.title;
    document.getElementById('demo-text').textContent = demo.text;
    document.getElementById('demo-scenario').textContent = demo.scenario;
    buildDevice(demo);
    state = 'idle';
    setPlayLabel();
    if (autoplay) play();
  }

  /* Tabs: Klick und Pfeiltasten */
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { select(tab.dataset.demo, true); });
    tab.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      select(next.dataset.demo, true);
    });
  });

  playBtn.addEventListener('click', play);
  restartBtn.addEventListener('click', play);

  /* "Beispiel ansehen"-Buttons in den Bot-Karten */
  document.querySelectorAll('[data-demo-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      autoStarted = true;
      document.getElementById('demo').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      select(btn.dataset.demoOpen, true);
    });
  });

  /* Erste Demo startet automatisch, sobald der Bereich sichtbar wird */
  var autoStarted = false;
  select('chat', false);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !autoStarted) { autoStarted = true; play(); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(deviceWrap);
  }
})();
