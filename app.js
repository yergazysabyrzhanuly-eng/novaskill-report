{
  const $ = (id) => document.getElementById(id);
  const num = (x, d = 0) => x.toFixed(d).replace('.', ',');
  // Русское склонение: plural(3, 'человек', 'человека', 'человек')
  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return one;
    return a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };
  const state = { period: 'aug', kind: 'warm', day: 'normal', managers: 7 };

  function segment(id, key, render) {
    const buttons = $(id).querySelectorAll('button');
    const mark = () => buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === state[key]));
    buttons.forEach((b) => b.addEventListener('click', () => { state[key] = b.dataset.v; mark(); render(); }));
    mark();
  }

  const bar = (label, value, max, color, selected, text = value) =>
    `<div class="bar${selected ? ' sel' : ''}"><span>${label}</span><i style="width:${value / max * 100}%;background:var(--${color})"></i><b>${text}</b></div>`;

  /* Фигурки штата на первом экране */
  const person = '<svg viewBox="0 0 24 34" aria-hidden="true"><circle cx="12" cy="7" r="5.5"/><path d="M2 32V24a8 8 0 0 1 8-8h4a8 8 0 0 1 8 8v8z"/></svg>';
  $('people').innerHTML = [['on', 7, 'в смене каждый день'], ['off', 3, 'на выходном при графике 5/2'], ['spare', 2, 'резерв на отпуска, болезни и пики']]
    .map(([c, n, t]) => `<div class="${c}"><span>${person.repeat(n)}</span><p style="margin:0"><b>${n}</b> ${t}</p></div>`).join('');

  /* Период: KPI, графики потока, сутки, воронка */
  function renderPeriod() {
    const p = DATA.periods[state.period], base = DATA.periods.jun, w = flowByWindow(p.contacts);
    const delta = (now, was) => state.period === 'jun' ? 'точка отсчёта' : `+${num((now / was - 1) * 100)} % к июню`;
    $('kpis').innerHTML = [
      [p.contacts, 'тёплых контактов в день', delta(p.contacts, base.contacts)],
      [p.hot, 'горячих заявок в день', delta(p.hot, base.hot)],
      [num(w.evening), 'контактов с 18:30 до 22:30', '64 % дневного потока'],
      [num(p.contacts / p.hot, 1), 'тёплых контактов на одну горячую заявку', p.name],
    ].map(([v, t, d]) => `<div><dt>${t}</dt><dd>${v}</dd><small>${d}</small></div>`).join('');

    const months = Object.entries(DATA.periods);
    $('bars-warm').innerHTML = months.map(([k, m]) => bar(m.name, m.contacts, 690, k === state.period ? 'warm' : 'warm-soft', k === state.period)).join('')
      + bar('День запуска', DATA.launch.avg, 690, 'warm-soft') + bar('Максимум', DATA.launch.peak, 690, 'warm-soft');
    $('bars-hot').innerHTML = months.map(([k, m]) => bar(m.name, m.hot, 86, k === state.period ? 'hot' : 'hot-soft', k === state.period)).join('')
      + bar('Максимум', DATA.launch.peakHot, 86, 'hot-soft');

    document.querySelectorAll('[data-period-in]').forEach((e) => { e.textContent = p.inName; });
    const h = (v) => v / 40 * 100, x = (t) => t / 24 * 100;
    const slot = (a, b, v, c = '') => `<span class="slot ${c}" style="left:${x(a)}%;width:calc(${x(b - a)}% - 2px);height:${h(v)}%"></span>`;
    $('day').innerHTML = slot(0, 18.5, w.otherPerHour) + slot(18.5, 22.5, w.eveningPerHour, 'eve') + slot(22.5, 24, w.otherPerHour)
      + `<p class="val" style="margin:0;right:0;bottom:calc(${h(w.eveningPerHour)}% + 8px);text-align:right"><b>${num(w.eveningPerHour)} в час</b>с 18:30 до 22:30</p>`
      + `<p class="val" style="margin:0;left:0;bottom:calc(${h(w.otherPerHour)}% + 8px)"><b>${num(w.otherPerHour)} в час</b>в остальное время</p>`
      + [6, 12, 18.5, 22.5].map((t) => `<span class="tick" style="left:${x(t)}%">${Math.floor(t)}:${t % 1 ? '30' : '00'}</span>`).join('');
    renderFunnel();
  }

  /* Воронка */
  function renderFunnel() {
    const p = DATA.periods[state.period], hot = state.kind === 'hot', f = DATA.funnel[state.kind];
    const flow = hot ? p.hot : p.contacts;
    $('funnel-title').textContent = hot ? 'Из 100 горячих заявок полностью оплачивают 43' : 'Из 100 тёплых контактов полностью оплачивают 7';
    const names = [hot ? 'Горячие заявки' : 'Тёплые контакты', 'Начали диалог', 'Оформили заказ или внесли деньги', 'Полностью оплатили за 14 дней'];
    $('funnel-rows').innerHTML = names.map((n, i) =>
      `<div class="stage"><span>${n}</span><div class="track"><i style="width:${f[i] * 0.84}%;background:var(--${hot ? 'hot' : 'warm'})"></i><b>${f[i]}</b></div><small>≈ ${num(flow * f[i] / 100)} в день ${p.inName}</small></div>`).join('');
    $('funnel-note').textContent = hot
      ? 'Горячая заявка доходит до полной оплаты в 6 раз чаще тёплого контакта. Поэтому на неё нужно отвечать первой.'
      : 'Главная потеря происходит после начала диалога: из 64 человек заказ оформляют 18. Здесь важны скорость и повторные касания.';
  }

  /* Калькулятор */
  const days = {
    normal: { contacts: DATA.periods.aug.contacts, note: 'Август: 176 контактов, около 48 ч работы.' },
    launch: { contacts: DATA.launch.avg, note: 'Средний день запуска: 420 контактов, около 115 ч работы.' },
    peak: { contacts: DATA.launch.peak, note: 'Максимальный день: 690 контактов, около 188 ч работы.' },
  };
  const statuses = {
    deficit: ['Дефицит', '<path d="M12 4v10M12 19v.5"/>'],
    balance: ['Баланс', '<path d="M5 12.5l4.5 4.5L19 7"/>'],
    reserve: ['Резерв', '<path d="M12 5v14M5 12h14"/>'],
  };
  const OWN_STAFF = withReserve(baseStaff(needPerShift(DATA.work.hoursPerDay)));

  function advice(n, r) {
    const gap = r.need - n;
    if (state.day === 'normal') {
      if (r.status === 'deficit') return `Не хватает ${gap} ${plural(gap, 'менеджера', 'менеджеров', 'менеджеров')}. Часть обращений уйдёт на следующий день, и очередь начнёт расти.`;
      if (n === r.need) return 'Смена справляется, но запаса почти нет. Большинство должно работать вечером, когда приходит 64 % контактов.';
      if (r.status === 'balance') return 'Смена справляется, есть небольшой запас на неровный поток.';
      return `Обычный день закрыт с запасом. ${n > 12 ? 'Для ежедневной смены это лишние люди.' : 'Лишние часы полезны, только если смена стоит в вечернее окно.'}`;
    }
    if (n > OWN_STAFF) {
      const ext = n - OWN_STAFF;
      const tail = `Своих в штате ${OWN_STAFF}, значит, минимум ${ext} ${plural(ext, 'человека', 'человек', 'человек')} нужно взять у подрядчика.`;
      return r.status === 'deficit' ? `Не хватает ещё ${gap}. ${tail}` : tail;
    }
    return `Не хватает ${gap}. Своим штатом из ${OWN_STAFF} человек такой день не закрыть, нужен подрядчик.`;
  }

  function renderCalc() {
    const d = days[state.day], n = state.managers, r = shiftLoad(hoursFor(d.contacts), n);
    const [title, icon] = statuses[r.status];
    $('managers').value = n;
    $('managers-out').textContent = n;
    $('minus').disabled = n <= 4;
    $('plus').disabled = n >= 30;
    $('day-note').textContent = d.note;
    $('result').dataset.s = r.status;
    $('status').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${title}`;
    $('load').textContent = `${num(r.perPerson, 1)} ч`;
    $('gauge').style.width = `${Math.min(r.util * 50, 100)}%`;
    const facts = [
      ['Загрузка', `${num(r.util * 100)} %`],
      ['Контактов на человека', num(d.contacts / n)],
      ['Нужно в смене', r.need],
    ];
    if (state.day === 'normal') facts.push([`Штат для смены из ${n}: база и с резервом`, `${baseStaff(n)} и ${withReserve(baseStaff(n))}`]);
    $('calc-facts').innerHTML = facts.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    $('advice').textContent = advice(n, r);
  }
  const setManagers = (n) => { state.managers = Math.min(30, Math.max(4, n)); renderCalc(); };
  $('managers').addEventListener('input', (e) => setManagers(+e.target.value));
  $('minus').addEventListener('click', () => setManagers(state.managers - 1));
  $('plus').addEventListener('click', () => setManagers(state.managers + 1));

  /* Рекомендация: кнопка на первом экране открывает и прокручивает, кнопка в блоке ещё и сворачивает */
  const recButtons = document.querySelectorAll('[data-open-rec]');
  function setRec(open) {
    $('rec-body').hidden = !open;
    recButtons.forEach((b) => {
      b.setAttribute('aria-expanded', open);
      if ('toggle' in b.dataset) b.textContent = open ? 'Свернуть рекомендацию' : 'Показать рекомендацию';
    });
  }
  recButtons.forEach((b) => b.addEventListener('click', () => {
    if ('toggle' in b.dataset) return setRec($('rec-body').hidden);
    setRec(true);
    $('rec-body').focus({ preventScroll: true });
    $('rec').scrollIntoView();
  }));

  /* Команда подрядчика */
  const active = DATA.team.perShift * DATA.team.activeHours;
  $('bars-team').innerHTML = bar('Активность подрядчика', active, 60, 'warm', false, `${num(active)} ч`) + bar('Нужно работы', 48, 60, 'warm-soft', false, '48 ч');

  segment('period', 'period', renderPeriod);
  segment('kind', 'kind', renderFunnel);
  segment('dayType', 'day', renderCalc);
  renderPeriod();
  renderCalc();
}
