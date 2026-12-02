const $ = (s) => document.querySelector(s),
  today = new Date();
today.setHours(0, 0, 0, 0);
const rd = (k, f) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? f;
  } catch {
    return f;
  }
};
const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dp = (n) => {
  let d = new Date();
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const pd = (s) => new Date(s + 'T00:00:00'),
  days = (s) => Math.ceil((pd(s) - today) / 864e5);
const fmt = (n, c = 'RUB') =>
  new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: c,
    maximumFractionDigits: 2,
  }).format(n);
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const MPI = { day: 12 / 365, week: 12 / 52, month: 1, year: 12 };
const perMonth = (s) =>
  s.period === 'custom'
    ? s.price / (MPI[s.unit] * (+s.every || 1))
    : ({ year: s.price / 12, week: (s.price * 52) / 12, quarter: s.price / 3, once: 0 }[s.period] ??
      s.price);
const pn = (p) =>
  ({ month: 'в месяц', year: 'в год', week: 'в неделю', quarter: 'раз в 3 мес.', once: 'разово' })[
    p
  ] || '';
const UN = {
  day: ['день', 'дня', 'дней'],
  week: ['неделю', 'недели', 'недель'],
  month: ['месяц', 'месяца', 'месяцев'],
  year: ['год', 'года', 'лет'],
};
const plural = (n, w) => {
  let m = n % 10,
    k = n % 100;
  return w[m === 1 && k !== 11 ? 0 : m >= 2 && m <= 4 && (k < 12 || k > 14) ? 1 : 2];
};
const pnS = (s) =>
  s.period === 'custom'
    ? `раз в ${s.every} ${plural(+s.every, UN[s.unit] || UN.month)}`.replace(
        /раз в 1 (\S+)/,
        'каждый $1',
      )
    : pn(s.period);
const seed = [
  ['Spotify Premium', 299, 8, 'Музыка', '🎧'],
  ['Netflix', 799, 14, 'Развлечения', '🎬'],
  ['iCloud+', 149, 21, 'Облако', '☁️'],
  ['Figma Professional', 1200, 3, 'Работа', '✳️'],
].map((x, i) => ({
  id: i + 1,
  name: x[0],
  price: x[1],
  period: 'month',
  date: dp(x[2]),
  category: x[3],
  emoji: x[4],
  icon: '',
  status: 'active',
}));
let data,
  expenses,
  editing = null,
  icon = '',
  payId = null;
const K = (n) => n;
function load() {
  let raw = rd(K('nabula_subs_v3'), rd('nabula_subs_v3', rd('nabula_subs', seed)));
  data = raw.map((s) => ({ currency: 'RUB', paymentStatus: 'pending', start: ymd(today), ...s }));
  expenses = rd(K('nabula_expenses_v1'), []);
  if (raw.some((s) => !s.start)) save();
}
function save() {
  localStorage.setItem(K('nabula_subs_v3'), JSON.stringify(data));
  localStorage.setItem(K('nabula_expenses_v1'), JSON.stringify(expenses));
}
const sub = (id) => data.find((s) => s.id == id);
function logoUrl(name) {
  let n = name.toLowerCase(),
    m = [
      ['spotify', 'spotify.com'],
      ['netflix', 'netflix.com'],
      ['icloud', 'apple.com'],
      ['apple', 'apple.com'],
      ['youtube', 'youtube.com'],
      ['figma', 'figma.com'],
      ['chatgpt', 'chatgpt.com'],
      ['openai', 'openai.com'],
      ['discord', 'discord.com'],
      ['telegram', 'telegram.org'],
      ['adobe', 'adobe.com'],
      ['google', 'google.com'],
      ['notion', 'notion.so'],
      ['dropbox', 'dropbox.com'],
      ['canva', 'canva.com'],
      ['microsoft', 'microsoft.com'],
      ['amazon', 'amazon.com'],
      ['kinopoisk', 'kinopoisk.ru'],
      ['ivi', 'ivi.ru'],
      ['okko', 'okko.tv'],
      ['yandex', 'yandex.ru'],
    ].find((x) => n.includes(x[0]));
  let d = m?.[1] || (n.includes('.') && !n.includes(' ') ? n : '');
  return d ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=128` : '';
}
const logo = (s) =>
  s.icon
    ? `<img src="${esc(s.icon)}" alt="">`
    : s.logo
      ? `<img src="${esc(s.logo)}" alt="" onerror="this.parentNode.textContent='✦'">`
      : esc(s.emoji || '✦');
const toast = (t) => {
  $('#toast').textContent = t;
  $('#toast').classList.add('show');
  setTimeout(() => $('#toast').classList.remove('show'), 2400);
};
const open = (id) => $(id).classList.add('show'),
  closeAll = () => document.querySelectorAll('.mb').forEach((m) => m.classList.remove('show'));

function render() {
  let act = data.filter((s) => s.status !== 'paused'),
    by = {};
  act.forEach((s) => (by[s.currency] = (by[s.currency] || 0) + perMonth(s)));
  const sum = (k) =>
    Object.entries(by)
      .map(([c, v]) => fmt(v * k, c))
      .join(' · ') || fmt(0);
  $('#monthly').textContent = sum(1);
  $('#yearly').textContent = sum(12);
  $('#count').textContent = act.length;
  let d30 = {};
  act
    .filter((x) => !(x.period === 'once' && x.paymentStatus === 'paid') && days(x.date) <= 30)
    .forEach((x) => (d30[x.currency] = (d30[x.currency] || 0) + x.price));
  $('#due30').textContent =
    Object.entries(d30)
      .map(([c, v]) => fmt(v, c))
      .join(' · ') || fmt(0);
  let cats = [...new Set(data.map((s) => s.category).filter(Boolean))].sort(),
    sel = $('#cf').value;
  $('#cats').innerHTML = [
    ...new Set([...cats, 'Кредит', 'Интернет', 'Связь', 'ЖКХ', 'Аренда', 'Подписки']),
  ]
    .map((c) => `<option value="${esc(c)}">`)
    .join('');
  $('#cf').innerHTML =
    '<option value="">Все категории</option>' +
    cats.map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('');
  $('#cnt').textContent = `${data.length} ${plural(data.length, ['запись', 'записи', 'записей'])}`;
  let q = $('#q').value.toLowerCase(),
    cf = $('#cf').value,
    list = data.filter(
      (s) => (s.name + ' ' + s.category).toLowerCase().includes(q) && (!cf || s.category === cf),
    );
  let so = $('#sort').value,
    lastCat = null;
  $('#vPay').classList.toggle('sorted', so !== 'manual');
  list = [...list];
  if (so === 'date') list.sort((a, b) => a.date.localeCompare(b.date));
  if (so === 'price') list.sort((a, b) => perMonth(b) - perMonth(a));
  if (so === 'cat') list.sort((a, b) => (a.category || '').localeCompare(b.category || ''));
  $('#subs').innerHTML = list.length
    ? list
        .map((s) => {
          let n = days(s.date),
            paid = s.period === 'once' && s.paymentStatus === 'paid',
            head = '';
          if (so === 'cat' && s.category !== lastCat) {
            lastCat = s.category;
            let sum = list
              .filter(
                (x) => x.category === lastCat && x.currency === 'RUB' && x.status !== 'paused',
              )
              .reduce((a, x) => a + perMonth(x), 0);
            head = `<div class="gh"><b>${esc(lastCat || 'Без категории')}</b><span>${fmt(sum)} / мес</span></div>`;
          }
          return (
            head +
            `<article class="row" data-id="${s.id}"><span class="grip" title="Перетащить">⋮⋮</span><div class="si">${logo(s)}</div><div style="min-width:0"><div class="nm">${esc(s.name)}${s.status === 'paused' ? ' · пауза' : ''}</div><div class="mut">${esc(s.category || 'Без категории')} · ${pnS(s)}</div><span class="chip ${paid ? '' : n < 0 ? 'late' : n <= 3 ? 'hot' : ''}">${paid ? 'Оплачено' : n < 0 ? 'Просрочено ' + -n + ' дн.' : n === 0 ? 'Сегодня' : 'Через ' + n + ' дн.'}</span></div><div class="rr"><div class="pr">${fmt(s.price, s.currency)}</div><div class="act">${paid ? '' : `<button class="btn sm primary" data-pay="${s.id}">Оплатить</button>`}<button class="more" data-more title="Ещё">⋯</button></div><div class="mpw"><div class="mp"><button class="link" data-paid="${s.id}">Отметить оплаченным</button><button class="link" data-edit="${s.id}">Изменить</button></div></div></div></article>`
          );
        })
        .join('')
    : '<div class="empty">Ничего не найдено</div>';
  let up = act
    .filter((s) => s.period !== 'once')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  $('#upc').innerHTML = up.length
    ? up
        .map((s) => {
          let d = pd(s.date);
          return `<div class="up"><div class="db">${d.getDate()}<small>${d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</small></div><div><div class="nm">${esc(s.name)}</div></div><div class="pr">${fmt(s.price, s.currency)}</div></div>`;
        })
        .join('')
    : '<div class="empty">Нет ближайших списаний</div>';
  let h = [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  $('#hp').style.display = h.length ? '' : 'none';
  $('#hist').innerHTML = h
    .map(
      (x) =>
        `<div class="up"><div style="flex:1;min-width:0"><div class="nm">${esc(x.service)}</div><div class="mut">${pd(x.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}${x.card ? ' · •••• ' + x.card : ''}</div></div><div class="pr">${fmt(x.amount, x.currency)}</div></div>`,
    )
    .join('');
}

// ===== Подписки =====
function openSub(s) {
  editing = s?.id ?? null;
  icon = s?.icon || '';
  $('#subT').textContent = s ? 'Изменить списание' : 'Новое списание';
  $('#name').value = s?.name || '';
  $('#price').value = s?.price ?? '';
  $('#cur').value = s?.currency || 'RUB';
  $('#period').value = s?.period || 'month';
  $('#every').value = s?.every || 2;
  $('#unit').value = s?.unit || 'month';
  $('#customBox').style.display = $('#period').value === 'custom' ? '' : 'none';
  $('#date').value = s?.date || dp(30);
  $('#cat').value = s?.category || '';
  $('#status').value = s?.status || 'active';
  $('#url').value = s?.paymentUrl || '';
  $('#sbp').value = s?.sbpUrl || '';
  $('#emoji').value = s?.emoji || '';
  $('#file').value = '';
  $('#since').value = s?.start || '';
  $('#del').style.display = s ? '' : 'none';
  open('#mSub');
  $('#name').focus();
}
$('#subForm').onsubmit = (e) => {
  e.preventDefault();
  let name = $('#name').value.trim(),
    old = editing ? sub(editing) : null;
  let s = {
    ...old,
    id: editing || Date.now(),
    name,
    price: +$('#price').value,
    currency: $('#cur').value,
    period: $('#period').value,
    every: +$('#every').value || 1,
    unit: $('#unit').value,
    date: $('#date').value,
    category: $('#cat').value.trim() || 'Без категории',
    status: $('#status').value,
    paymentUrl: $('#url').value.trim(),
    sbpUrl: $('#sbp').value.trim(),
    emoji: $('#emoji').value.trim() || '✦',
    icon,
    logo: icon ? '' : old?.logo || logoUrl(name),
    paymentStatus: old?.paymentStatus || 'pending',
    start:
      $('#since').value ||
      old?.start ||
      ($('#date').value < ymd(today) ? $('#date').value : ymd(today)),
  };
  data = editing ? data.map((x) => (x.id === editing ? s : x)) : [...data, s];
  save();
  closeAll();
  render();
  toast('Сохранено');
};
$('#del').onclick = () => {
  if (editing && confirm('Удалить списание? История платежей останется.')) {
    data = data.filter((s) => s.id !== editing);
    save();
    closeAll();
    render();
  }
};
$('#file').onchange = (e) => {
  let f = e.target.files[0];
  if (!f) return;
  if (f.size > 2e6) {
    toast('Иконка больше 2 МБ');
    return;
  }
  let r = new FileReader();
  r.onload = () => (icon = r.result);
  r.readAsDataURL(f);
};
$('#subs').onclick = (e) => {
  let mb = e.target.closest('[data-more]'),
    mrow = mb?.closest('.row');
  document
    .querySelectorAll('#subs .row.open')
    .forEach((r) => r !== mrow && r.classList.remove('open'));
  if (mrow) mrow.classList.toggle('open');
  let ed = e.target.closest('[data-edit]'),
    p = e.target.closest('[data-pay]'),
    d = e.target.closest('[data-paid]');
  if (ed) openSub(sub(ed.dataset.edit));
  if (d) {
    record(sub(d.dataset.paid));
    toast('Платёж записан');
  }
  if (p) {
    let s = sub(p.dataset.pay),
      u = [s.paymentUrl, s.sbpUrl].filter(Boolean);
    u.length === 1 ? window.open(u[0], '_blank', 'noopener,noreferrer') : openPay(s.id);
  }
};
$('#add').onclick = () => openSub();
$('#period').onchange = () =>
  ($('#customBox').style.display = $('#period').value === 'custom' ? '' : 'none');
$('#q').oninput = $('#cf').onchange = $('#sort').onchange = render;
document.addEventListener('click', (e) => {
  if (!e.target.closest('#subs'))
    document.querySelectorAll('#subs .row.open').forEach((r) => r.classList.remove('open'));
});

// ===== Оплата =====
// Переход на страницу оплаты сервиса (ссылка / СБП) + подтверждение после возврата в Nabula.
function nextDate(s) {
  let n = s.period === 'custom' ? +s.every || 1 : s.period === 'quarter' ? 3 : 1,
    u = s.period === 'custom' ? s.unit : s.period === 'quarter' ? 'month' : s.period,
    d = new Date();
  d.setHours(0, 0, 0, 0);
  if (u === 'day') d.setDate(d.getDate() + n);
  else if (u === 'week') d.setDate(d.getDate() + 7 * n);
  else {
    let day = d.getDate(),
      m = u === 'year' ? 12 * n : n;
    d.setDate(1);
    d.setMonth(d.getMonth() + m);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  }
  return ymd(d);
}
function record(s) {
  expenses.push({
    id: Date.now(),
    subId: s.id,
    service: s.name,
    amount: s.price,
    currency: s.currency,
    date: dp(0),
  });
  if (s.period === 'once') s.paymentStatus = 'paid';
  else s.date = nextDate(s);
  localStorage.removeItem('nabula_pending');
  save();
  closeAll();
  render();
}
function openPay(id, confirmStep) {
  payId = id;
  let s = sub(id);
  $('#payT').textContent = s.name;
  let sum = `<div class="paysum">${fmt(s.price, s.currency)}</div>`;
  $('#payB').innerHTML =
    sum +
    (confirmStep
      ? '<div class="mut">Оплата прошла на стороне сервиса?</div><div class="stack"><button class="btn primary" data-a="manual">Да, оплатил</button><button class="btn" data-a="close">Ещё нет</button></div>'
      : `<div class="stack">${s.paymentUrl ? '<button class="btn primary" data-a="link">Перейти к оплате ↗</button>' : ''}${s.sbpUrl ? '<button class="btn" data-a="sbp">Оплатить по СБП ↗</button>' : ''}${!s.paymentUrl && !s.sbpUrl ? '<div class="mut">Добавь ссылку на оплату: «Изменить → Дополнительно».</div>' : ''}<button class="btn" data-a="manual">Уже оплатил — отметить</button></div>`);
  open('#mPay');
}
$('#payB').onclick = (e) => {
  let b = e.target.closest('[data-a]');
  if (!b) return;
  let s = sub(payId),
    a = b.dataset.a;
  if (a === 'close') closeAll();
  if (a === 'link' || a === 'sbp') {
    window.open(a === 'link' ? s.paymentUrl : s.sbpUrl, '_blank', 'noopener,noreferrer');
    closeAll();
  }
  if (a === 'manual') {
    record(s);
    toast('Платёж записан');
  }
};

// ===== Резервная копия (перенос между устройствами и друзьям) =====
$('#clearHist').onclick = () => {
  if (confirm('Сбросить историю платежей? Даты списаний не изменятся.')) {
    expenses = [];
    save();
    render();
    toast('История сброшена');
  }
};
$('#exp').onclick = () => {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ v: 3, data, expenses, bm, sp }, null, 1)], {
      type: 'application/json',
    }),
  );
  a.download = 'nabula-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('#imp').onchange = (e) => {
  let f = e.target.files[0];
  if (!f) return;
  let r = new FileReader();
  r.onload = () => {
    try {
      let j = JSON.parse(r.result);
      if (!Array.isArray(j.data)) throw 0;
      if (!confirm('Заменить текущие данные данными из файла?')) return;
      data = j.data.map((s) => ({
        currency: 'RUB',
        paymentStatus: 'pending',
        start: ymd(today),
        ...s,
      }));
      expenses = Array.isArray(j.expenses) ? j.expenses : [];
      if (j.bm && typeof j.bm === 'object') bm = j.bm;
      else if (Array.isArray(j.income) || Array.isArray(j.bcats))
        bm[bmon] = { income: j.income || [], cats: j.bcats || [] };
      sv('nabula_bm_v1', bm);
      if (j.sp && typeof j.sp === 'object') {
        sp = j.sp;
        sv('nabula_spent_v1', sp);
      }
      save();
      render();
      if (view === 'bud') renderBud();
      toast('Данные импортированы');
    } catch {
      toast('Неверный файл');
    }
  };
  r.readAsText(f);
  e.target.value = '';
};

document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = closeAll));
document.querySelectorAll('.mb').forEach(
  (m) =>
    (m.onclick = (e) => {
      if (e.target === m) closeAll();
    }),
);
{
  const ds = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  $('#today').textContent = ds;
  $('#today2').textContent = ds;
}
// ===== Перетаскивание списаний =====
let drag = null;
const clrOv = () =>
  document.querySelectorAll('#subs .row').forEach((r) => r.classList.remove('ov-t', 'ov-b'));
$('#subs').addEventListener('pointerdown', (e) => {
  let h = e.target.closest('.grip');
  if (!h || $('#sort').value !== 'manual') return;
  e.preventDefault();
  let row = h.closest('.row');
  drag = { id: row.dataset.id, row, y0: e.clientY, tgt: null, after: false };
  row.classList.add('drag');
  h.setPointerCapture(e.pointerId);
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.row.style.transform = `translateY(${e.clientY - drag.y0}px)`;
  clrOv();
  drag.tgt = null;
  let r = document.elementFromPoint(e.clientX, e.clientY)?.closest('#subs .row');
  if (r && r !== drag.row) {
    let b = r.getBoundingClientRect();
    drag.after = e.clientY > b.top + b.height / 2;
    drag.tgt = r.dataset.id;
    r.classList.add(drag.after ? 'ov-b' : 'ov-t');
  }
});
const endDrag = () => {
  if (!drag) return;
  let d = drag;
  drag = null;
  clrOv();
  d.row.classList.remove('drag');
  d.row.style.transform = '';
  if (d.tgt) {
    let i = data.findIndex((s) => s.id == d.id),
      [m] = data.splice(i, 1),
      j = data.findIndex((s) => s.id == d.tgt);
    data.splice(j + (d.after ? 1 : 0), 0, m);
    save();
  }
  render();
};
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

// ===== Расходы =====
const sv = (k, v) => localStorage.setItem(k, JSON.stringify(v));
let view = rd('nabula_view', 'pay'),
  taxDef = rd('nabula_tax', ''),
  editInc = null,
  editCat = null,
  segInfo = [],
  freeV = 0,
  income = [],
  bcats = [],
  bmon = ymd(today).slice(0, 7),
  bm = rd('nabula_bm_v1', null);
if (!bm) {
  bm = {};
  let i0 = rd('nabula_income_v1', []),
    c0 = rd('nabula_bcats_v1', []);
  if (i0.length || c0.length) bm[bmon] = { income: i0, cats: c0 };
  sv('nabula_bm_v1', bm);
}
// фактические траты по категориям: { 'ГГГГ-ММ': [{ id, cat, amount }] }
let sp = rd('nabula_spent_v1', {});
const spOf = (cid) =>
  (sp[bmon] || []).filter((x) => x.cat == cid).reduce((a, x) => a + x.amount, 0);
// у месяца либо свои настройки, либо берутся из ближайшего предыдущего месяца с настройками
const keys = () => Object.keys(bm).sort(),
  srcKey = (ym) =>
    keys()
      .filter((k) => k <= ym)
      .pop(),
  getB = (ym) => bm[srcKey(ym)] || { income: [], cats: [] },
  mname = (k) => {
    let [y, m] = k.split('-');
    return new Date(y, m - 1, 1).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  };
const loadB = () => {
  let B = getB(bmon);
  income = B.income;
  bcats = B.cats;
};
function own() {
  if (!bm[bmon]) {
    let B = getB(bmon);
    bm[bmon] = {
      income: JSON.parse(JSON.stringify(B.income)),
      cats: JSON.parse(JSON.stringify(B.cats)),
    };
  }
  income = bm[bmon].income;
  bcats = bm[bmon].cats;
}
const saveB = () => {
  bm[bmon] = { income, cats: bcats };
  sv('nabula_bm_v1', bm);
};
const netOf = (x) => (x.type === 'salary' ? x.amount * (1 - (+x.tax || 0) / 100) : x.amount);
// вычитаем списания, которые происходят не реже раза в месяц; реже (квартал, год, разовые) — нет
const monthlyOf = (s) => {
  if (s.status === 'paused' || s.period === 'once') return 0;
  let ok =
    s.period === 'month' ||
    s.period === 'week' ||
    (s.period === 'custom' &&
      (s.unit === 'day' || s.unit === 'week' || (s.unit === 'month' && (+s.every || 1) <= 1)));
  return ok ? perMonth(s) : 0;
};
const PAL = ['#2563eb', '#0f9f8f', '#e0a030', '#e0536b', '#7c6bd6', '#6aa84f', '#8a8f98'],
  STOPS = ['#ff7cc8', '#e65ff0', '#b36bff', '#7d68ff'],
  hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const col = (k) => {
  let n = STOPS.length - 1,
    p = Math.min(Math.max(k, 0), 1) * n,
    i = Math.min(Math.floor(p), n - 1),
    f = p - i,
    a = hx(STOPS[i]),
    b = hx(STOPS[i + 1]);
  return (
    '#' +
    a
      .map((v, j) =>
        Math.round(v + (b[j] - v) * f)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
function drawDonut(parts, total) {
  const R = 76,
    C = 2 * Math.PI * R,
    g = $('#segs');
  let N = parts.filter((p) => !p.free).length || 1,
    j = 0,
    pos = 0;
  parts.forEach((s) => {
    if (s.free) {
      s.c1 = s.c2 = '#8a8f98';
    } else {
      s.c1 = s.c2 = PAL[j % PAL.length];
      j++;
    }
  });
  $('#gdefs').innerHTML = parts
    .map(
      (s, i) =>
        `<linearGradient id="gr${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.c1}"/><stop offset="1" stop-color="${s.c2}"/></linearGradient>`,
    )
    .join('');
  while (g.children.length > parts.length) g.lastChild.remove();
  parts.forEach((s, i) => {
    let el = g.children[i];
    if (!el) {
      el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ['cx', 'cy'].forEach((a) => el.setAttribute(a, 100));
      el.setAttribute('r', R);
      el.setAttribute('fill', 'none');
      el.setAttribute('stroke-width', 14);
      el.style.strokeDasharray = `0 ${C}`;
      el.style.strokeDashoffset = 0;
      g.appendChild(el);
      el.getBoundingClientRect();
    }
    let len = Math.max(0, (s.v / total) * C - 3),
      off = -((pos / total) * C) - 1.5;
    pos += s.v;
    el.dataset.i = i;
    el.setAttribute('stroke', s.free ? 'rgba(128,128,128,.18)' : `url(#gr${i})`);
    requestAnimationFrame(() => {
      el.style.strokeDasharray = `${len} ${C - len}`;
      el.style.strokeDashoffset = off;
    });
  });
}
function showSeg(i) {
  let s = segInfo[i];
  if (s) {
    $('#ccl').textContent = s.n;
    $('#ccv').textContent = fmt(s.v);
    $('#ccp').textContent = s.pct + '%';
  } else {
    $('#ccl').textContent = freeV >= 0 ? 'Свободно' : 'Перерасход';
    $('#ccv').textContent = fmt(Math.abs(freeV));
    $('#ccp').textContent = '';
  }
}
// плавный пересчёт числа (как в ultra-версии)
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function cnt(el, v, f) {
  let a = el._v ?? 0,
    t0 = performance.now();
  el._v = v;
  cancelAnimationFrame(el._r);
  if (calm || a === v) {
    el.textContent = f(v);
    return;
  }
  (function s(now) {
    let k = Math.min(1, (now - t0) / 900),
      e = 1 - Math.pow(1 - k, 4);
    el.textContent = f(k < 1 ? Math.round(a + (v - a) * e) : v);
    if (k < 1) el._r = requestAnimationFrame(s);
  })(t0);
}
// списания, приходящиеся на конкретный месяц (по графику, от ближайшей даты списания)
function subsTotal(ym = bmon) {
  let [Y, M] = ym.split('-').map(Number),
    first = new Date(Y, M - 1, 1),
    last = new Date(Y, M, 0),
    subs = 0,
    eur = 0;
  data.forEach((s) => {
    if (s.status === 'paused' || (s.start && ym < s.start.slice(0, 7))) return;
    let a = pd(s.date),
      n = 0;
    if (s.period === 'once') n = a >= first && a <= last ? 1 : 0;
    else {
      let k = s.period === 'custom' ? +s.every || 1 : s.period === 'quarter' ? 3 : 1,
        u = s.period === 'custom' ? s.unit : s.period === 'quarter' ? 'month' : s.period;
      if (u === 'day' || u === 'week') {
        let step = u === 'week' ? 7 * k : k;
        for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1))
          if (Math.round((d - a) / 864e5) % step === 0) n++;
      } else {
        let step = u === 'year' ? 12 * k : k,
          diff = (Y - a.getFullYear()) * 12 + (M - 1 - a.getMonth());
        n = diff % step === 0 ? 1 : 0;
      }
    }
    if (n) s.currency === 'RUB' ? (subs += s.price * n) : eur++;
  });
  return { subs, eur };
}
const cmp = (n) =>
  new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 }).format(n) +
  ' ₽';
function renderMonths() {
  let y = +bmon.slice(0, 4),
    items = [];
  for (let m = 1; m <= 12; m++) {
    let k = `${y}-${String(m).padStart(2, '0')}`,
      B = getB(k),
      st = subsTotal(k).subs;
    items.push({
      k,
      free:
        B.income.reduce((a, x) => a + netOf(x), 0) - st - B.cats.reduce((a, x) => a + x.amount, 0),
      has: B.income.length || B.cats.length || st > 0,
      lb: new Date(y, m - 1, 1).toLocaleDateString('ru-RU', { month: 'short' }).replace('.', ''),
    });
  }
  const mx = Math.max(1, ...items.map((i) => (i.has ? Math.abs(i.free) : 0)));
  $('#mstrip').innerHTML = items
    .map(
      (i) =>
        `<button class="mc ${i.k === bmon ? 'on' : ''}" data-m="${i.k}" title="${i.has ? fmt(i.free) : 'Нет данных'}"><div class="mbar"><i class="${i.has && i.free < 0 ? 'neg' : ''}" style="height:${i.has ? Math.max(6, (Math.abs(i.free) / mx) * 100) : 4}%"></i></div><span>${i.lb}${bm[i.k] ? ' •' : ''}</span><b${i.has && i.free < 0 ? ' style="color:var(--neg)"' : ''}>${i.has ? cmp(i.free) : '—'}</b></button>`,
    )
    .join('');
  $('#bYear').textContent = y;
  $('#bMonth').textContent = mname(bmon);
  let earlier = keys()
      .filter((k) => k < bmon)
      .pop(),
    src = srcKey(bmon);
  $('#bInh').textContent = bm[bmon]
    ? 'Свои настройки этого месяца'
    : src
      ? `Как в ${mname(src)} — правки применятся с этого месяца`
      : 'Месяц пока пуст';
  $('#bReset').style.display = bm[bmon] && earlier ? '' : 'none';
  $('#bReset').textContent = earlier ? `Сбросить до ${mname(earlier)}` : '';
}
const goM = (k) => {
    bmon = k;
    resetInc();
    resetCat();
    renderBud();
  },
  shiftM = (n) => {
    let d = new Date(+bmon.slice(0, 4), +bmon.slice(5) - 1 + n, 1);
    goM(ymd(d).slice(0, 7));
  };
function renderBud() {
  loadB();
  let { subs, eur } = subsTotal(),
    net = income.reduce((a, x) => a + netOf(x), 0);
  renderMonths();
  let al = bcats.reduce((a, x) => a + x.amount, 0),
    free = net - subs - al;
  freeV = free;
  cnt($('#bFree'), free, fmt);
  $('#bFree').style.color = free < 0 ? 'var(--neg)' : '';
  let spT = bcats.reduce((a, x) => a + spOf(x.id), 0),
    base = Math.max(net, subs + al, 1);
  $('#bSub').textContent = free < 0 ? 'расходы больше дохода' : 'после списаний и лимитов';
  $('#wf').innerHTML = [
    ['Доход на руки', net, 'in', ''],
    ['Списания', subs, 'out', 'Списания, которые приходятся на этот месяц по графику'],
    ['Лимиты категорий', al, 'out', ''],
  ]
    .map(
      ([n, v, k, t]) =>
        `<div class="wr ${k}" title="${t}"><span>${n}</span><div class="wb"><i style="width:${Math.min(100, (v / base) * 100)}%"></i></div><b>${v === 0 ? '' : k === 'out' ? '−' : '+'}${fmt(v)}</b></div>`,
    )
    .join('');
  $('#bNote').textContent = [
    spT ? `Потрачено по факту ${fmt(spT)}, фактический остаток ${fmt(net - subs - spT)}` : '',
    eur ? `Списания в EUR (${eur}) не учтены` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  $('#incL').innerHTML =
    income
      .map(
        (x) =>
          `<div class="up"><div style="flex:1;min-width:0"><div class="nm">${esc(x.name)}</div><div class="mut">${x.type === 'salary' ? `${fmt(x.amount)} − ${x.tax}%` : 'Без налога'}</div></div><div style="text-align:right"><div class="pr">${fmt(netOf(x))}</div><div><button class="link" data-ei="${x.id}">Изменить</button><button class="link" data-di="${x.id}">✕</button></div></div></div>`,
      )
      .join('') || '<div class="empty">Добавьте доход</div>';
  $('#catL').innerHTML =
    bcats
      .map((x) => {
        let t = spOf(x.id),
          p = x.amount > 0 ? (t / x.amount) * 100 : 0;
        return `<div class="lim"><div class="lh"><span class="nm">${esc(x.name)}</span><span class="mut">${fmt(t)} из ${fmt(x.amount)}</span></div><div class="bar"><i class="${p >= 100 ? 'over' : p >= 80 ? 'warn' : ''}" style="width:${Math.min(100, p)}%"></i></div><div class="la"><span class="mut">${t <= x.amount ? 'осталось ' + fmt(x.amount - t) : 'перерасход ' + fmt(t - x.amount)}</span><span><button class="link" data-sp="${x.id}">＋ трата</button><button class="link" data-ec="${x.id}">Изменить</button><button class="link" data-dc="${x.id}">✕</button></span></div></div>`;
      })
      .join('') || '<div class="empty">Добавьте категории с лимитом на месяц</div>';
  let parts = [];
  if (subs > 0) parts.push({ n: 'Списания', v: subs });
  bcats.forEach((x) => {
    let v = Math.max(x.amount, spOf(x.id));
    if (v > 0) parts.push({ n: x.name, v });
  });
  if (free > 0) parts.push({ n: 'Свободно', v: free, free: 1 });
  let total = parts.reduce((a, x) => a + x.v, 0);
  drawDonut(parts, total || 1);
  $('.chartwrap').style.display = net > 0 ? '' : 'none';
  $('#donutEmpty').style.display = net > 0 ? 'none' : '';
  segInfo = parts.map((s) => ({ ...s, pct: total ? Math.round((s.v / total) * 100) : 0 }));
  $('#legend').innerHTML =
    segInfo
      .map(
        (s) =>
          `<div class="lg"><i style="background:${s.free ? 'rgba(128,128,128,.3)' : s.c1}"></i><span class="nm">${esc(s.n)}</span><b>${fmt(s.v)}</b><em>${s.pct}%</em></div>`,
      )
      .join('') || '<div class="empty">Добавьте доход и категории — здесь появится график</div>';
  showSeg(-1);
}
$('#bPrev').onclick = () => shiftM(-1);
$('#bNext').onclick = () => shiftM(1);
$('#mstrip').onclick = (e) => {
  let b = e.target.closest('[data-m]');
  if (b) goM(b.dataset.m);
};
$('#bReset').onclick = () => {
  delete bm[bmon];
  sv('nabula_bm_v1', bm);
  resetInc();
  resetCat();
  renderBud();
};
$('#segs').onmouseover = (e) => {
  let c = e.target.closest('circle');
  if (c) showSeg(+c.dataset.i);
};
$('#segs').onmouseleave = () => showSeg(-1);
const toggleTax = () => {
  $('#inX').style.display = $('#inT').value === 'salary' ? '' : 'none';
  $('#inHint').style.display = $('#inT').value === 'salary' ? '' : 'none';
};
function resetInc() {
  editInc = null;
  $('#inN').value = '';
  $('#inA').value = '';
  $('#inT').value = 'salary';
  $('#inX').value = taxDef;
  toggleTax();
  $('#inBtn').textContent = 'Добавить';
  $('#inCancel').style.display = 'none';
}
function resetCat() {
  editCat = null;
  $('#ctN').value = '';
  $('#ctA').value = '';
  $('#ctBtn').textContent = 'Добавить';
  $('#ctCancel').style.display = 'none';
}
$('#inT').onchange = toggleTax;
$('#inCancel').onclick = resetInc;
$('#ctCancel').onclick = resetCat;
$('#incF').onsubmit = (e) => {
  e.preventDefault();
  own();
  let ty = $('#inT').value,
    tax = ty === 'salary' ? Math.min(100, Math.max(0, +$('#inX').value || 0)) : 0,
    o = { name: $('#inN').value.trim(), type: ty, amount: +$('#inA').value, tax };
  if (ty === 'salary') {
    taxDef = tax;
    sv('nabula_tax', tax);
  }
  if (editInc)
    Object.assign(
      income.find((x) => x.id == editInc),
      o,
    );
  else income.push({ id: Date.now(), ...o });
  saveB();
  resetInc();
  closeAll();
  renderBud();
};
$('#catF').onsubmit = (e) => {
  e.preventDefault();
  own();
  let o = { name: $('#ctN').value.trim(), amount: +$('#ctA').value };
  if (editCat)
    Object.assign(
      bcats.find((x) => x.id == editCat),
      o,
    );
  else bcats.push({ id: Date.now(), ...o });
  saveB();
  resetCat();
  closeAll();
  renderBud();
};
$('#incL').onclick = (e) => {
  let ei = e.target.closest('[data-ei]'),
    di = e.target.closest('[data-di]');
  if (ei) {
    let x = income.find((v) => v.id == ei.dataset.ei);
    editInc = x.id;
    $('#inN').value = x.name;
    $('#inA').value = x.amount;
    $('#inT').value = x.type;
    $('#inX').value = x.type === 'salary' ? x.tax : taxDef;
    toggleTax();
    $('#inBtn').textContent = 'Сохранить';
    $('#inCancel').style.display = '';
    open('#mInc');
    $('#inN').focus();
  }
  if (di) {
    own();
    income = income.filter((v) => v.id != di.dataset.di);
    if (editInc == di.dataset.di) resetInc();
    saveB();
    renderBud();
  }
};
$('#catL').onclick = (e) => {
  let ec = e.target.closest('[data-ec]'),
    dc = e.target.closest('[data-dc]');
  if (ec) {
    let x = bcats.find((v) => v.id == ec.dataset.ec);
    editCat = x.id;
    $('#ctN').value = x.name;
    $('#ctA').value = x.amount;
    $('#ctBtn').textContent = 'Сохранить';
    $('#ctCancel').style.display = '';
    open('#mCat');
    $('#ctN').focus();
  }
  if (dc) {
    own();
    bcats = bcats.filter((v) => v.id != dc.dataset.dc);
    if (editCat == dc.dataset.dc) resetCat();
    saveB();
    renderBud();
  }
};
$('#addInc').onclick = () => {
  resetInc();
  open('#mInc');
  $('#inN').focus();
};
$('#addCat').onclick = () => {
  resetCat();
  open('#mCat');
  $('#ctN').focus();
};
let spCat = null;
$('#catL').addEventListener('click', (e) => {
  let b = e.target.closest('[data-sp]');
  if (!b) return;
  spCat = b.dataset.sp;
  $('#spT').textContent = 'Трата: ' + bcats.find((v) => v.id == spCat).name;
  $('#spA').value = '';
  open('#mSp');
  $('#spA').focus();
});
$('#spF').onsubmit = (e) => {
  e.preventDefault();
  (sp[bmon] = sp[bmon] || []).push({ id: Date.now(), cat: spCat, amount: +$('#spA').value });
  sv('nabula_spent_v1', sp);
  closeAll();
  renderBud();
};
$('#spReset').onclick = () => {
  sp[bmon] = (sp[bmon] || []).filter((x) => x.cat != spCat);
  sv('nabula_spent_v1', sp);
  closeAll();
  renderBud();
  toast('Траты категории сброшены');
};
function setView(v) {
  if (v !== 'bud') v = 'pay';
  view = v;
  localStorage.setItem('nabula_view', JSON.stringify(v));
  $('#vPay').style.display = v === 'pay' ? '' : 'none';
  $('#vBud').style.display = v === 'bud' ? '' : 'none';
  document
    .querySelectorAll('.tab[data-v]')
    .forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  if (v === 'bud') {
    $('#bFree')._v = 0;
    renderBud();
  }
  let el = $(v === 'pay' ? '#vPay' : '#vBud');
  el.classList.add('enter');
  setTimeout(() => el.classList.remove('enter'), 1500);
  dispatchEvent(new Event('resize'));
  setTimeout(() => dispatchEvent(new Event('resize')), 1500);
}
document.querySelectorAll('.tab[data-v]').forEach((b) => (b.onclick = () => setView(b.dataset.v)));
resetInc();
load();
render();
setView(view);
let soon = data.filter(
  (s) => s.status !== 'paused' && s.paymentStatus !== 'paid' && days(s.date) <= 3,
);
if (soon.length) toast('Скоро платежи: ' + soon.map((s) => s.name).join(', '));
