(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.QuranKhatmaEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_PAGES = 604;
  const PRAYERS = [
    { id: 'fajr', label: 'الفجر' },
    { id: 'dhuhr', label: 'الظهر' },
    { id: 'asr', label: 'العصر' },
    { id: 'maghrib', label: 'المغرب' },
    { id: 'isha', label: 'العشاء' }
  ];

  function integer(value, name, min, max) {
    const number = Number(value);
    if (!Number.isInteger(number) || number < min || number > max) {
      throw new RangeError(name + ' يجب أن يكون عددًا صحيحًا بين ' + min + ' و' + max + '.');
    }
    return number;
  }

  function validateDate(value) {
    if (value == null || value === '') return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new TypeError('تاريخ البداية غير صالح.');
    const date = new Date(value + 'T00:00:00.000Z');
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new TypeError('تاريخ البداية غير صالح.');
    }
    return value;
  }

  function distribute(total, buckets) {
    const count = integer(buckets, 'عدد الفترات', 1, 10000);
    const amount = integer(total, 'إجمالي الصفحات', 0, 10000000);
    const base = Math.floor(amount / count);
    const remainder = amount % count;
    return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
  }

  function addDays(dateString, days) {
    if (!dateString) return null;
    const date = new Date(dateString + 'T00:00:00.000Z');
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  // A khatma cycle is 604 consecutive reading pages from the chosen start page.
  // The physical mushaf page wraps from 604 to 1 without starting a new khatma.
  function getSegments(startPage, offset, count, pagesPerKhatma) {
    const segments = [];
    let consumed = 0;
    while (consumed < count) {
      const absoluteOffset = offset + consumed;
      const page = ((startPage - 1 + absoluteOffset) % pagesPerKhatma) + 1;
      const untilPhysicalWrap = pagesPerKhatma - page + 1;
      const untilKhatmaEnd = pagesPerKhatma - (absoluteOffset % pagesPerKhatma);
      const take = Math.min(count - consumed, untilPhysicalWrap, untilKhatmaEnd);
      segments.push({
        khatma: Math.floor(absoluteOffset / pagesPerKhatma) + 1,
        fromPage: page,
        toPage: page + take - 1,
        pageCount: take
      });
      consumed += take;
    }
    return segments;
  }

  function buildPlan(options) {
    const input = options || {};
    const pagesPerKhatma = integer(input.pagesPerKhatma == null ? DEFAULT_PAGES : input.pagesPerKhatma, 'عدد صفحات المصحف', 1, 10000);
    const days = integer(input.days == null ? 30 : input.days, 'عدد الأيام', 1, 3650);
    const khatmas = integer(input.khatmas == null ? 1 : input.khatmas, 'عدد الختمات', 1, 100);
    const startPage = integer(input.startPage == null ? 1 : input.startPage, 'صفحة البداية', 1, pagesPerKhatma);
    const startDate = validateDate(input.startDate);
    const totalPages = pagesPerKhatma * khatmas;
    const dailyCounts = distribute(totalPages, days);
    let offset = 0;

    const schedule = dailyCounts.map((pageCount, index) => {
      const date = addDays(startDate, index);
      const segments = getSegments(startPage, offset, pageCount, pagesPerKhatma);
      const prayerCounts = distribute(pageCount, PRAYERS.length);
      let prayerOffset = offset;
      const prayers = PRAYERS.map((prayer, prayerIndex) => {
        const count = prayerCounts[prayerIndex];
        const reading = {
          id: prayer.id,
          label: prayer.label,
          pageCount: count,
          segments: getSegments(startPage, prayerOffset, count, pagesPerKhatma)
        };
        prayerOffset += count;
        return reading;
      });

      const day = {
        day: index + 1,
        date,
        pageCount,
        prayers,
        segments,
        startOffset: offset,
        endOffset: offset + pageCount - 1
      };
      offset += pageCount;
      return day;
    });

    return {
      pagesPerKhatma,
      khatmas,
      days,
      startPage,
      startDate,
      totalPages,
      dailyAverage: totalPages / days,
      schedule
    };
  }

  return Object.freeze({
    DEFAULT_PAGES,
    PRAYERS: Object.freeze(PRAYERS.map(item => Object.freeze({ ...item }))),
    distribute,
    getSegments,
    buildPlan
  });
});
