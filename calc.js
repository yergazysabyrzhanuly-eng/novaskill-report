/* Данные из ТЗ и все расчёты страницы. Без DOM, чтобы проверять отдельно (node calc.test.js). */
const DATA = {
  periods: {
    jun: { name: 'Июнь', inName: 'в июне', contacts: 92, hot: 9 },
    jul: { name: 'Июль', inName: 'в июле', contacts: 127, hot: 14 },
    aug: { name: 'Август', inName: 'в августе', contacts: 176, hot: 18 },
  },
  launch: { avg: 420, peak: 690, peakHot: 86 },
  evening: { share: 0.64, hours: 4 },
  team: { perShift: 9.2, activeHours: 6.2 },
  funnel: {
    warm: [100, 64, 18, 7],
    hot: [100, 82, 61, 43],
  },
  work: { hoursPerDay: 48, usefulHours: 7 }, // 48 ч относим к потоку августа
  reserve: 0.2, // допущение отчёта
};

// Часы работы для другого потока: пропорционально августу (допущение отчёта)
const hoursFor = (contacts) => DATA.work.hoursPerDay * contacts / DATA.periods.aug.contacts;
const needPerShift = (hours) => Math.ceil(hours / DATA.work.usefulHours);
// Отдел работает 7 дней, сотрудник daysPerWeek
const baseStaff = (perShift, daysPerWeek = 5) => Math.ceil(perShift * 7 / daysPerWeek);
const withReserve = (staff) => Math.ceil(staff * (100 + DATA.reserve * 100) / 100);

function shiftLoad(hours, managers) {
  const perPerson = hours / managers;
  const util = perPerson / DATA.work.usefulHours;
  const status = util > 1 ? 'deficit' : util >= 0.85 ? 'balance' : 'reserve';
  return { perPerson, util, status, need: needPerShift(hours) };
}

function flowByWindow(contacts) {
  const evening = contacts * DATA.evening.share;
  return {
    evening,
    eveningPerHour: evening / DATA.evening.hours,
    otherPerHour: (contacts - evening) / (24 - DATA.evening.hours),
  };
}

if (typeof module !== 'undefined') {
  module.exports = { DATA, hoursFor, needPerShift, baseStaff, withReserve, shiftLoad, flowByWindow };
}
