/* ابزارهای رایگان — بستهٔ B (۱۵ ابزار: درصد، نسبت، کسر، صحیح، مثلث خیام، توان، جبر، آمار، مختصات) */
(function () {
  'use strict';
  const { Fr, Err, m, sup, ol, sec, big, note, warn, good, table, svg, line, txt, poly, frac } = MK;
  const R = MK.res, nf = MK.n, H = (f) => f.html(), ONE = new Fr(1), HUN = new Fr(100);
  const chips = (arr) => `<div style="display:flex;flex-wrap:wrap;gap:6px">${arr.map((x) => `<span class="m" style="background:var(--surface-2);border-radius:8px;padding:1px 10px">${x}</span>`).join('')}</div>`;
  const relabel = (ctx, map) => Object.keys(map).forEach((k) => {
    const el = ctx.form.querySelector(`[data-k="${k}"] > span`); if (el) el.textContent = map[k];
  });
  const lin = (terms) => {                       // ترکیب خطی با علامت‌های درست
    let out = '';
    terms.forEach(([c, v]) => {
      if (c.isZero()) return;
      const neg = c.sign() < 0, a = c.abs();
      const body = v ? (a.eq(ONE) ? v : H(a) + v) : H(a);
      out += out ? (neg ? ' − ' : ' + ') + body : (neg ? '−' : '') + body;
    });
    return out || '0';
  };
  const paren = (f) => (f.sign() < 0 || !f.isInt() ? `(${H(f)})` : H(f));

  /* ---------- ۱۶. درصد ---------- */
  const grid100 = (k) => {
    let s = ''; k = Math.max(0, Math.min(100, Math.round(k)));
    for (let i = 0; i < 100; i++) s += `<rect class="${i < k ? 'g-fa' : 'g-slice'}" x="${10 + (i % 10) * 18}" y="${10 + Math.floor(i / 10) * 18}" width="17" height="17" rx="3"/>`;
    return svg(200, 200, s, `${k} خانه از ۱۰۰ خانه رنگ شده است`);
  };
  const PLAB = {
    of: { x: 'عدد (x)', p: 'درصد (p)' }, what: { x: 'عدد (x)', p: 'عدد کل (y)' },
    inc: { x: 'مقدار اولیه (x)', p: 'درصد افزایش (p)' }, dec: { x: 'قیمت اولیه (x)', p: 'درصد تخفیف (p)' },
    whole: { x: 'مقدار (x)', p: 'درصد (p)' },
  };
  MK.add('percent', {
    inputs: [
      { k: 'mode', label: 'نوع مسئله', type: 'select', def: 'of', options: [['of', 'p٪ از x چقدر است؟'], ['what', 'x چند درصد y است؟'], ['inc', 'افزایش x به اندازهٔ p٪'], ['dec', 'کاهش (تخفیف) x به اندازهٔ p٪'], ['whole', 'p٪ یک عدد برابر x است؛ آن عدد کدام است؟']] },
      { k: 'x', label: 'x', type: 'num', def: '250' },
      { k: 'p', label: 'p', type: 'num', def: '12' },
    ],
    examples: [
      { label: '۱۲٪ از ۲۵۰', v: { mode: 'of', x: '250', p: '12' } }, { label: '۱۸ از ۷۲ چند درصد؟', v: { mode: 'what', x: '18', p: '72' } },
      { label: 'افزایش ۲۰٪', v: { mode: 'inc', x: '80', p: '20' } }, { label: 'تخفیف ۲۵٪', v: { mode: 'dec', x: '480000', p: '25' } }, { label: 'پیدا کردن کل', v: { mode: 'whole', x: '30', p: '15' } },
    ],
    run(v, ctx) {
      const mode = v.str('mode'); relabel(ctx, PLAB[mode]);
      const x = v.fr('x'), p = v.fr('p'); let res, steps, show = p.num(), ans;
      const pc = p.div(HUN);
      if (mode === 'of') {
        res = x.mul(pc); ans = H(res);
        steps = [`درصد یعنی «از صد»: ${m(H(p) + '٪')} = ${m(H(pc))}`, `ضرب در عدد: ${m(`${H(pc)} × ${H(x)} = ${H(res)}`)}`];
      } else if (mode === 'what') {
        if (p.isZero()) throw new Err('عدد کل (y) نمی‌تواند صفر باشد.');
        const q = x.div(p); res = q.mul(HUN); show = res.num(); ans = H(res) + '٪';
        steps = [`نسبت جزء به کل: ${m(`${H(x)} ÷ ${H(p)} = ${H(q)}`)}`, `ضرب در ۱۰۰: ${m(`${H(q)} × 100 = ${H(res)}٪`)}`];
      } else if (mode === 'inc' || mode === 'dec') {
        const amt = x.mul(pc); res = mode === 'inc' ? x.add(amt) : x.sub(amt); ans = H(res);
        const w = mode === 'inc' ? 'افزایش' : 'تخفیف';
        steps = [`مقدار ${w}: ${m(`${H(pc)} × ${H(x)} = ${H(amt)}`)}`, `${mode === 'inc' ? 'جمع' : 'تفریق'} با مقدار اولیه: ${m(`${H(x)} ${mode === 'inc' ? '+' : '−'} ${H(amt)} = ${H(res)}`)}`,
          `میان‌بر: ضرب در ${m(H(mode === 'inc' ? ONE.add(pc) : ONE.sub(pc)))}`];
      } else {
        if (p.isZero()) throw new Err('درصد نمی‌تواند صفر باشد.');
        res = x.div(pc); ans = H(res);
        steps = [`${m(H(p) + '٪')} از عدد مجهول برابر ${m(H(x))} است: ${m(`${H(pc)} × (کل) = ${H(x)}`)}`, `تقسیم: ${m(`${H(x)} ÷ ${H(pc)} = ${H(res)}`)}`];
      }
      return R(big(m(ans) + (res.isInt() ? '' : '')), sec('مرحله‌ها', ol(steps)),
        show >= 0 && show <= 100 ? sec(`نمایش ${m(nf(show, 2))}٪ روی جدول ۱۰۰ خانه‌ای`, grid100(show)) : '',
        note(`مقدار اعشاری: ${m(MK.decStr(res, 8))}`));
    },
  });

  /* ---------- ۱۷. نسبت و تناسب ---------- */
  const RLAB = {
    simplify: { a: 'جملهٔ اول', b: 'جملهٔ دوم', c: 'جملهٔ سوم (اختیاری)' },
    prop: { a: 'a', b: 'b', c: 'c' }, split: { a: 'سهم اول', b: 'سهم دوم', c: 'سهم سوم (اختیاری)' },
  };
  MK.add('ratio', {
    inputs: [
      { k: 'mode', label: 'کار', type: 'select', def: 'simplify', options: [['simplify', 'ساده کردن نسبت'], ['prop', 'تناسب a : b = c : x'], ['split', 'تقسیم یک مقدار به نسبت']] },
      { k: 'T', label: 'مقدار کل', type: 'num', def: '240', showIf: (r) => r.mode === 'split' },
      { k: 'a', label: 'a', type: 'num', def: '12' }, { k: 'b', label: 'b', type: 'num', def: '18' }, { k: 'c', label: 'c', type: 'num', def: '' },
    ],
    examples: [{ label: '۱۲ : ۱۸', v: { mode: 'simplify', a: '12', b: '18', c: '' } }, { label: '۰٫۵ : ۱٫۵ : ۲', v: { mode: 'simplify', a: '0.5', b: '1.5', c: '2' } },
      { label: '۳:۵ = ۹:x', v: { mode: 'prop', a: '3', b: '5', c: '9' } }, { label: '۲۴۰ به نسبت ۲:۳:۵', v: { mode: 'split', T: '240', a: '2', b: '3', c: '5' } }],
    run(v, ctx) {
      const mode = v.str('mode'); relabel(ctx, RLAB[mode]);
      if (mode === 'prop') {
        const a = v.fr('a'), b = v.fr('b'), c = v.fr('c');
        if (a.isZero()) throw new Err('a نمی‌تواند صفر باشد.');
        const x = b.mul(c).div(a);
        return R(big(`x = ${H(x)}`), sec('روش طرفین وسطین', ol([`تناسب: ${m(`${H(a)} : ${H(b)} = ${H(c)} : x`)} یا ${m(`${frac(H(a), H(b))} = ${frac(H(c), 'x')}`)}`,
          `ضرب ضربدری: ${m(`${H(a)} × x = ${H(b)} × ${H(c)}`)}`, `${m(`${H(a)}x = ${H(b.mul(c))}`)} ⇒ ${m(`x = ${H(x)}`)}`])),
        good(`راستی‌آزمایی: ${m(`${H(a)} × ${H(x)} = ${H(a.mul(x))}`)} و ${m(`${H(b)} × ${H(c)} = ${H(b.mul(c))}`)} ✓`));
      }
      const parts = [v.fr('a'), v.fr('b')]; if (v.str('c').trim()) parts.push(v.fr('c'));
      if (parts.some((q) => q.sign() < 0)) throw new Err('جمله‌های نسبت باید نامنفی باشند.');
      if (parts.every((q) => q.isZero())) throw new Err('همهٔ جمله‌ها صفر است.');
      let L = 1n; parts.forEach((q) => { L = MK.blcm(L, q.d); });
      const ints = parts.map((q) => q.mul(new Fr(L)).n);
      let g = 0n; ints.forEach((q) => { g = MK.bgcd(g, q); });
      const red = ints.map((q) => q / g);
      if (mode === 'simplify') {
        return R(big(red.join(' : ')), sec('مرحله‌ها', ol([`نسبت اولیه: ${m(parts.map(H).join(' : '))}`,
          L > 1n ? `برای حذف کسر و اعشار، همه را در ${m(L)} ضرب می‌کنیم: ${m(ints.join(' : '))}` : 'همهٔ جمله‌ها عدد صحیح‌اند.',
          `همه را بر ب.م.م (${m(g)}) تقسیم می‌کنیم: ${m(red.join(' : '))}`])),
        note('نسبت ساده‌شده یعنی جمله‌ها نسبت به هم اول باشند.'));
      }
      const T = v.fr('T'), sum = red.reduce((a, b) => a + b, 0n), sh = red.map((q) => T.mul(new Fr(q, sum)));
      return R(big(sh.map(H).join(' ، ')), sec('مرحله‌ها', ol([`نسبت ساده‌شده: ${m(red.join(' : '))}؛ مجموع سهم‌ها = ${m(`${red.join(' + ')} = ${sum}`)}`,
        `ارزش هر سهم: ${m(`${H(T)} ÷ ${sum} = ${H(T.div(new Fr(sum)))}`)}`,
        ...sh.map((s, i) => `بخش ${i + 1}: ${m(`${red[i]} × ${H(T.div(new Fr(sum)))} = ${H(s)}`)}`)])),
      good(`مجموع بخش‌ها: ${m(sh.map(H).join(' + '))} = ${m(H(sh.reduce((a, b) => a.add(b), new Fr(0))))} ✓`));
    },
  });

  /* ---------- ۱۸. ساده‌کردن و مقایسهٔ کسرها ---------- */
  const numberLine = (lo, hi, pts) => {
    const W = 520, X = (v) => 30 + (v - lo) / (hi - lo) * 460; let s = line(20, 56, 500, 56, 'g-axis');
    const step = hi - lo > 12 ? Math.ceil((hi - lo) / 10) : 1;
    for (let t = Math.ceil(lo); t <= hi; t += step) s += line(X(t), 50, X(t), 62, 'g-axis') + txt(X(t), 80, MK.n(t, 0), 'sm');
    pts.forEach((p, i) => { s += MK.dot(X(p.v), 56, 6, p.cls) + txt(X(p.v), 36 - (i % 2) * 14, p.label, p.cls === 'g-dot-a' ? 'a' : 'b'); });
    return svg(W, 96, s, 'محور اعداد');
  };
  MK.add('fraccompare', {
    inputs: [{ k: 'a', label: 'کسر اول', type: 'text', def: '6/8', hint: 'مثال: 6/8 یا 2.5' }, { k: 'b', label: 'کسر دوم', type: 'text', def: '5/7' }],
    examples: [{ label: '۶/۸ و ۵/۷', v: { a: '6/8', b: '5/7' } }, { label: '۳/۴ و ۹/۱۲', v: { a: '3/4', b: '9/12' } }, { label: '−۲/۳ و −۳/۵', v: { a: '-2/3', b: '-3/5' } }],
    run(v) {
      const rawA = rawFraction(v.str('a'), 'کسر اول'), rawB = rawFraction(v.str('b'), 'کسر دوم');
      const a = new Fr(rawA.n, rawA.d), b = new Fr(rawB.n, rawB.d), cmp = a.cmp(b), sym = cmp < 0 ? '<' : cmp > 0 ? '>' : '=';
      const L = MK.blcm(a.d, b.d), na = a.n * (L / a.d), nb = b.n * (L / b.d);
      const lo = Math.min(0, Math.floor(Math.min(a.num(), b.num()))), hi = Math.max(1, Math.ceil(Math.max(a.num(), b.num())));
      const sa = rawA.n === a.n && rawA.d === a.d ? '' : `${m(`${rawA.n}/${rawA.d}`)} ← ب.م.م ${m(MK.bgcd(rawA.n, rawA.d))} ⇒ ${H(a)}`;
      const sb = rawB.n === b.n && rawB.d === b.d ? '' : `${m(`${rawB.n}/${rawB.d}`)} ← ب.م.م ${m(MK.bgcd(rawB.n, rawB.d))} ⇒ ${H(b)}`;
      return R(big(`${H(a)} ${sym} ${H(b)}`),
        (sa || sb) ? sec('ساده‌کردن', ol([sa, sb].filter(Boolean))) : note('هر دو کسر از قبل ساده‌اند.'),
        sec('روش ضرب ضربدری', `<p style="margin:0">${m(`${H(a)} ⟷ ${H(b)}`)}: ${m(`${a.n} × ${b.d} = ${a.n * b.d}`)} و ${m(`${b.n} × ${a.d} = ${b.n * a.d}`)}${cmp === 0 ? ' — برابرند.' : ` — عدد بزرگ‌تر سمت کسر بزرگ‌تر است.`}</p>`),
        sec('روش هم‌مخرج کردن', `<p style="margin:0">مخرج مشترک = ک.م.م = ${m(L)} ⇒ ${m(`${frac(na, L)} ${sym} ${frac(nb, L)}`)}</p>`),
        sec('روی محور', numberLine(lo, hi, [{ v: a.num(), label: MK.minus(`${a.n}/${a.d}`), cls: 'g-dot-a' }, { v: b.num(), label: MK.minus(`${b.n}/${b.d}`), cls: 'g-dot-b' }])),
        note(`اعشاری: ${m(MK.decStr(a, 6))} و ${m(MK.decStr(b, 6))}`));
    },
  });
  function rawFraction(s, label) {
    const t = MK.norm(s).replace(/\s+/g, ''); let mm = t.match(/^([+-]?\d+)\/(\d+)$/);
    if (mm) { if (BigInt(mm[2]) === 0n) throw new Err('مخرج نمی‌تواند صفر باشد.'); return { n: BigInt(mm[1]), d: BigInt(mm[2]) }; }
    const f = MK.parseFr(t, label); return { n: f.n, d: f.d };
  }

  /* ---------- ۱۹. اعداد صحیح ---------- */
  MK.add('integers', {
    inputs: [
      { k: 'a', label: 'عدد اول', type: 'int', def: '-7' },
      { k: 'op', label: 'عمل', type: 'select', def: '+', options: [['+', 'جمع (+)'], ['-', 'تفریق (−)'], ['*', 'ضرب (×)'], ['/', 'تقسیم (÷)']] },
      { k: 'b', label: 'عدد دوم', type: 'int', def: '4' },
    ],
    examples: [{ label: '−۷ + ۴', v: { a: '-7', b: '4', op: '+' } }, { label: '۵ − (−۳)', v: { a: '5', b: '-3', op: '-' } }, { label: '(−۶) × (−۸)', v: { a: '-6', b: '-8', op: '*' } }, { label: '−۲۴ ÷ ۶', v: { a: '-24', b: '6', op: '/' } }],
    run(v) {
      const a = v.int('a', { min: -100000, max: 100000 }), b = v.int('b', { min: -100000, max: 100000 }), op = v.str('op');
      const P = (x) => (x < 0 ? `(${MK.minus(x)})` : String(x)), sg = MK.minus; let r, steps = [], rule = '';
      if (op === '+') {
        r = a + b;
        if (a * b >= 0) steps = [`هم‌علامت‌اند: قدرمطلق‌ها را جمع می‌کنیم: ${m(`${Math.abs(a)} + ${Math.abs(b)} = ${Math.abs(a) + Math.abs(b)}`)}`, `علامت مشترک (${a < 0 || b < 0 ? 'منفی' : 'مثبت'}) را می‌گذاریم.`];
        else steps = [`مختلف‌العلامت‌اند: قدرمطلق کوچک‌تر را از بزرگ‌تر کم می‌کنیم: ${m(`${Math.max(Math.abs(a), Math.abs(b))} − ${Math.min(Math.abs(a), Math.abs(b))} = ${Math.abs(r)}`)}`, `علامت عددی که قدرمطلق بزرگ‌تر دارد (${Math.abs(a) > Math.abs(b) ? sg(a) : sg(b)}) را می‌گذاریم.`];
      } else if (op === '-') {
        r = a - b;
        steps = [`تفریق یعنی جمع با قرینه: ${m(`${sg(a)} − ${P(b)} = ${sg(a)} + ${P(-b)}`)}`, `حالا قاعدهٔ جمع: ${m(`${sg(a)} + ${P(-b)} = ${sg(r)}`)}`];
      } else if (op === '*') {
        r = a * b; rule = 'هم‌علامت × هم‌علامت = مثبت · مختلف‌العلامت = منفی';
        steps = [`قدرمطلق‌ها را ضرب می‌کنیم: ${m(`${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(r)}`)}`, `علامت: ${a * b > 0 ? 'هم‌علامت‌اند ⇒ مثبت' : a * b < 0 ? 'مختلف‌العلامت‌اند ⇒ منفی' : 'یکی صفر است ⇒ حاصل صفر'}.`];
      } else {
        if (b === 0) throw new Err('تقسیم بر صفر ممکن نیست.');
        rule = 'علامت‌ها مثل ضرب';
        if (a % b === 0) { r = a / b; steps = [`قدرمطلق‌ها: ${m(`${Math.abs(a)} ÷ ${Math.abs(b)} = ${Math.abs(r)}`)}`, `علامت: ${a * b > 0 ? 'هم‌علامت ⇒ مثبت' : a === 0 ? 'صفر' : 'مختلف‌العلامت ⇒ منفی'}.`]; }
        else { const f = new Fr(a, b); return R(big(`${sg(a)} ÷ ${P(b)} = ${H(f)}`), note('تقسیم دقیق نیست؛ جواب یک کسر (عدد گویا) است.'), note(`اعشاری: ${m(MK.decStr(f, 10))}`)); }
      }
      let nl = '';
      if ((op === '+' || op === '-') && Math.max(Math.abs(a), Math.abs(b), Math.abs(r)) <= 20) {
        const lo = Math.min(a, r, 0) - 2, hi = Math.max(a, r, 0) + 2, X = (t) => 30 + (t - lo) / (hi - lo) * 460; let s = line(20, 70, 500, 70, 'g-axis');
        for (let t = lo; t <= hi; t++) s += line(X(t), 65, X(t), 75, 'g-axis') + (hi - lo <= 26 || t % 2 === 0 ? txt(X(t), 92, MK.n(t, 0), 'sm') : '');
        s += MK.path(`M${X(a)} 70 Q${(X(a) + X(r)) / 2} ${a === r ? 70 : 20} ${X(r)} 70`, 'g-b') + MK.dot(X(a), 70, 6) + MK.dot(X(r), 70, 6, 'g-dot-b') + txt(X(a), 52, sg(a), 'a') + txt(X(r), 52, sg(r), 'b');
        nl = sec('روی محور (از عدد اول به اندازهٔ حرکت کنید)', svg(520, 104, s, 'محور اعداد صحیح'));
      }
      return R(big(`${sg(a)} ${{ '+': '+', '-': '−', '*': '×', '/': '÷' }[op]} ${P(b)} = ${sg(r)}`), sec('مرحله‌ها', ol(steps)), nl, rule ? note(rule) : '');
    },
  });

  /* ---------- ۲۰. مثلث خیام ---------- */
  const binomTerm = (n, k) => {
    const a = n - k, bb = k, c = pascalRow(n)[k];
    return (c === 1 && n > 0 ? '' : c) + (a ? 'a' + (a > 1 ? `<sup>${a}</sup>` : '') : '') + (bb ? 'b' + (bb > 1 ? `<sup>${bb}</sup>` : '') : '') || '1';
  };
  function pascalRow(n) { let r = [1]; for (let i = 0; i < n; i++) { const nx = [1]; for (let j = 0; j < r.length - 1; j++) nx.push(r[j] + r[j + 1]); nx.push(1); r = nx; } return r; }
  MK.add('pascal', {
    inputs: [
      { k: 'rows', label: 'تعداد سطرها', type: 'range', min: 3, max: 30, def: 10 },
      { k: 'view', label: 'نمایش', type: 'select', def: 'num', options: [['num', 'عددها'], ['parity', 'زوج / فرد (الگوی سیرپینسکی)'], ['mult3', 'مضرب‌های ۳'], ['mult5', 'مضرب‌های ۵']] },
      { k: 'n', label: 'توان دوجمله‌ای (a + b)ⁿ', type: 'range', min: 0, max: 10, def: 5 },
    ],
    examples: [{ label: 'الگوی زوج و فرد', v: { rows: 16, view: 'parity' } }, { label: '۵ سطر', v: { rows: 5, view: 'num' } }],
    run(v) {
      const rows = v.int('rows', { min: 3, max: 30 }), view = v.str('view'), n = v.int('n', { min: 0, max: 10 });
      const tri = Array.from({ length: rows }, (_, i) => pascalRow(i));
      const cls = (x) => (view === 'parity' ? (x % 2 ? 'hl' : '') : view === 'mult3' ? (x % 3 === 0 ? 'hl' : '') : view === 'mult5' ? (x % 5 === 0 ? 'hl' : '') : '');
      const box = tri.map((r, i) => `<div class="pr">${r.map((x, j) => `<span class="pc ${cls(x)}" data-r="${i}" data-c="${j}">${x}</span>`).join('')}</div>`).join('');
      const exp = pascalRow(n), terms = exp.map((_, k) => binomTerm(n, k)).join(' + ');
      return R(sec('مثلث خیام (روی هر عدد بزنید)', `<div class="pascal-box" id="pbox">${box}</div>`), '<div class="note" id="pmsg">هر عدد برابر مجموع دو عدد بالای خودش است؛ کناره‌ها همیشه ۱ هستند.</div>',
        sec(`مجموع هر سطر = ۲ به توان شمارهٔ سطر (شمارش از سطر صفر)`, table([tri.slice(0, Math.min(rows, 12)).map((r) => r.reduce((a, b) => a + b, 0))], tri.slice(0, Math.min(rows, 12)).map((_, i) => `سطر ${i}`))),
        sec(`بسط (a + b)<sup>${n}</sup>`, `<div class="m wrapok" style="font-size:1.1rem;direction:ltr">(a+b)<sup>${n}</sup> = ${terms}</div>` + note(`ضریب‌ها همان سطر ${m(n)}ام مثلث خیام‌اند: ${m(exp.join('، '))} و مجموعشان ${m(2 ** n)} است.`)),
        view === 'parity' ? note('عددهای فرد (رنگی) الگوی تکرارشوندهٔ مثلث‌ها را می‌سازند؛ این شکل به مثلث سیرپینسکی معروف است.') : '');
    },
    after(out) {
      const box = out.querySelector('#pbox'), msg = out.querySelector('#pmsg'); if (!box) return;
      box.addEventListener('click', (e) => {
        const c = e.target.closest('.pc'); if (!c) return;
        box.querySelectorAll('.src,.sel').forEach((x) => x.classList.remove('src', 'sel'));
        const r = +c.dataset.r, j = +c.dataset.c; c.classList.add('sel');
        if (r === 0 || j === 0 || j === r) { msg.textContent = 'کنارهٔ مثلث: همیشه ۱.'; return; }
        const up = [j - 1, j].map((jj) => box.querySelector(`.pc[data-r="${r - 1}"][data-c="${jj}"]`));
        up.forEach((x) => x.classList.add('src'));
        msg.innerHTML = `<span class="m">${up[0].textContent} + ${up[1].textContent} = <b>${c.textContent}</b></span>   ·   این عدد ${'ترکیب'} C(${r}, ${j}) = ${c.textContent} است.`;
      });
    },
  });

  /* ---------- ۲۱. توان و جذر ---------- */
  function isqrt(n) { if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }
  MK.add('powroot', {
    inputs: [
      { k: 'base', label: 'پایه', type: 'num', def: '-2' }, { k: 'e', label: 'توان (۰ تا ۱۲)', type: 'int', def: '5' },
      { k: 'r', label: 'عددی که می‌خواهید جذرش را بگیرید', type: 'int', def: '72' },
    ],
    examples: [{ label: '(−۲)⁵ و √۷۲', v: { base: '-2', e: '5', r: '72' } }, { label: '(۲/۳)³ و √۱۴۴', v: { base: '2/3', e: '3', r: '144' } }, { label: '۱۰⁶ و √۲', v: { base: '10', e: '6', r: '2' } }],
    run(v) {
      const base = v.fr('base'), e = v.int('e', { min: 0, max: 12 }), r = v.int('r', { min: 0, max: 1e12 });
      if (base.isZero() && e === 0) throw new Err('۰⁰ تعریف نشده است.');
      const res = base.pow(e); if (String(res.n).length + String(res.d).length > 90) throw new Err('نتیجه بیش از حد بزرگ است؛ پایه یا توان را کوچک‌تر کنید.');
      const pb = paren(base), neg = base.sign() < 0;
      const expand = e === 0 ? '۱ (هر عدد غیرصفر به توان صفر)' : e === 1 ? H(base) : e <= 7 ? Array(e).fill(pb).join(' × ') : `${pb} × … × ${pb} (${e} بار)`;
      let root;
      const k2 = isqrt(BigInt(r)), exact = k2 * k2 === BigInt(r), s6 = isqrt(BigInt(r) * 1000000n);
      if (exact) root = `${m(`√${r} = ${k2}`)} (مربع کامل است: ${m(`${k2}² = ${r}`)})`;
      else {
        const sq = MK.sqrtSimp(r), approx = `${s6 / 1000n}٫${String(s6 % 1000n).padStart(3, '0')}`;
        root = `${m(`√${r} ≈ ${approx}`)}؛ بین ${m(k2)} و ${m(k2 + 1n)} است چون ${m(`${k2}² = ${k2 * k2}`)} و ${m(`${k2 + 1n}² = ${(k2 + 1n) ** 2n}`)}` +
          (sq.k > 1 ? `<br>ساده‌شده: ${m(`√${r} = `)}${m(MK.radHtml(r))} (چون ${m(`${r} = ${sq.k * sq.k} × ${sq.r}`)})` : '');
      }
      const sqs = Array.from({ length: 20 }, (_, i) => [i + 1, (i + 1) ** 2]);
      return R(big(`${pb}<sup>${e}</sup> = ${H(res)}`),
        sec('توان', ol([`توان یعنی ضرب مکرر: ${m(`${pb}<sup>${e}</sup> = ${expand}`)}`, neg ? `پایه منفی است و توان ${e % 2 ? 'فرد' : 'زوج'} است ⇒ جواب ${e % 2 ? 'منفی' : 'مثبت'}.` : 'پایه مثبت است ⇒ جواب مثبت.', `حاصل: ${m(H(res))}`].filter(Boolean))),
        sec('جذر', `<p style="margin:0">${root}</p>`),
        sec('جدول مربع‌های کامل', table([sqs.slice(0, 10).map((x) => x[1]), sqs.slice(10).map((x) => x[1])], null) + note(`ردیف اول مربع ۱ تا ۱۰ و ردیف دوم مربع ۱۱ تا ۲۰ است.`)),
        note('قاعده‌ها: aᵐ × aⁿ = aᵐ⁺ⁿ · aᵐ ÷ aⁿ = aᵐ⁻ⁿ · (aᵐ)ⁿ = aᵐⁿ · (ab)ⁿ = aⁿbⁿ'));
    },
  });

  /* ---------- ۲۲. نماد علمی ---------- */
  MK.add('sci', {
    inputs: [
      { k: 'mode', label: 'تبدیل', type: 'select', def: 'to', options: [['to', 'عدد معمولی ← نماد علمی'], ['from', 'نماد علمی ← عدد معمولی']] },
      { k: 'x', label: 'عدد', type: 'num', def: '45300000', showIf: (r) => r.mode === 'to' },
      { k: 'a', label: 'ضریب a (۱ ≤ a < ۱۰)', type: 'num', def: '3.2', showIf: (r) => r.mode === 'from' },
      { k: 'e', label: 'توان n (برای ۱۰ⁿ)', type: 'int', def: '5', showIf: (r) => r.mode === 'from' },
    ],
    examples: [{ label: '۴۵٬۳۰۰٬۰۰۰', v: { mode: 'to', x: '45300000' } }, { label: '۰٫۰۰۰۷۲', v: { mode: 'to', x: '0.00072' } }, { label: '۳٫۲×۱۰⁵', v: { mode: 'from', a: '3.2', e: '5' } }, { label: '۶٫۰۲×۱۰⁻³', v: { mode: 'from', a: '6.02', e: '-3' } }],
    run(v) {
      const t10 = (k) => (k >= 0 ? new Fr(10n ** BigInt(k)) : new Fr(1n, 10n ** BigInt(-k)));
      if (v.str('mode') === 'to') {
        const x = v.fr('x'); if (x.isZero()) throw new Err('صفر نماد علمی ندارد.');
        const ax = x.abs(); let e = 0;
        while (ax.cmp(t10(e + 1)) >= 0 && e < 300) e++;
        while (ax.cmp(t10(e)) < 0 && e > -300) e--;
        const mant = ax.div(t10(e)), ms = (x.sign() < 0 ? '−' : '') + MK.decStr(mant, 15);
        const moves = Math.abs(e);
        return R(big(`${ms} × 10<sup>${MK.minus(e)}</sup>`),
          sec('مرحله‌ها', ol([`ممیز را طوری جابه‌جا می‌کنیم که فقط یک رقم غیرصفر قبل از آن بماند: ${m(ms)}`,
            e === 0 ? 'ممیز جابه‌جا نشد؛ توان ۰ است.' : `ممیز را ${m(moves)} رقم به ${e > 0 ? 'چپ' : 'راست'} بردیم؛ ${e > 0 ? 'عدد بزرگ است پس توان مثبت' : 'عدد کوچک‌تر از ۱ است پس توان منفی'}: ${m(`10<sup>${MK.minus(e)}</sup>`)}`])),
          note(`شرط نماد علمی: ضریب بین ۱ و ۱۰ (۱ ≤ ${m(ms.replace('−', ''))} < ۱۰) ✓`));
      }
      const a = v.fr('a'), e = v.int('e', { min: -40, max: 40 });
      if (a.isZero()) throw new Err('ضریب نباید صفر باشد.');
      const val = a.mul(t10(e));
      return R(big(MK.decStr(val, 80)), sec('مرحله‌ها', ol([`${m(`10<sup>${MK.minus(e)}</sup> = ${MK.decStr(t10(e), 45)}`)}`, `ممیز ${m(H(a))} را ${m(Math.abs(e))} رقم به ${e > 0 ? 'راست' : 'چپ'} می‌بریم (جای خالی را صفر می‌گذاریم).`])),
        a.abs().cmp(ONE) < 0 || a.abs().cmp(new Fr(10)) >= 0 ? warn('توجه: ضریب در نماد علمی استاندارد باید بین ۱ و ۱۰ باشد.') : '');
    },
  });

  /* ---------- ۲۳. معادلهٔ درجه اول ---------- */
  MK.add('linear', {
    inputs: [{ k: 'a', label: 'a (ضریب x سمت چپ)', type: 'num', def: '5' }, { k: 'b', label: 'b (عدد سمت چپ)', type: 'num', def: '-3' },
      { k: 'c', label: 'c (ضریب x سمت راست)', type: 'num', def: '2' }, { k: 'd', label: 'd (عدد سمت راست)', type: 'num', def: '9' }],
    examples: [{ label: '۵x−۳ = ۲x+۹', v: { a: '5', b: '-3', c: '2', d: '9' } }, { label: '۳x+۷ = ۱۶', v: { a: '3', b: '7', c: '0', d: '16' } }, { label: 'x/2 + ۱ = ۴', v: { a: '1/2', b: '1', c: '0', d: '4' } }, { label: 'بی‌شمار جواب', v: { a: '2', b: '4', c: '2', d: '4' } }],
    run(v) {
      const a = v.fr('a'), b = v.fr('b'), c = v.fr('c'), d = v.fr('d');
      const eq = `${lin([[a, 'x'], [b, '']])} = ${lin([[c, 'x'], [d, '']])}`, k = a.sub(c), rhs = d.sub(b);
      const steps = [`معادله: ${m(eq)}`, `جمله‌های x را به چپ و عددها را به راست می‌بریم (علامت عوض می‌شود): ${m(`(${H(a)} − ${paren(c)})x = ${H(d)} − ${paren(b)}`)}`, `ساده می‌کنیم: ${m(`${lin([[k, 'x']])} = ${H(rhs)}`)}`];
      if (k.isZero()) return R(big(rhs.isZero() ? 'بی‌شمار جواب' : 'بدون جواب'), sec('مرحله‌ها', ol(steps)), rhs.isZero() ? note('طرفین همیشه برابرند ⇒ هر عددی جواب است.') : warn('به تناقض رسیدیم (۰ = عدد ناصفر) ⇒ معادله جواب ندارد.'));
      const x = rhs.div(k); steps.push(`دو طرف را بر ${m(H(k))} تقسیم می‌کنیم: ${m(`x = ${H(rhs)} ÷ ${paren(k)} = ${H(x)}`)}`);
      const L = a.mul(x).add(b), Rr = c.mul(x).add(d);
      return R(big(`x = ${H(x)}`), sec('مرحله‌ها', ol(steps)), good(`راستی‌آزمایی: سمت چپ = ${m(H(L))} · سمت راست = ${m(H(Rr))} ${L.eq(Rr) ? '✓ برابرند' : '✗'}`), note(`اعشاری: ${m(MK.decStr(x, 8))}`));
    },
  });

  /* ---------- ۲۴. الگوی عددی ---------- */
  MK.add('sequence', {
    inputs: [{ k: 'terms', label: 'جمله‌های اول (۳ تا ۱۰ عدد)', type: 'text', def: '3, 7, 11, 15', hint: 'با کاما یا فاصله جدا کنید' }, { k: 'n', label: 'جملهٔ چندم را حساب کنیم؟', type: 'int', def: '20' }],
    examples: [{ label: 'حسابی', v: { terms: '3, 7, 11, 15', n: '20' } }, { label: 'هندسی', v: { terms: '2, 6, 18, 54', n: '8' } }, { label: 'مربعی', v: { terms: '2, 6, 12, 20, 30', n: '10' } }, { label: 'مربع‌ها', v: { terms: '1, 4, 9, 16, 25', n: '12' } }],
    run(v) {
      const t = v.list('terms', { min: 3, max: 10 }), N = v.int('n', { min: 1, max: 40 }), L = t.length;
      const d1 = t.slice(1).map((x, i) => x.sub(t[i])), d2 = d1.slice(1).map((x, i) => x.sub(d1[i]));
      const allEq = (arr) => arr.every((x) => x.eq(arr[0]));
      const sub = (arr) => `<div class="m wrapok">${arr.map(H).join('&nbsp;&nbsp;،&nbsp;&nbsp;')}</div>`;
      let type, formula, nth, next = [], steps = [];
      if (allEq(d1)) {
        const d = d1[0], a1 = t[0]; type = d.isZero() ? 'الگوی ثابت (حسابی با اختلاف صفر)' : 'الگوی حسابی (اختلاف ثابت)';
        formula = `aₙ = ${lin([[d, 'n'], [a1.sub(d), '']])}`; nth = a1.add(d.mul(new Fr(N - 1)));
        for (let i = 1; i <= 3; i++) next.push(t[L - 1].add(d.mul(new Fr(i))));
        steps = [`تفاضل جمله‌های متوالی: ${sub(d1)}`, `همه برابر ${m(H(d))} است ⇒ الگو حسابی با قدر نسبت جمعی ${m(H(d))}.`, `فرمول: ${m(`aₙ = a₁ + (n − 1)d = ${H(a1)} + (n − 1) × ${paren(d)}`)} = ${m(lin([[d, 'n'], [a1.sub(d), '']]))}`];
      } else if (t.every((x) => !x.isZero()) && allEq(t.slice(1).map((x, i) => x.div(t[i])))) {
        const r = t[1].div(t[0]), a1 = t[0]; type = 'الگوی هندسی (نسبت ثابت)';
        if (Math.abs(N) > 40) throw new Err('n خیلی بزرگ است.');
        formula = `aₙ = ${H(a1)} × ${paren(r)}<sup>n−1</sup>`; nth = a1.mul(r.pow(N - 1));
        for (let i = 1; i <= 3; i++) next.push(t[L - 1].mul(r.pow(i)));
        steps = [`نسبت جمله‌های متوالی: ${sub(t.slice(1).map((x, i) => x.div(t[i])))}`, `همه برابر ${m(H(r))} است ⇒ الگو هندسی.`, `فرمول: ${m(`aₙ = a₁ × r<sup>n−1</sup>`)}`];
      } else if (L >= 4 && allEq(d2)) {
        const D = d2[0], A = D.div(new Fr(2)), B = d1[0].sub(A.mul(new Fr(3))), C = t[0].sub(A).sub(B); type = 'الگوی مرتبهٔ دوم (تفاضل دوم ثابت)';
        formula = `aₙ = ${lin([[A, 'n²'], [B, 'n'], [C, '']])}`; nth = A.mul(new Fr(N * N)).add(B.mul(new Fr(N))).add(C);
        for (let i = 1; i <= 3; i++) { const q = L + i; next.push(A.mul(new Fr(q * q)).add(B.mul(new Fr(q))).add(C)); }
        steps = [`تفاضل اول: ${sub(d1)}`, `تفاضل دوم: ${sub(d2)} (ثابت = ${m(H(D))})`, `ضریب n² برابر نصف تفاضل دوم است: ${m(`${H(D)} ÷ 2 = ${H(A)}`)}`, `بقیهٔ ضریب‌ها را با جمله‌های اول پیدا می‌کنیم: ${m(lin([[A, 'n²'], [B, 'n'], [C, '']]))}`];
      } else return R(warn('الگوی ساده‌ای (حسابی، هندسی یا مرتبهٔ دوم) پیدا نشد؛ جمله‌های بیشتری وارد کنید یا ورودی را بررسی کنید.'), sec('تفاضل‌ها', sub(d1)));
      return R(big(`${formula}`), `<p style="margin:0"><span class="badge">${type}</span></p>`, sec('تشخیص الگو', ol(steps)),
        sec('سه جملهٔ بعدی', chips(next.map(H))), sec(`جملهٔ ${N}‌ام`, `<p style="margin:0;font-size:1.2rem">${m(`a<sub>${N}</sub> = ${H(nth)}`)}</p>`));
    },
  });
  /* ---------- ۲۵. میانگین، میانه و مد ---------- */
  const medOf = (arr) => { const k = arr.length; return k % 2 ? arr[(k - 1) / 2] : arr[k / 2 - 1].add(arr[k / 2]).div(new Fr(2)); };
  MK.add('stats', {
    inputs: [{ k: 'data', label: 'داده‌ها (تا ۶۰ عدد)', type: 'text', def: '12, 15, 11, 15, 18, 20, 15, 9', hint: 'با کاما یا فاصله جدا کنید' }],
    examples: [{ label: 'نمره‌ها', v: { data: '12, 15, 11, 15, 18, 20, 15, 9' } }, { label: 'تعداد فرد', v: { data: '3 7 7 2 9' } }, { label: 'اعشاری', v: { data: '1.5, 2.5, 2.5, 4' } }],
    run(v) {
      const raw = v.list('data', { min: 1, max: 60 }), s = raw.slice().sort((a, b) => a.cmp(b)), n = s.length;
      const sum = s.reduce((a, b) => a.add(b), new Fr(0)), mean = sum.div(new Fr(n)), med = medOf(s);
      const freq = new Map(); s.forEach((x) => freq.set(x.str(), (freq.get(x.str()) || 0) + 1));
      const keys = [...freq.keys()], top = Math.max(...freq.values()), modes = top === 1 ? [] : s.filter((x, i) => freq.get(x.str()) === top && (i === 0 || !s[i - 1].eq(x)));
      const lower = s.slice(0, Math.floor(n / 2)), upper = s.slice(Math.ceil(n / 2)), q1 = lower.length ? medOf(lower) : s[0], q3 = upper.length ? medOf(upper) : s[n - 1];
      const range = s[n - 1].sub(s[0]), D = (f) => `${H(f)}${f.isInt() ? '' : ` ≈ ${MK.decStr(f, 4)}`}`;
      let chart = '';
      if (keys.length <= 14) {
        chart = sec('جدول و نمودار فراوانی', table(keys.map((k) => [MK.minus(k), freq.get(k), `${nf(freq.get(k) / n * 100, 1)}٪`]), ['مقدار', 'فراوانی', 'درصد']) +
          `<div class="bars" style="margin-top:10px">${keys.map((k) => `<div class="bar-row"><span>${MK.minus(k)}</span><i style="width:${freq.get(k) / top * 100}%"></i><b>${freq.get(k)}</b></div>`).join('')}</div>`);
      }
      return R(big(`میانگین = ${D(mean)}`),
        sec('داده‌های مرتب‌شده', `<div class="m wrapok">${s.map(H).join('&nbsp;&nbsp;،&nbsp;&nbsp;')}</div>`),
        table([[n, H(sum), D(mean), D(med), modes.length ? modes.map(H).join('، ') : 'ندارد']], ['تعداد', 'مجموع', 'میانگین', 'میانه', 'مد']),
        sec('توضیح', ol([`میانگین = مجموع ÷ تعداد = ${m(`${H(sum)} ÷ ${n} = ${H(mean)}`)}`,
          `میانه: بعد از مرتب‌کردن، ${n % 2 ? `داده‌ٔ وسط (جایگاه ${m((n + 1) / 2)}) = ${m(H(med))}` : `میانگین دو دادهٔ وسط (جایگاه‌های ${m(n / 2)} و ${m(n / 2 + 1)}) = ${m(H(med))}`}`,
          `مد: ${modes.length ? `پرتکرارترین داده (${m(top)} بار): ${m(modes.map(H).join('، '))}` : 'هیچ دادهٔ تکراری وجود ندارد، پس مد ندارد'}`])),
        sec('پراکندگی', table([[H(s[0]), H(s[n - 1]), D(range), D(q1), D(q3), D(q3.sub(q1))]], ['کمینه', 'بیشینه', 'دامنه', 'چارک اول', 'چارک سوم', 'دامنهٔ میان‌چارکی'])), chart);
    },
  });

  /* ---------- ۲۶. دستگاه مختصات ---------- */
  const span = (vals) => { let lo = Math.floor(Math.min(0, ...vals)) - 2, hi = Math.ceil(Math.max(0, ...vals)) + 2; if (hi - lo < 8) { const c = Math.ceil((8 - (hi - lo)) / 2); lo -= c; hi += c; } return [lo, hi]; };
  const COORD = { min: -1000, max: 1000 };
  MK.add('coord', {
    inputs: [{ k: 'x1', label: 'x نقطهٔ A', type: 'num', def: '-3' }, { k: 'y1', label: 'y نقطهٔ A', type: 'num', def: '2' }, { k: 'x2', label: 'x نقطهٔ B', type: 'num', def: '5' }, { k: 'y2', label: 'y نقطهٔ B', type: 'num', def: '8' }],
    examples: [{ label: 'A(−۳،۲) B(۵،۸)', v: { x1: '-3', y1: '2', x2: '5', y2: '8' } }, { label: 'خط افقی', v: { x1: '1', y1: '4', x2: '7', y2: '4' } }, { label: 'خط قائم', v: { x1: '2', y1: '-3', x2: '2', y2: '5' } }],
    run(v) {
      const x1 = v.fr('x1'), y1 = v.fr('y1'), x2 = v.fr('x2'), y2 = v.fr('y2');
      [x1, y1, x2, y2].forEach((f) => { if (f.num() < COORD.min || f.num() > COORD.max) throw new Err('مختصات باید بین ‎−۱۰۰۰ و ۱۰۰۰ باشند.'); });
      const dx = x2.sub(x1), dy = y2.sub(y1), d2 = dx.mul(dx).add(dy.mul(dy)), mx = x1.add(x2).div(new Fr(2)), my = y1.add(y2).div(new Fr(2));
      let dist = d2.isInt() && d2.n < 10n ** 12n ? MK.radHtml(Number(d2.n)) : `√(${H(d2)})`;
      const approx = Math.sqrt(d2.num());
      const P = (a, b) => `(${H(a)}، ${H(b)})`;
      let slope, eqn = '', slopeStr;
      if (dx.isZero() && dy.isZero()) { slopeStr = 'دو نقطه یکی‌اند؛ شیب تعریف نمی‌شود.'; }
      else if (dx.isZero()) { slopeStr = 'خط قائم است؛ شیب تعریف‌نشده.'; eqn = `x = ${H(x1)}`; }
      else { slope = dy.div(dx); const b0 = y1.sub(slope.mul(x1)); slopeStr = `${m(`m = ${frac(H(dy), H(dx))} = ${H(slope)}`)}`; eqn = `y = ${lin([[slope, 'x'], [b0, '']])}`; }
      const xs = [x1.num(), x2.num()], ys = [y1.num(), y2.num()], [xl, xh] = span(xs), [yl, yh] = span(ys), Pl = MK.plane(xl, xh, yl, yh), { X, Y } = Pl;
      let g = Pl.g;
      g += line(X(xs[0]), Y(ys[0]), X(xs[1]), Y(ys[0]), 'g-thin') + line(X(xs[1]), Y(ys[0]), X(xs[1]), Y(ys[1]), 'g-thin') + line(X(xs[0]), Y(ys[0]), X(xs[1]), Y(ys[1]), 'g-a');
      g += MK.dot(X(xs[0]), Y(ys[0]), 5) + MK.dot(X(xs[1]), Y(ys[1]), 5, 'g-dot-b') + MK.dot(X(mx.num()), Y(my.num()), 4, 'g-dot-a');
      g += txt(X(xs[0]), Y(ys[0]) - 10, 'A', 'a') + txt(X(xs[1]), Y(ys[1]) - 10, 'B', 'b') + txt(X(mx.num()), Y(my.num()) + 18, 'M', 'sm');
      return R(big(`AB = ${dist}${d2.isInt() && MK.sqrtSimp(Number(d2.n)).r === 1 ? '' : ` ≈ ${nf(approx, 3)}`}`), svg(Pl.W, Pl.H, g, 'نقاط روی صفحهٔ مختصات'),
        sec('فاصله', ol([`اختلاف طول‌ها: ${m(`${H(x2)} − ${paren(x1)} = ${H(dx)}`)} · اختلاف عرض‌ها: ${m(`${H(y2)} − ${paren(y1)} = ${H(dy)}`)}`, `طبق فیثاغورس: ${m(`AB² = ${H(dx)}² + ${H(dy)}² = ${H(d2)}`)}`, `${m(`AB = √${H(d2)} = ${dist}`)}`])),
        sec('وسط پاره‌خط', `<p style="margin:0">${m(`M = ${frac(`${H(x1)} + ${paren(x2)}`, 2)} ، ${frac(`${H(y1)} + ${paren(y2)}`, 2)}`)} = ${m(P(mx, my))}</p>`),
        sec('شیب و معادلهٔ خط', `<p style="margin:0">${slopeStr}${eqn ? `<br>معادله: ${m(eqn)}` : ''}</p>`));
    },
  });

  /* ---------- ۲۷. نمودار خط y = ax + b ---------- */
  const clipRect = (P, id, a, b, c, d) => `<clipPath id="${id}"><rect x="${P.X(a)}" y="${P.Y(d)}" width="${P.X(b) - P.X(a)}" height="${P.Y(c) - P.Y(d)}"/></clipPath>`;
  MK.add('linegraph', {
    inputs: [{ k: 'a', label: 'a (شیب)', type: 'num', def: '2' }, { k: 'b', label: 'b (عرض از مبدأ)', type: 'num', def: '-3' }],
    examples: [{ label: 'y=2x−3', v: { a: '2', b: '-3' } }, { label: 'y=−x/2+1', v: { a: '-1/2', b: '1' } }, { label: 'خط افقی y=4', v: { a: '0', b: '4' } }, { label: 'از مبدأ', v: { a: '3', b: '0' } }],
    run(v) {
      const a = v.fr('a'), b = v.fr('b'), P = MK.plane(-10, 10, -10, 10), { X, Y } = P, an = a.num(), bn = b.num();
      const f = (x) => an * x + bn;
      const g = P.g.replace(/$/, '') + clipRect(P, 'clip-lg', -10, 10, -10, 10) + `<g clip-path="url(#clip-lg)">${line(X(-10), Y(f(-10)), X(10), Y(f(10)), 'g-a')}</g>` +
        MK.dot(X(0), Y(bn), 5, 'g-dot-b') + (a.isZero() ? '' : MK.dot(X(-bn / an), Y(0), 5, 'g-dot-b'));
      const xs = [-3, -2, -1, 0, 1, 2, 3].map((x) => new Fr(x)), ys = xs.map((x) => a.mul(x).add(b));
      const dirText = a.isZero() ? 'a = ۰ ⇒ خط افقی (ثابت) است.' : a.sign() > 0 ? 'a > ۰ ⇒ خط صعودی است (با افزایش x، مقدار y زیاد می‌شود).' : 'a < ۰ ⇒ خط نزولی است (با افزایش x، مقدار y کم می‌شود).';
      return R(big(`y = ${lin([[a, 'x'], [b, '']])}`), svg(P.W, P.H, g, 'نمودار خط'),
        sec('جدول مقدارها', table([ys.map(H)], xs.map((x) => `x=${H(x)}`))),
        sec('ویژگی‌ها', ol([`شیب: ${m(H(a))} — ${dirText}`, `محل برخورد با محور y: ${m(`(0 ، ${H(b)})`)}`, a.isZero() ? 'با محور x برخورد ندارد (موازی آن است).' : `محل برخورد با محور x: ${m(`y = 0 ⇒ x = ${H(b.neg().div(a))}`)} ⇒ ${m(`(${H(b.neg().div(a))} ، 0)`)}`, `هر ۱ واحد حرکت به راست، y به اندازهٔ ${m(H(a))} تغییر می‌کند.`])));
    },
  });

  /* ---------- ۲۸. اتحادها و تجزیه ---------- */
  const ILAB = {
    sq: { p: 'ضریب x (p)', q: 'عدد ثابت (q)' }, diff: { p: 'ضریب x (p)', q: 'عدد ثابت (q)' },
    xab: { q: 'عدد اول (a)', r: 'عدد دوم (b)' }, factor: { q: 'ضریب x (B)', r: 'عدد ثابت (C)' },
  };
  MK.add('identities', {
    inputs: [
      { k: 'type', label: 'نوع', type: 'select', def: 'sq', options: [['sq', 'مربع دوجمله‌ای (px + q)²'], ['diff', 'مزدوج (px + q)(px − q)'], ['xab', 'جمله مشترک (x + a)(x + b)'], ['factor', 'تجزیهٔ x² + Bx + C']] },
      { k: 'p', label: 'p', type: 'num', def: '1', showIf: (r) => r.type === 'sq' || r.type === 'diff' },
      { k: 'q', label: 'q', type: 'num', def: '3' },
      { k: 'r', label: 'r', type: 'num', def: '5', showIf: (r) => r.type === 'xab' || r.type === 'factor' },
    ],
    examples: [{ label: '(x+3)²', v: { type: 'sq', p: '1', q: '3' } }, { label: '(2x−5)²', v: { type: 'sq', p: '2', q: '-5' } }, { label: '(3x+4)(3x−4)', v: { type: 'diff', p: '3', q: '4' } }, { label: '(x+2)(x+7)', v: { type: 'xab', q: '2', r: '7' } }, { label: 'x²+5x+6', v: { type: 'factor', q: '5', r: '6' } }, { label: 'x²−x−12', v: { type: 'factor', q: '-1', r: '-12' } }],
    run(v, ctx) {
      const type = v.str('type'); relabel(ctx, ILAB[type]);
      const Z = new Fr(0), q = v.fr('q'); let out;
      if (type === 'sq' || type === 'diff') {
        const p = v.fr('p'), P2 = p.mul(p), Q2 = q.mul(q);
        if (type === 'sq') {
          const mid = new Fr(2).mul(p).mul(q), expr = `(${lin([[p, 'x'], [q, '']])})²`, res = lin([[P2, 'x²'], [mid, 'x'], [Q2, '']]);
          let area = '';
          if (p.eq(ONE) && q.sign() > 0) {
            const A = 110, B = 56, T = A + B, s = poly([[10, 10], [10 + A, 10], [10 + A, 10 + A], [10, 10 + A]], 'g-fa') + poly([[10 + A, 10], [10 + T, 10], [10 + T, 10 + A], [10 + A, 10 + A]], 'g-fg') + poly([[10, 10 + A], [10 + A, 10 + A], [10 + A, 10 + T], [10, 10 + T]], 'g-fg') + poly([[10 + A, 10 + A], [10 + T, 10 + A], [10 + T, 10 + T], [10 + A, 10 + T]], 'g-fb') +
              txt(10 + A / 2, 10 + A / 2 + 5, 'x²', 'a') + txt(10 + A + B / 2, 10 + A / 2 + 5, `${H(q)}x`, 'a') + txt(10 + A / 2, 10 + A + B / 2 + 5, `${H(q)}x`, 'a') + txt(10 + A + B / 2, 10 + A + B / 2 + 5, H(Q2), 'b');
            area = sec('مدل مساحتی (اندازه‌ها نمادین‌اند)', svg(190, 190, s, 'مدل مساحتی مربع دوجمله‌ای'));
          }
          out = [`${m(expr + ' = ' + res)}`, [`اتحاد: ${m('(A + B)² = A² + 2AB + B²')} با ${m(`A = ${lin([[p, 'x']])}`)} و ${m(`B = ${H(q)}`)}`, `${m('A²')} = ${m(lin([[P2, 'x²']]))} · ${m('2AB')} = ${m(lin([[mid, 'x']]))} · ${m('B²')} = ${m(H(Q2))}`], area, (x) => [p.mul(x).add(q), P2.mul(x).mul(x).add(mid.mul(x)).add(Q2)].map((f, i) => (i === 0 ? f.mul(f) : f))];
        } else {
          const expr = `(${lin([[p, 'x'], [q, '']])})(${lin([[p, 'x'], [q.neg(), '']])})`, res = lin([[P2, 'x²'], [Q2.neg(), '']]);
          out = [`${m(expr + ' = ' + res)}`, [`اتحاد مزدوج: ${m('(A + B)(A − B) = A² − B²')}`, `${m('A²')} = ${m(lin([[P2, 'x²']]))} و ${m('B²')} = ${m(H(Q2))} ⇒ ${m(res)}`], '', (x) => [p.mul(x).add(q).mul(p.mul(x).sub(q)), P2.mul(x).mul(x).sub(Q2)]];
        }
      } else if (type === 'xab') {
        const r = v.fr('r'), s = q.add(r), pr = q.mul(r), expr = `(${lin([[ONE, 'x'], [q, '']])})(${lin([[ONE, 'x'], [r, '']])})`, res = lin([[ONE, 'x²'], [s, 'x'], [pr, '']]);
        out = [`${m(expr + ' = ' + res)}`, [`اتحاد جمله مشترک: ${m('(x + a)(x + b) = x² + (a + b)x + ab')}`, `${m(`a + b = ${H(q)} + ${paren(r)} = ${H(s)}`)} و ${m(`ab = ${H(q)} × ${paren(r)} = ${H(pr)}`)}`], '', (x) => [x.add(q).mul(x.add(r)), x.mul(x).add(s.mul(x)).add(pr)]];
      } else {
        const B = q, C = v.fr('r'); if (!B.isInt() || !C.isInt()) throw new Err('برای تجزیه، B و C باید عدد صحیح باشند.');
        const Bn = Number(B.n), Cn = Number(C.n); if (Math.abs(Cn) > 1e9) throw new Err('C خیلی بزرگ است.');
        let found = null; const pairs = [];
        if (Cn === 0) found = [0, Bn];
        else MK.divisors(Math.abs(Cn)).forEach((d) => [[d, Cn / d], [-d, -Cn / d]].forEach(([u, w]) => { if (u <= w) { pairs.push([u, w, u + w]); if (u + w === Bn && !found) found = [u, w]; } }));
        const head = `${m(lin([[ONE, 'x²'], [B, 'x'], [C, '']]))}`;
        if (!found) { return R(big('با اعداد صحیح تجزیه نمی‌شود'), sec('بررسی', ol([`دنبال دو عدد با حاصل‌ضرب ${m(Cn)} و مجموع ${m(Bn)} می‌گردیم.`, 'هیچ جفتی مجموع درخواستی را نمی‌دهد.'])), table(pairs.slice(0, 12).map(([u, w, s]) => [`${u} × ${w}`, s]), ['جفت (حاصل‌ضرب C)', 'مجموع'])); }
        const [u, w] = found, res = `(${lin([[ONE, 'x'], [new Fr(u), '']])})(${lin([[ONE, 'x'], [new Fr(w), '']])})`;
        out = [`${head} = ${m(res)}`, [`دو عدد می‌خواهیم که ${m(`حاصل‌ضرب = C = ${Cn}`)} و ${m(`مجموع = B = ${Bn}`)} باشد.`, `جفت درست: ${m(`${u} × ${w} = ${Cn}`)} و ${m(`${u} + ${w} = ${Bn}`)} ✓`, `پس ${m(head)} = ${m(res)}`], pairs.length ? sec('جفت‌های ممکن', table(pairs.slice(0, 14).map(([a1, b1, s]) => [`${a1} × ${b1}`, s]), ['جفت (حاصل‌ضرب C)', 'مجموع'])) : '',
          (x) => [x.mul(x).add(B.mul(x)).add(C), x.add(new Fr(u)).mul(x.add(new Fr(w)))]];
      }
      const [title, steps, extra, ev] = out, x0 = new Fr(2), [l, rr] = ev(x0).map((z) => z);
      return R(big(title.replace(/^<span class="m">/, '<span class="m">')), sec('چطور؟', ol(steps)), extra || '', good(`آزمون عددی با x = ۲: دو طرف ${m(H(l))} و ${m(H(rr))} ${l.eq(rr) ? '✓ برابرند' : '✗'}`));
    },
  });

  /* ---------- ۲۹. دستگاه دو معادله ---------- */
  const eq2 = (a, b, c) => `${lin([[a, 'x'], [b, 'y']])} = ${H(c)}`;
  const lineABC = (P, a, b, c, cls, L) => {
    if (a.isZero() && b.isZero()) return '';
    if (b.isZero()) { const x = c.div(a).num(); return line(P.X(x), P.Y(-L), P.X(x), P.Y(L), cls); }
    const y = (x) => (c.num() - a.num() * x) / b.num(); return line(P.X(-L), P.Y(y(-L)), P.X(L), P.Y(y(L)), cls);
  };
  MK.add('system2', {
    inputs: [{ k: 'a1', label: 'a₁', type: 'num', def: '2' }, { k: 'b1', label: 'b₁', type: 'num', def: '3' }, { k: 'c1', label: 'c₁', type: 'num', def: '12' },
      { k: 'a2', label: 'a₂', type: 'num', def: '1' }, { k: 'b2', label: 'b₂', type: 'num', def: '-1' }, { k: 'c2', label: 'c₂', type: 'num', def: '1' }],
    hintText: 'a₁x + b₁y = c₁  و  a₂x + b₂y = c₂',
    examples: [{ label: 'جواب یکتا', v: { a1: '2', b1: '3', c1: '12', a2: '1', b2: '-1', c2: '1' } }, { label: 'موازی', v: { a1: '1', b1: '2', c1: '4', a2: '2', b2: '4', c2: '9' } }, { label: 'منطبق', v: { a1: '1', b1: '1', c1: '3', a2: '2', b2: '2', c2: '6' } }, { label: 'ضریب منفی', v: { a1: '3', b1: '-2', c1: '4', a2: '5', b2: '4', c2: '28' } }],
    run(v) {
      const [a1, b1, c1, a2, b2, c2] = ['a1', 'b1', 'c1', 'a2', 'b2', 'c2'].map((k) => v.fr(k));
      const det = a1.mul(b2).sub(a2.mul(b1)), head = ol([`معادلهٔ ۱: ${m(eq2(a1, b1, c1))}`, `معادلهٔ ۲: ${m(eq2(a2, b2, c2))}`]);
      const L0 = 10; let pic, body;
      if (!det.isZero()) {
        let x, y, steps = [];
        if (a1.isZero() || a2.isZero()) {
          const [ka, kb, kc, oa, ob, oc] = a1.isZero() ? [a1, b1, c1, a2, b2, c2] : [a2, b2, c2, a1, b1, c1];
          y = kc.div(kb); x = oc.sub(ob.mul(y)).div(oa);
          steps = [`یکی از معادله‌ها فقط y دارد: ${m(`${H(kb)}y = ${H(kc)} ⇒ y = ${H(y)}`)}`, `جایگذاری در معادلهٔ دیگر: ${m(`${lin([[oa, 'x']])} + ${paren(ob.mul(y))} = ${H(oc)} ⇒ x = ${H(x)}`)}`];
        } else {
          const e1 = [a1.mul(a2), b1.mul(a2), c1.mul(a2)], e2 = [a2.mul(a1), b2.mul(a1), c2.mul(a1)], dy = e1[1].sub(e2[1]), dc = e1[2].sub(e2[2]);
          y = dc.div(dy); x = c1.sub(b1.mul(y)).div(a1);
          steps = [`برای حذف x: معادلهٔ ۱ را در ${m(paren(a2))} و معادلهٔ ۲ را در ${m(paren(a1))} ضرب می‌کنیم:`, m(eq2(e1[0], e1[1], e1[2])), m(eq2(e2[0], e2[1], e2[2])),
            `معادله‌ها را از هم کم می‌کنیم: ${m(`${lin([[dy, 'y']])} = ${H(dc)}`)} ⇒ ${m(`y = ${H(y)}`)}`, `جایگذاری در معادلهٔ ۱: ${m(`${lin([[a1, 'x']])} + ${paren(b1.mul(y))} = ${H(c1)}`)} ⇒ ${m(`x = ${H(x)}`)}`];
        }
        const L = Math.max(10, Math.ceil(Math.abs(x.num())) + 4, Math.ceil(Math.abs(y.num())) + 4), P = MK.plane(-L, L, -L, L);
        pic = svg(P.W, P.H, P.g + clipRect(P, 'clip-s', -L, L, -L, L) + `<g clip-path="url(#clip-s)">${lineABC(P, a1, b1, c1, 'g-a', L)}${lineABC(P, a2, b2, c2, 'g-b', L)}</g>` + MK.dot(P.X(x.num()), P.Y(y.num()), 6, 'g-dot-b') + txt(P.X(x.num()) + 6, P.Y(y.num()) - 10, `(${MK.n(x.num(), 2)}، ${MK.n(y.num(), 2)})`, 'b'), 'تقاطع دو خط');
        body = R(big(`x = ${H(x)} ، y = ${H(y)}`), sec('معادله‌ها', head), sec('روش حذفی', ol(steps)),
          good(`راستی‌آزمایی: معادلهٔ ۱: ${m(H(a1.mul(x).add(b1.mul(y))))} = ${m(H(c1))} ✓ · معادلهٔ ۲: ${m(H(a2.mul(x).add(b2.mul(y))))} = ${m(H(c2))} ✓`), sec('تعبیر هندسی: نقطهٔ برخورد دو خط', pic));
      } else {
        const same = a1.mul(c2).eq(a2.mul(c1)) && b1.mul(c2).eq(b2.mul(c1)) && !(a1.isZero() && b1.isZero() && a2.isZero() && b2.isZero()) && (!(a1.isZero() && b1.isZero()) || c1.isZero()) && (!(a2.isZero() && b2.isZero()) || c2.isZero());
        const P = MK.plane(-L0, L0, -L0, L0);
        pic = svg(P.W, P.H, P.g + clipRect(P, 'clip-s', -L0, L0, -L0, L0) + `<g clip-path="url(#clip-s)">${lineABC(P, a1, b1, c1, 'g-a', L0)}${lineABC(P, a2, b2, c2, 'g-b', L0)}</g>`, 'خط‌ها');
        body = R(big(same ? 'بی‌شمار جواب (خط‌ها بر هم منطبق‌اند)' : 'بدون جواب (خط‌ها موازی‌اند)'), sec('معادله‌ها', head),
          note(`دترمینان ضریب‌ها: ${m(`a₁b₂ − a₂b₁ = ${H(det)}`)} = ۰ ⇒ شیب دو خط برابر است.`), same ? note('یکی از معادله‌ها مضربی از دیگری است.') : warn('شیب‌ها برابر ولی عرض از مبدأها متفاوت‌اند.'), pic);
      }
      return body;
    },
  });

  /* ---------- ۳۰. احتمال و شبیه‌ساز ---------- */
  const EXP = {
    coin: { name: 'سکه', out: ['شیر', 'خط'], w: [1, 1], draw: () => (Math.random() < 0.5 ? 0 : 1) },
    die: { name: 'تاس', out: [1, 2, 3, 4, 5, 6], w: [1, 1, 1, 1, 1, 1], draw: () => Math.floor(Math.random() * 6) },
    dice2: { name: 'مجموع دو تاس', out: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], w: [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1], draw: () => Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6) },
  };
  MK.add('probability', {
    render(ctx) {
      ctx.form.innerHTML = `<label class="field"><span>آزمایش</span><select name="exp">${Object.keys(EXP).map((k) => `<option value="${k}">${EXP[k].name}</option>`).join('')}</select></label>
        <div class="btn-row">${[1, 10, 100, 1000].map((n) => `<button type="button" class="btn small" data-n="${n}">${n} بار</button>`).join('')}<button type="button" class="btn small ghost" data-reset>پاک کردن</button></div>
        <h3 style="margin:14px 0 6px;font-size:1rem">احتمال نظری</h3>
        <label class="field"><span>حالت‌های مطلوب</span><input name="fav" dir="ltr" inputmode="numeric" value="3"></label>
        <label class="field"><span>همهٔ حالت‌های ممکن (هم‌شانس)</span><input name="tot" dir="ltr" inputmode="numeric" value="10"></label>`;
      ctx.out.innerHTML = '<div class="sim"></div><div class="calc" style="margin-top:14px"></div>';
      const sim = ctx.out.querySelector('.sim'), calc = ctx.out.querySelector('.calc'); let counts = {}, total = 0, last = [];
      const cur = () => EXP[ctx.form.elements.exp.value];
      const paint = () => {
        const e = cur(), W = e.w.reduce((a, b) => a + b, 0), th = e.w.map((w) => w / W), fr = e.out.map((_, i) => (counts[i] || 0) / (total || 1));
        const mx = Math.max(...th, ...fr, 0.0001);
        const rows = e.out.map((o, i) => `<div class="bar-row"><span>${o}</span><div style="position:relative;height:20px"><i style="width:${fr[i] / mx * 100}%"></i><i class="th" style="position:absolute;top:0;left:0;width:${th[i] / mx * 100}%;height:20px"></i></div><b>${counts[i] || 0}</b></div>`).join('');
        const lastHtml = last.map((i) => `<span class="die" style="width:auto;padding:0 8px;min-width:44px">${e.out[i]}</span>`).join('');
        sim.innerHTML = `<p style="margin:0 0 8px">تعداد پرتاب‌ها: <b class="m">${total}</b> ${total ? '' : '— دکمه‌ها را بزنید.'}</p>${lastHtml ? `<div style="margin-bottom:8px">آخرین نتیجه‌ها: ${lastHtml}</div>` : ''}<div class="bars">${rows}</div>
          <p class="muted" style="font-size:.88rem;margin:6px 0">ستون پر = بسامد آزمایشی · خط‌چین نارنجی = احتمال نظری</p>
          ${table(e.out.map((o, i) => [o, counts[i] || 0, total ? nf(fr[i], 3) : '—', MK.fr(e.w[i], W).html(), nf(th[i], 3)]), ['پیشامد', 'تعداد', 'بسامد نسبی', 'احتمال نظری', 'به اعشار'])}
          ${total >= 100 ? note('با افزایش تعداد پرتاب‌ها، بسامد نسبی به احتمال نظری نزدیک‌تر می‌شود (قانون اعداد بزرگ).') : ''}`;
      };
      const paintCalc = () => {
        try {
          const fav = MK.parseInt(ctx.form.elements.fav.value, 'حالت‌های مطلوب', { min: 0, max: 1e9 }), tot = MK.parseInt(ctx.form.elements.tot.value, 'همهٔ حالت‌ها', { min: 1, max: 1e9 });
          if (fav > tot) throw new Err('تعداد حالت‌های مطلوب نمی‌تواند از همهٔ حالت‌ها بیشتر باشد.');
          const f = new Fr(fav, tot);
          calc.innerHTML = sec('احتمال نظری', `${big(`P = ${frac(fav, tot)} = ${f.html()} = ${nf(f.num() * 100, 2)}٪`)}${note(`احتمال هر پیشامد بین ۰ و ۱ است؛ احتمال پیشامد مکمل: ${m(new Fr(1).sub(f).html())}`)}`);
        } catch (e) { calc.innerHTML = e instanceof Err ? `<div class="out-err">${MK.esc(e.message)}</div>` : ''; }
      };
      ctx.form.addEventListener('click', (ev) => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-reset')) { counts = {}; total = 0; last = []; } else {
          const n = +b.dataset.n, e = cur(); last = [];
          for (let i = 0; i < n; i++) { const o = e.draw(); counts[o] = (counts[o] || 0) + 1; total++; if (n <= 10) last.push(o); }
        }
        paint();
      });
      ctx.form.elements.exp.addEventListener('change', () => { counts = {}; total = 0; last = []; paint(); });
      ctx.form.addEventListener('input', (ev) => { if (ev.target.name === 'fav' || ev.target.name === 'tot') paintCalc(); });
      ctx.run = () => { paint(); paintCalc(); };
      ctx.run();
    },
  });
})();
