(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const STORAGE_KEY = 'tools-dz-quran-khatma-v1';
  const engine = window.QuranKhatmaEngine;
  if (!engine) {
    $('qkp-error').hidden = false;
    $('qkp-error').textContent = 'تعذر تحميل محرك الحسابات. حدّث الصفحة وحاول مرة أخرى.';
    return;
  }

  const state = { plan: null, completed: new Set(), visibleDays: 30 };
  const number = value => new Intl.NumberFormat('ar-DZ').format(value);
  const localISODate = () => {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  };
  const formatDate = value => {
    if (!value) return '';
    const date = new Date(value + 'T12:00:00');
    return new Intl.DateTimeFormat('ar-DZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  };
  const keyFor = (day, prayer) => day + ':' + prayer;
  const segmentsText = segments => segments.map(segment =>
    'الختمة ' + number(segment.khatma) + ': ص ' + number(segment.fromPage) +
    (segment.toPage === segment.fromPage ? '' : '–' + number(segment.toPage))
  ).join('، ');

  function save() {
    if (!state.plan) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        settings: {
          days: state.plan.days,
          khatmas: state.plan.khatmas,
          startPage: state.plan.startPage,
          startDate: state.plan.startDate || ''
        },
        completed: Array.from(state.completed)
      }));
    } catch (_) {
      showMessage('تعذر حفظ التقدم. تحقق من مساحة التخزين وإعدادات الخصوصية في المتصفح.');
    }
  }

  function showMessage(message) {
    const error = $('qkp-error');
    error.textContent = message;
    error.hidden = false;
  }
  function clearMessage() { $('qkp-error').hidden = true; $('qkp-error').textContent = ''; }

  function readSettings() {
    return {
      days: Number($('qkp-days').value),
      khatmas: Number($('qkp-khatmas').value),
      startPage: Number($('qkp-start-page').value),
      startDate: $('qkp-start-date').value || null
    };
  }
  function fillSettings(settings) {
    $('qkp-days').value = settings.days;
    $('qkp-khatmas').value = settings.khatmas;
    $('qkp-start-page').value = settings.startPage;
    $('qkp-start-date').value = settings.startDate || '';
  }

  function renderSummary() {
    const plan = state.plan;
    const totalCompleted = plan.schedule.reduce((sum, day) => sum + day.prayers.reduce((daySum, prayer) =>
      daySum + (state.completed.has(keyFor(day.day, prayer.id)) ? prayer.pageCount : 0), 0), 0);
    const percentage = plan.totalPages ? Math.round(totalCompleted / plan.totalPages * 100) : 0;
    $('qkp-total').textContent = number(plan.totalPages);
    $('qkp-daily').textContent = number(Math.round(plan.dailyAverage * 10) / 10);
    $('qkp-duration').textContent = number(plan.days);
    $('qkp-percent').textContent = number(percentage) + '٪';
    $('qkp-completed').textContent = number(totalCompleted) + ' من ' + number(plan.totalPages) + ' صفحة';
    $('qkp-progress-value').textContent = number(percentage) + '٪';
    $('qkp-progress-caption').textContent = percentage === 100
      ? 'أتممت جميع صفحات الخطة. تقبّل الله منك.'
      : 'أنجزت ' + number(totalCompleted) + ' صفحة، والمتبقي ' + number(plan.totalPages - totalCompleted) + ' صفحة.';
    $('qkp-progress-fill').style.width = percentage + '%';
    $('qkp-progress-bar').setAttribute('aria-valuenow', String(percentage));
  }

  function renderSchedule() {
    const container = $('qkp-schedule');
    const fragment = document.createDocumentFragment();
    const schedule = state.plan.schedule;
    const shown = Math.min(state.visibleDays, schedule.length);

    schedule.slice(0, shown).forEach(day => {
      const completedPages = day.prayers.reduce((sum, prayer) =>
        sum + (state.completed.has(keyFor(day.day, prayer.id)) ? prayer.pageCount : 0), 0);
      const allDone = day.prayers.every(prayer => prayer.pageCount === 0 || state.completed.has(keyFor(day.day, prayer.id)));
      const details = document.createElement('details');
      details.className = 'qkp-day';
      details.open = day.day === 1 || !allDone;
      const summary = document.createElement('summary');
      const title = document.createElement('span');
      title.className = 'qkp-day-title';
      const badge = document.createElement('span');
      badge.className = 'qkp-day-number';
      badge.textContent = number(day.day);
      const textWrap = document.createElement('span');
      const titleText = document.createElement('strong');
      titleText.textContent = 'اليوم ' + number(day.day);
      const dateText = document.createElement('small');
      dateText.textContent = day.date ? formatDate(day.date) : 'اليوم ' + number(day.day) + ' من الخطة';
      textWrap.append(titleText, dateText);
      title.append(badge, textWrap);
      const meta = document.createElement('span');
      meta.className = 'qkp-day-meta';
      const doneLabel = document.createElement('span');
      doneLabel.className = allDone ? 'qkp-day-complete' : '';
      doneLabel.textContent = allDone ? 'مكتمل' : number(completedPages) + ' / ' + number(day.pageCount);
      const pageLabel = document.createElement('strong');
      pageLabel.textContent = number(day.pageCount) + ' صفحة';
      meta.append(doneLabel, pageLabel);
      summary.append(title, meta);
      details.appendChild(summary);

      const prayers = document.createElement('div');
      prayers.className = 'qkp-prayers';
      day.prayers.forEach(prayer => {
        const id = 'qkp-check-' + day.day + '-' + prayer.id;
        const item = document.createElement('div');
        const checked = state.completed.has(keyFor(day.day, prayer.id));
        item.className = 'qkp-prayer' + (checked ? ' is-done' : '');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = id;
        checkbox.checked = checked;
        checkbox.disabled = prayer.pageCount === 0;
        checkbox.dataset.day = String(day.day);
        checkbox.dataset.prayer = prayer.id;
        checkbox.setAttribute('aria-label', 'إتمام ورد ' + prayer.label + ' لليوم ' + number(day.day));
        const label = document.createElement('label');
        label.htmlFor = id;
        const prayerName = document.createElement('strong');
        prayerName.textContent = prayer.label;
        const count = document.createElement('small');
        count.textContent = prayer.pageCount ? number(prayer.pageCount) + ' صفحة' : 'لا صفحات';
        const segments = document.createElement('span');
        segments.className = 'qkp-segments';
        segments.textContent = prayer.pageCount ? segmentsText(prayer.segments) : '—';
        label.append(prayerName, count, segments);
        item.append(checkbox, label);
        prayers.appendChild(item);
      });
      details.appendChild(prayers);
      const dayFooter = document.createElement('div');
      dayFooter.className = 'qkp-pages';
      dayFooter.textContent = 'نطاق صفحات اليوم: ' + segmentsText(day.segments);
      details.appendChild(dayFooter);
      fragment.appendChild(details);
    });
    container.replaceChildren(fragment);

    if (shown < schedule.length) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'btn btn-secondary qkp-load-more';
      more.textContent = 'عرض الأيام التالية (' + number(Math.min(30, schedule.length - shown)) + ')';
      more.addEventListener('click', () => {
        state.visibleDays = Math.min(state.visibleDays + 30, schedule.length);
        renderSchedule();
      });
      container.appendChild(more);
    }
  }

  function renderAll() {
    renderSummary();
    renderSchedule();
  }

  function createPlan(settings, resetProgress) {
    clearMessage();
    try {
      const plan = engine.buildPlan(settings);
      state.plan = plan;
      if (resetProgress) state.completed.clear();
      state.visibleDays = 30;
      fillSettings({
        days: plan.days,
        khatmas: plan.khatmas,
        startPage: plan.startPage,
        startDate: plan.startDate || ''
      });
      renderAll();
      save();
    } catch (error) {
      showMessage(error && error.message ? error.message : 'تعذر إنشاء الخطة. راجع القيم المدخلة.');
    }
  }

  $('qkp-form').addEventListener('submit', event => {
    event.preventDefault();
    createPlan(readSettings(), true);
  });

  $('qkp-reset-plan').addEventListener('click', () => {
    const defaults = { days: 30, khatmas: 1, startPage: 1, startDate: localISODate() };
    fillSettings(defaults);
    createPlan(defaults, true);
  });

  $('qkp-schedule').addEventListener('change', event => {
    const input = event.target;
    if (!input.matches('input[type="checkbox"][data-day][data-prayer]')) return;
    const key = keyFor(Number(input.dataset.day), input.dataset.prayer);
    if (input.checked) state.completed.add(key);
    else state.completed.delete(key);
    const item = input.closest('.qkp-prayer');
    if (item) item.classList.toggle('is-done', input.checked);
    save();
    renderAll();
  });

  $('qkp-expand-all').addEventListener('click', () => {
    $('qkp-schedule').querySelectorAll('.qkp-day').forEach(day => { day.open = true; });
  });
  $('qkp-collapse-all').addEventListener('click', () => {
    $('qkp-schedule').querySelectorAll('.qkp-day').forEach(day => { day.open = false; });
  });
  // Expand the complete schedule for printing, including days beyond the
  // 30-day progressive screen view. Restore the previous view after printing.
  let visibleDaysBeforePrint = null;
  window.addEventListener('beforeprint', () => {
    if (!state.plan) return;
    visibleDaysBeforePrint = state.visibleDays;
    state.visibleDays = state.plan.days;
    renderSchedule();
    $('qkp-schedule').querySelectorAll('.qkp-day').forEach(day => { day.open = true; });
  });
  window.addEventListener('afterprint', () => {
    if (visibleDaysBeforePrint === null) return;
    state.visibleDays = visibleDaysBeforePrint;
    visibleDaysBeforePrint = null;
    renderSchedule();
  });

  $('qkp-print').addEventListener('click', () => window.print());

  $('qkp-help').addEventListener('click', () => {
    const panel = $('qkp-help-panel');
    const open = panel.hidden;
    panel.hidden = !open;
    $('qkp-help').setAttribute('aria-expanded', String(open));
  });

  $('qkp-share').addEventListener('click', async () => {
    const plan = state.plan;
    const done = plan.schedule.reduce((sum, day) => sum + day.prayers.reduce((value, prayer) =>
      value + (state.completed.has(keyFor(day.day, prayer.id)) ? prayer.pageCount : 0), 0), 0);
    const message = 'خطة ختمة القرآن الكريم\n' +
      'عدد الختمات: ' + number(plan.khatmas) + '\n' +
      'المدة: ' + number(plan.days) + ' يومًا\n' +
      'إجمالي الصفحات: ' + number(plan.totalPages) + '\n' +
      'الإنجاز الحالي: ' + number(done) + ' من ' + number(plan.totalPages) + ' صفحة\n' +
      window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: 'خطة ختمة القرآن الكريم', text: message, url: window.location.href }); return; }
      catch (error) { if (error && error.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(message);
      const button = $('qkp-share');
      const old = button.innerHTML;
      button.textContent = 'تم نسخ ملخص الخطة';
      window.setTimeout(() => { button.innerHTML = old; }, 2200);
    } catch (_) {
      showMessage('تعذرت المشاركة أو النسخ تلقائيًا. يمكنك نسخ رابط الصفحة يدويًا.');
    }
  });

  function restore() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (_) {}
    if (saved && saved.version === 1 && saved.settings) {
      try {
        state.completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter(value => /^\d+:(fajr|dhuhr|asr|maghrib|isha)$/.test(value)) : []);
        createPlan(saved.settings, false);
        return;
      } catch (_) {}
    }
    const defaults = { days: 30, khatmas: 1, startPage: 1, startDate: localISODate() };
    createPlan(defaults, true);
  }

  $('current-year').textContent = String(new Date().getFullYear());
  restore();
})();
