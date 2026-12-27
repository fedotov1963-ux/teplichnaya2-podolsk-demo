/* Массажный салон (Тепличная, 2) - демо: аккордеоны + онлайн-запись
   (услуга -> мастер -> дата/время -> контакты -> сводка; кнопка «Назад» на шагах 2-4;
   рабочие дни вт-сб, сеансы с 10:00 до 22:00; пн и вс - выходные). */
(function () {
  'use strict';

  /* ---------- Аккордеоны (прайс и FAQ) ---------- */
  document.querySelectorAll('.acc-item').forEach(function (item) {
    var head = item.querySelector('.acc-head');
    if (!head) return;
    head.addEventListener('click', function () {
      item.classList.toggle('open');
    });
  });

  /* ---------- Данные услуг (прайс из карточки на Яндекс Картах) ---------- */
  var SERVICES = [
    { name: 'Скульптурный массаж лица, 1 час', price: '2 000 ₽', mins: 60 },
    { name: 'Корректирующий массаж тела, 1 ч 15 мин', price: '3 000 ₽', mins: 75 },
    { name: 'Массаж тела, 1,5 часа', price: 'по запросу', mins: 90 },
    { name: 'Курс 10 сеансов (индивидуальная программа)', price: 'по запросу', mins: 60 }
  ];

  /* ---------- Данные мастеров (имя - из отзывов на Яндекс Картах) ---------- */
  var MASTERS = [
    { name: 'Любой мастер', tag: 'подберём время и программу под вашу задачу', mono: '★' },
    { name: 'Альфира', tag: 'скульптурный массаж лица и тела, личная методика', mono: 'А' }
  ];

  /* ---------- Состояние записи ---------- */
  var state = { step: 1, service: null, master: null, date: null, time: null, name: '', phone: '' };

  var steps = document.querySelectorAll('.bk-step');
  var dots = document.querySelectorAll('.bk-step-dot');

  function showStep(n) {
    state.step = n;
    steps.forEach(function (s) { s.hidden = (+s.getAttribute('data-step') !== n); });
    dots.forEach(function (d) {
      d.classList.toggle('is-on', +d.getAttribute('data-dot') <= Math.min(n, 4));
    });
    var box = document.getElementById('bookingBox');
    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Шаг 1: услуги ---------- */
  var svcBox = document.getElementById('bkServices');
  if (svcBox) {
    SERVICES.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bk-svc';
      b.innerHTML = '<span>' + s.name + '</span><span class="p">' + s.price + '</span>';
      b.addEventListener('click', function () {
        state.service = s;
        state.date = null;
        state.time = null;
        showStep(2);
      });
      svcBox.appendChild(b);
    });
  }

  /* ---------- Шаг 2: мастера ---------- */
  var mstBox = document.getElementById('bkMasters');
  if (mstBox) {
    MASTERS.forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bk-master';
      b.innerHTML = '<span class="bk-master-mono">' + m.mono + '</span>' +
        '<span class="bk-master-info"><b>' + m.name + '</b><span>' + m.tag + '</span></span>';
      b.addEventListener('click', function () {
        state.master = m;
        state.date = null;
        state.time = null;
        buildDays();
        showStep(3);
      });
      mstBox.appendChild(b);
    });
  }

  /* ---------- Шаг 3: дни и слоты (вт-сб, 10:00-22:00) ---------- */
  var DAYS = 14;
  var WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  function fmtDate(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function buildDays() {
    var box = document.getElementById('bkDays');
    var slots = document.getElementById('bkSlots');
    if (!box) return;
    box.innerHTML = '';
    slots.innerHTML = '<p class="bk-slots-empty">Выберите день - покажем свободное время</p>';
    var today = new Date();
    var added = 0;
    for (var i = 1; i <= DAYS * 2 && added < DAYS; i++) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      var wd = d.getDay();
      if (wd === 0 || wd === 1) continue; // вс и пн - выходные
      added++;
      (function (d) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'bk-day';
        b.innerHTML = '<b>' + d.getDate() + ' ' + MONTHS[d.getMonth()] + '</b><span>' + WD[d.getDay()] + '</span>';
        b.addEventListener('click', function () {
          state.date = fmtDate(d);
          state.time = null;
          box.querySelectorAll('.bk-day').forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          buildSlots();
        });
        box.appendChild(b);
      })(d);
    }
  }

  function buildSlots() {
    var box = document.getElementById('bkSlots');
    if (!box || !state.date || !state.service) return;
    box.innerHTML = '';
    var d = new Date(state.date + 'T00:00:00');
    var start = 10 * 60;     // салон работает 10:00-22:00 вт-сб
    var end = 22 * 60;
    var busyCount = 0;
    var total = 0;
    for (var t = start; t <= end; t += 30) {
      total++;
      var hh = ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + (t % 60)).slice(-2);
      var seed = state.date + '|' + state.service.name + '|' + (state.master ? state.master.name : '') + '|' + hh;
      var busy = (hashStr(seed) % 100) < 38;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bk-slot' + (busy ? ' is-busy' : '');
      b.textContent = hh;
      if (busy) { busyCount++; b.disabled = true; }
      else {
        b.addEventListener('click', function () {
          box.querySelectorAll('.bk-slot').forEach(function (x) { x.classList.remove('is-on'); });
          this.classList.add('is-on');
          state.time = this.textContent;
          showStep(4);
          renderSummary();
        });
      }
      box.appendChild(b);
    }
    if (busyCount >= total) {
      box.innerHTML = '<p class="bk-slots-empty">На этот день всё занято - выберите другой день</p>';
    }
  }

  /* ---------- Шаг 4: контакты и сводка ---------- */
  function renderSummary() {
    var el = document.getElementById('bkSummary');
    if (!el || !state.service) return;
    var d = state.date ? new Date(state.date + 'T00:00:00') : null;
    var dstr = d ? d.getDate() + ' ' + MONTHS[d.getMonth()] + ' (' + WD[d.getDay()] + ')' : '-';
    el.innerHTML =
      '<p><b>Услуга:</b> ' + state.service.name + '</p>' +
      '<p><b>Мастер:</b> ' + (state.master ? state.master.name : 'Любой') + '</p>' +
      '<p><b>Дата:</b> ' + dstr + '</p>' +
      '<p><b>Время:</b> ' + (state.time || '-') + '</p>' +
      '<p><b>Цена:</b> ' + state.service.price + '</p>';
  }

  function setError(msg) {
    var box = document.querySelector('.bk-form');
    var old = document.querySelector('.bk-error');
    if (old) old.remove();
    if (msg) {
      var p = document.createElement('p');
      p.className = 'bk-error';
      p.textContent = msg;
      box.appendChild(p);
    }
  }

  var confirmBtn = document.getElementById('bkConfirm');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', function () {
      var name = document.getElementById('bkName').value.trim();
      var phone = document.getElementById('bkPhone').value.replace(/[^\d+]/g, '');
      if (name.length < 2) { setError('Укажите имя'); return; }
      if (phone.replace(/\D/g, '').length < 10) { setError('Укажите телефон полностью, например +7 916 455-84-83'); return; }
      setError('');
      state.name = name;
      state.phone = phone;
      var comment = document.getElementById('bkComment').value.trim();
      var d = new Date(state.date + 'T00:00:00');
      var dstr = d.getDate() + ' ' + MONTHS[d.getMonth()];
      document.getElementById('bkDoneText').textContent =
        name + ', вы записаны: ' + state.service.name + ', мастер - ' + (state.master ? state.master.name : 'любой') +
        ', ' + dstr + ' в ' + state.time +
        ' (' + state.service.price + '). Мы перезвоним на ' + phone + ' для подтверждения.' +
        (comment ? ' Комментарий: «' + comment + '».' : '');
      showStep(5);
    });
  }

  /* ---------- Назад / ещё раз ---------- */
  document.querySelectorAll('[data-back]').forEach(function (b) {
    b.addEventListener('click', function () {
      showStep(+b.getAttribute('data-back'));
    });
  });
  var again = document.getElementById('bkAgain');
  if (again) {
    again.addEventListener('click', function () {
      state.service = null; state.master = null; state.date = null; state.time = null;
      document.getElementById('bkName').value = '';
      document.getElementById('bkPhone').value = '';
      document.getElementById('bkComment').value = '';
      showStep(1);
    });
  }
})();
