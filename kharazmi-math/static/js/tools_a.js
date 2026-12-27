/* ابزارهای رایگان — بستهٔ A (۱۵ ابزار: حساب پایه، عوامل، ب.م.م، ک.م.م، غربال) */
(function () {
  'use strict';
  const { Fr, Err, esc, m, sup, ol, sec, big, note, warn, good, table, svg, line, txt, poly, frac, words } = MK;
  const R = MK.res, nf = MK.n;
  const F = (n, d) => frac(MK.minus(String(n)), String(d));
  const PN = ['یکان', 'دهگان', 'صدگان', 'یکان هزار', 'دهگان هزار', 'صدگان هزار', 'یکان میلیون', 'دهگان میلیون', 'صدگان میلیون', 'یکان میلیارد', 'دهگان میلیارد', 'صدگان میلیارد'];
  const grid = (items, min = 150) => `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(${min}px,1fr));gap:6px">${items.join('')}</div>`;
  const chips = (arr) => `<div style="display:flex;flex-wrap:wrap;gap:6px">${arr.map((x) => `<span class="m" style="background:var(--surface-2);border-radius:8px;padding:1px 10px">${x}</span>`).join('')}</div>`;

  /* ---------- ۱. ارزش مکانی ---------- */
  MK.add('place', {
    inputs: [{ k: 'n', label: 'عدد (تا ۱۲ رقم)', type: 'int', def: '4082' }],
    examples: [{ label: '۴۰۸۲', v: { n: '4082' } }, { label: '۹۰۵۳۰۷', v: { n: '905307' } }, { label: '۲۰۰۰۳۴۵', v: { n: '2000345' } }],
    run(v) {
      const n = v.int('n', { min: 0, max: 999999999999 }), s = String(n), L = s.length;
      const heads = [''], digs = ['رقم'], vals = ['ارزش'], parts = [];
      for (let i = 0; i < L; i++) {
        const p = L - 1 - i, d = s[i];
        heads.push(PN[p]); digs.push(`<b>${d}</b>`); vals.push(d === '0' ? '0' : d + '0'.repeat(p));
        if (d !== '0') parts.push(d + '0'.repeat(p));
      }
      return R(big(words(n)),
        sec('جدول ارزش مکانی', table([digs, vals], heads)),
        sec('شکل گسترده', `<div class="m wrapok" style="font-size:1.2rem">${n} = ${parts.join(' + ') || '0'}</div>`),
        L > 3 ? note('عدد را از راست سه‌رقم‌سه‌رقم جدا کنید: ' + m(s.replace(/\B(?=(\d{3})+(?!\d))/g, '٬'))) : '');
    },
  });

  /* ---------- ۲. جمع و تفریق ستونی ---------- */
  function colArith(a, b, op) {
    const sa = String(a), sb = String(b), W = Math.max(sa.length, sb.length) + (op === '+' ? 1 : 0);
    const A = sa.padStart(W, ' '), B = sb.padStart(W, ' ');
    const carry = Array(W).fill(''), out = Array(W).fill(''), steps = [];
    let c = 0;
    for (let i = W - 1; i >= 0; i--) {
      const da = A[i] === ' ' ? 0 : +A[i], db = B[i] === ' ' ? 0 : +B[i], pos = W - 1 - i, pn = PN[pos] || `ستون ${pos + 1}`;
      if (op === '+') {
        const t = da + db + c; out[i] = String(t % 10);
        if (A[i] !== ' ' || B[i] !== ' ' || c) steps.push(`${pn}: ${m(`${da} + ${db}${c ? ' + 1' : ''} = ${t}`)}${t >= 10 ? ` ← ${t % 10} را می‌نویسیم و ۱ نقلی به ستون بعد می‌دهیم.` : ''}`);
        c = t >= 10 ? 1 : 0; if (c && i > 0) carry[i - 1] = '1';
      } else {
        const cur = da - c; let t, nc = 0;
        if (cur >= db) t = cur - db; else { t = cur + 10 - db; nc = 1; }
        out[i] = String(t);
        steps.push(`${pn}: ${c ? '(۱ قرض داده‌ایم) ' : ''}${nc ? `${m(cur)} از ${m(db)} کمتر است؛ ۱ از ستون بعد قرض می‌گیریم: ${m(`${cur + 10} − ${db} = ${t}`)}` : m(`${cur} − ${db} = ${t}`)}`);
        c = nc; if (nc && i > 0) carry[i - 1] = '−1';
      }
    }
    for (let i = 0; i < W - 1 && out[i] === '0'; i++) out[i] = '';
    const row = (arr, first = '', cls = '') => `<tr class="${cls}"><td>${first}</td>${arr.map((x) => `<td>${x === ' ' ? '' : x}</td>`).join('')}</tr>`;
    const html = `<div class="tbl-scroll"><table class="col-arith">${row(carry, '', 'carry')}${row([...A], '')}${row([...B], op === '+' ? '+' : '−')}${row(out, '', 'line')}</table></div>`;
    return { html, steps, result: out.join('') || '0' };
  }
  MK.add('addsub', {
    inputs: [
      { k: 'a', label: 'عدد اول', type: 'int', def: '4768' },
      { k: 'op', label: 'عمل', type: 'select', def: '+', options: [['+', 'جمع (+)'], ['-', 'تفریق (−)']] },
      { k: 'b', label: 'عدد دوم', type: 'int', def: '1597' },
    ],
    examples: [{ label: 'جمع با نقلی', v: { a: '4768', b: '1597', op: '+' } }, { label: 'تفریق با قرض', v: { a: '5002', b: '1478', op: '-' } }],
    run(v) {
      const a = v.int('a', { min: 0, max: 999999999999 }), b = v.int('b', { min: 0, max: 999999999999 }), op = v.str('op');
      if (op === '+') {
        const r = colArith(a, b, '+');
        return R(big(`${a} + ${b} = ${a + b}`), sec('حل ستونی', r.html), sec('مرحله‌ها (از راست)', ol(r.steps)));
      }
      const neg = a < b, x = neg ? b : a, y = neg ? a : b, r = colArith(x, y, '-');
      return R(big(`${a} − ${b} = ${MK.minus(a - b)}`), neg ? note(`چون ${m(a)} از ${m(b)} کوچک‌تر است، ${m(`${b} − ${a}`)} را حساب می‌کنیم و جواب را منفی می‌نویسیم.`) : '',
        sec('حل ستونی', r.html), sec('مرحله‌ها (از راست)', ol(r.steps)),
        note(`راستی‌آزمایی: ${m(`${x - y} + ${y} = ${x}`)} ✓`));
    },
  });

  /* ---------- ۳. جدول ضرب ---------- */
  MK.add('multtable', {
    inputs: [{ k: 'n', label: 'جدول ضرب چه عددی؟', type: 'int', def: '7' }],
    examples: [3, 6, 7, 9, 12].map((n) => ({ label: String(n), v: { n: String(n) } })),
    run(v) {
      const n = v.int('n', { min: 1, max: 30 });
      const lines = []; for (let i = 1; i <= 12; i++) lines.push(`<div class="m">${n} × ${i} = <b>${n * i}</b></div>`);
      let t = '<div class="tbl-scroll"><table class="tbl-math"><tr><th>×</th>' + Array.from({ length: 12 }, (_, i) => `<th>${i + 1}</th>`).join('') + '</tr>';
      for (let r = 1; r <= 12; r++) {
        t += `<tr><th>${r}</th>`;
        for (let c = 1; c <= 12; c++) t += `<td style="${(r === n || c === n) ? 'background:var(--accent-soft);' : ''}${(r === n && c === n) ? 'font-weight:700;color:var(--accent)' : ''}">${r * c}</td>`;
        t += '</tr>';
      }
      t += '</table></div>';
      return R(sec(`جدول ضرب ${n}`, grid(lines)), sec('جدول ۱۲×۱۲', t), sec('آزمون سریع', '<div class="quiz"><button class="btn" type="button" data-start>شروع</button></div>'));
    },
    after(out, v) {
      const n = v.int('n'), box = out.querySelector('.quiz');
      const ask = () => {
        const k = 1 + Math.floor(Math.random() * 12);
        box.innerHTML = `<div class="quiz-q">${n} × ${k} = ؟</div><form class="row"><input inputmode="numeric" dir="ltr" aria-label="پاسخ" autocomplete="off"><button class="btn">بررسی</button></form><p class="feedback" role="status"></p>`;
        const form = box.querySelector('form'), fb = box.querySelector('.feedback'), inp = form.querySelector('input');
        inp.focus();
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          if (+MK.norm(inp.value) === n * k) { fb.className = 'feedback ok'; fb.textContent = 'آفرین! ✓'; setTimeout(ask, 700); }
          else { fb.className = 'feedback bad'; fb.textContent = 'دوباره امتحان کنید.'; }
        });
      };
      box.querySelector('[data-start]').addEventListener('click', ask);
    },
  });

  /* ---------- ۴. ساعت‌خوان ---------- */
  const hand = (cx, cy, len, deg, cls, w) => {
    const a = deg * Math.PI / 180;
    return `<line class="${cls}" style="stroke-width:${w}" x1="${cx}" y1="${cy}" x2="${(cx + len * Math.sin(a)).toFixed(2)}" y2="${(cy - len * Math.cos(a)).toFixed(2)}"/>`;
  };
  MK.add('clock', {
    inputs: [
      { k: 'h', label: 'ساعت (۰ تا ۲۳)', type: 'range', min: 0, max: 23, def: 3 },
      { k: 'mi', label: 'دقیقه', type: 'range', min: 0, max: 59, def: 20 },
    ],
    examples: [{ label: '۳:۱۵', v: { h: 3, mi: 15 } }, { label: '۷:۳۰', v: { h: 7, mi: 30 } }, { label: '۱۰:۴۵', v: { h: 10, mi: 45 } }, { label: '۱۵:۰۵', v: { h: 15, mi: 5 } }],
    run(v) {
      const h = v.int('h', { min: 0, max: 23 }), mi = v.int('mi', { min: 0, max: 59 });
      const h12 = h % 12 || 12, nx = (h12 % 12) + 1, W = (n) => words(n);
      let say;
      if (mi === 0) say = `ساعت ${W(h12)} دقیقاً`;
      else if (mi === 15) say = `ساعت ${W(h12)} و ربع`;
      else if (mi === 30) say = `ساعت ${W(h12)} و نیم`;
      else if (mi === 45) say = `ربع به ${W(nx)}`;
      else if (mi < 30) say = `ساعت ${W(h12)} و ${W(mi)} دقیقه`;
      else say = `${W(60 - mi)} دقیقه به ${W(nx)}`;
      const part = h < 5 ? 'بامداد' : h < 12 ? 'صبح' : h < 17 ? 'بعدازظهر' : h < 20 ? 'عصر' : 'شب';
      let f = '<circle cx="110" cy="110" r="102" class="g-fa"/>';
      for (let i = 0; i < 60; i++) {
        const a = i * Math.PI / 30, big5 = i % 5 === 0, r1 = big5 ? 88 : 94;
        f += `<line class="g-axis" style="stroke-width:${big5 ? 2 : 1}" x1="${(110 + 100 * Math.sin(a)).toFixed(1)}" y1="${(110 - 100 * Math.cos(a)).toFixed(1)}" x2="${(110 + r1 * Math.sin(a)).toFixed(1)}" y2="${(110 - r1 * Math.cos(a)).toFixed(1)}"/>`;
      }
      for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; f += txt(110 + 72 * Math.sin(a), 110 - 72 * Math.cos(a) + 5, i, 'a'); }
      f += hand(110, 110, 52, ((h % 12) + mi / 60) * 30, 'g-a', 6) + hand(110, 110, 80, mi * 6, 'g-b', 4) + `<circle cx="110" cy="110" r="5" class="g-dot-a"/>`;
      const hh = String(h).padStart(2, '0'), mm = String(mi).padStart(2, '0');
      return R(big(`<span class="m">${hh}:${mm}</span>`), svg(220, 220, f, 'ساعت عقربه‌ای'),
        sec('خواندن ساعت', `<p style="font-size:1.15rem;margin:0">${say} (${part})</p>`),
        note('عقربهٔ کوتاه‌تر و ضخیم‌تر (آبی) ساعت و عقربهٔ بلندتر (نارنجی) دقیقه را نشان می‌دهد. هر خانهٔ کوچک ۱ دقیقه است.'));
    },
  });

  /* ---------- ۵. ضرب و تقسیم ستونی ---------- */
  MK.add('muldiv', {
    inputs: [
      { k: 'a', label: 'عدد اول', type: 'int', def: '348' },
      { k: 'op', label: 'عمل', type: 'select', def: '*', options: [['*', 'ضرب (×)'], ['/', 'تقسیم (÷)']] },
      { k: 'b', label: 'عدد دوم', type: 'int', def: '27' },
    ],
    examples: [{ label: 'ضرب', v: { a: '348', b: '27', op: '*' } }, { label: 'تقسیم', v: { a: '1234', b: '7', op: '/' } }],
    run(v) {
      const a = v.int('a', { min: 0, max: 999999999 }), b = v.int('b', { min: 0, max: 999999999 });
      if (v.str('op') === '*') {
        const sb = String(b), rows = [`<tr><td style="text-align:right">${a}</td></tr>`, `<tr><td style="text-align:right">× ${b}</td></tr>`];
        const steps = []; let sum = 0;
        for (let i = sb.length - 1; i >= 0; i--) {
          const d = +sb[i], pos = sb.length - 1 - i, p = a * d;
          sum += p * 10 ** pos;
          steps.push(`${PN[pos]} (${d}): ${m(`${a} × ${d} = ${p}`)}${pos ? ` ← ${pos} صفر در سمت راست می‌گذاریم: ${m(p * 10 ** pos)}` : ''}`);
          rows.push(`<tr><td style="text-align:right;${i === sb.length - 1 ? 'border-top:2px solid var(--ink)' : ''}">${p}${'<span style="opacity:.35">0</span>'.repeat(pos)}</td></tr>`);
        }
        rows.push(`<tr><td style="text-align:right;border-top:2px solid var(--ink);font-weight:700;color:var(--accent)">${sum}</td></tr>`);
        return R(big(`${a} × ${b} = ${a * b}`), sec('ضرب ستونی', `<table class="tbl-math" style="direction:ltr">${rows.join('')}</table>`),
          sec('مرحله‌ها', ol(steps.concat(['همهٔ حاصل‌ضرب‌های جزئی را با هم جمع می‌کنیم.']))));
      }
      if (b === 0) throw new Err('تقسیم بر صفر ممکن نیست.');
      const digits = String(a), steps = []; let rem = 0, q = '';
      for (const ch of digits) {
        const cur = rem * 10 + +ch, d = Math.floor(cur / b);
        q += d; rem = cur - d * b;
        steps.push(`${m(cur)} ÷ ${m(b)}: ${d ? `${m(d)} بار (${m(d * b)})، باقی‌مانده ${m(rem)}` : 'جا نمی‌شود؛ رقم ۰ در خارج‌قسمت و رقم بعدی را پایین می‌آوریم'}`);
      }
      const Q = Math.floor(a / b), r = a % b;
      return R(big(`${a} ÷ ${b} = ${Q}${r ? ` ، باقی‌مانده ${r}` : ''}`),
        sec('مرحله‌های تقسیم', ol(steps)),
        good(`راستی‌آزمایی: ${m(`${b} × ${Q} + ${r} = ${b * Q + r}`)} ✓`),
        r ? note(`اگر ادامه دهیم: ${m(MK.decStr(new Fr(a, b), 12))}`) : '');
    },
  });

  /* ---------- ۶. تبدیل واحدها ---------- */
  const U = {
    len: ['طول', [['mm', 'میلی‌متر', '1/1000'], ['cm', 'سانتی‌متر', '1/100'], ['dm', 'دسی‌متر', '1/10'], ['m', 'متر', '1'], ['km', 'کیلومتر', '1000']], [3, 1]],
    mass: ['وزن', [['mg', 'میلی‌گرم', '1/1000'], ['g', 'گرم', '1'], ['kg', 'کیلوگرم', '1000'], ['t', 'تن', '1000000']], [2, 1]],
    vol: ['حجم', [['ml', 'میلی‌لیتر', '1'], ['cl', 'سانتی‌لیتر', '10'], ['dl', 'دسی‌لیتر', '100'], ['l', 'لیتر', '1000'], ['m3', 'متر مکعب', '1000000']], [3, 0]],
    time: ['زمان', [['s', 'ثانیه', '1'], ['min', 'دقیقه', '60'], ['h', 'ساعت', '3600'], ['d', 'شبانه‌روز', '86400'], ['w', 'هفته', '604800']], [2, 1]],
    area: ['مساحت', [['mm2', 'میلی‌متر مربع', '1/1000000'], ['cm2', 'سانتی‌متر مربع', '1/10000'], ['dm2', 'دسی‌متر مربع', '1/100'], ['m2', 'متر مربع', '1'], ['a', 'آر', '100'], ['ha', 'هکتار', '10000'], ['km2', 'کیلومتر مربع', '1000000']], [3, 1]],
  };
  const unitOpts = (cat) => U[cat][1].map((u) => [u[0], u[1]]);
  MK.add('units', {
    inputs: [
      { k: 'cat', label: 'کمیت', type: 'select', def: 'len', options: Object.keys(U).map((k) => [k, U[k][0]]) },
      { k: 'val', label: 'مقدار', type: 'num', def: '3.5' },
      { k: 'from', label: 'از واحد', type: 'select', def: 'm', options: unitOpts('len') },
      { k: 'to', label: 'به واحد', type: 'select', def: 'cm', options: unitOpts('len') },
    ],
    setup(ctx) {
      const f = ctx.form;
      const fill = () => {
        const cat = f.elements.cat.value, opts = unitOpts(cat).map((u) => `<option value="${u[0]}">${u[1]}</option>`).join('');
        f.elements.from.innerHTML = opts; f.elements.to.innerHTML = opts;
        f.elements.from.selectedIndex = U[cat][2][0]; f.elements.to.selectedIndex = U[cat][2][1];
      };
      f.elements.cat.addEventListener('change', fill);
    },
    run(v) {
      const cat = v.str('cat'), list = U[cat][1], x = v.fr('val');
      const fu = list.find((u) => u[0] === v.str('from')), tu = list.find((u) => u[0] === v.str('to'));
      if (!fu || !tu) return '<p class="out-msg">واحدها را انتخاب کنید.</p>';
      const ff = MK.parseFr(fu[2]), tf = MK.parseFr(tu[2]), ratio = ff.div(tf), val = x.mul(ratio);
      const rows = list.map((u) => [u[1], m(MK.decStr(x.mul(ff).div(MK.parseFr(u[2])), 12))]);
      return R(big(`${m(MK.decStr(x, 12))} ${fu[1]} = ${m(MK.decStr(val, 12))} ${tu[1]}`),
        sec('چرا؟', note(`۱ ${fu[1]} = ${m(MK.decStr(ratio, 12))} ${tu[1]}؛ پس مقدار را در ${m(MK.decStr(ratio, 12))} ضرب می‌کنیم.`)),
        sec(`همین مقدار در همهٔ واحدهای ${U[cat][0]}`, table(rows)));
    },
  });

  /* ---------- ۷. کسر تصویری ---------- */
  function pie(cx, cy, r, d, filled) {
    if (d === 1) return `<circle cx="${cx}" cy="${cy}" r="${r}" class="${filled ? 'g-fa' : 'g-slice'}"/>`;
    let s = '';
    for (let j = 0; j < d; j++) {
      const a0 = -Math.PI / 2 + j * 2 * Math.PI / d, a1 = -Math.PI / 2 + (j + 1) * 2 * Math.PI / d;
      s += `<path class="${j < filled ? 'g-fa' : 'g-slice'}" d="M${cx} ${cy}L${(cx + r * Math.cos(a0)).toFixed(2)} ${(cy + r * Math.sin(a0)).toFixed(2)}A${r} ${r} 0 0 1 ${(cx + r * Math.cos(a1)).toFixed(2)} ${(cy + r * Math.sin(a1)).toFixed(2)}Z"/>`;
    }
    return s;
  }
  MK.add('fracviz', {
    inputs: [
      { k: 'n', label: 'صورت', type: 'int', def: '7' },
      { k: 'd', label: 'مخرج (۱ تا ۲۴)', type: 'int', def: '4' },
      { k: 'sh', label: 'شکل', type: 'select', def: 'pie', options: [['pie', 'دایره'], ['bar', 'نوار']] },
    ],
    examples: [{ label: '۳/۴', v: { n: '3', d: '4' } }, { label: '۷/۴', v: { n: '7', d: '4' } }, { label: '۵/۸', v: { n: '5', d: '8' } }],
    run(v) {
      const n = v.int('n', { min: 0, max: 144 }), d = v.int('d', { min: 1, max: 24 }), sh = v.str('sh');
      const wholes = Math.max(1, Math.ceil(n / d));
      if (wholes > 6) throw new Err('برای نمایش، کسر باید حداکثر ۶ واحد باشد (صورت ≤ ۶ × مخرج).');
      let f = '';
      if (sh === 'pie') {
        for (let k = 0; k < wholes; k++) f += pie(60 + (k % 3) * 120, 60 + Math.floor(k / 3) * 120, 50, d, Math.max(0, Math.min(d, n - k * d)));
        f = svg(360, wholes > 3 ? 240 : 120, f, 'کسر با دایره');
      } else {
        for (let k = 0; k < wholes; k++) {
          const filled = Math.max(0, Math.min(d, n - k * d)), w = 320 / d;
          for (let j = 0; j < d; j++) f += `<rect class="${j < filled ? 'g-fa' : 'g-slice'}" x="${20 + j * w}" y="${14 + k * 44}" width="${w}" height="32"/>`;
        }
        f = svg(360, 20 + wholes * 44, f, 'کسر با نوار');
      }
      const fr = new Fr(n, d), mixed = MK.mixed(fr), simp = fr.d !== BigInt(d) ? `ساده‌شده: ${fr.html()}` : '';
      return R(big(`${F(n, d)}${mixed ? ` = ${mixed}` : ''}`), f,
        sec('معادل‌ها', `<p style="margin:0">اعشار: ${m(MK.decStr(fr, 8))} · درصد: ${m(nf(fr.num() * 100, 2))}٪ ${simp ? '· ' + simp : ''}</p>`),
        note(n === 0 ? 'هیچ قسمتی رنگ نشده است.' : `واحد را به ${m(d)} قسمت مساوی تقسیم کرده‌ایم و ${m(n)} قسمت را رنگ زده‌ایم.`));
    },
  });

  /* ---------- ۸. گرد کردن ---------- */
  const p10 = (e) => (e >= 0 ? new Fr(10n ** BigInt(e)) : new Fr(1n, 10n ** BigInt(-e)));
  const PLACE = { 3: 'هزارگان', 2: 'صدگان', 1: 'دهگان', 0: 'یکان', '-1': 'دهم', '-2': 'صدم', '-3': 'هزارم' };
  MK.add('rounding', {
    inputs: [
      { k: 'x', label: 'عدد', type: 'num', def: '6.2748' },
      { k: 'k', label: 'گرد کردن تا', type: 'select', def: '-2', options: Object.keys(PLACE).map((k) => [k, PLACE[k]]) },
    ],
    examples: [{ label: '۴۷۸۳ تا صدگان', v: { x: '4783', k: '2' } }, { label: '۶٫۲۷۴۸ تا صدم', v: { x: '6.2748', k: '-2' } }, { label: '۲٫۵ تا یکان', v: { x: '2.5', k: '0' } }],
    run(v) {
      const x = v.fr('x'), k = +v.str('k'), ax = x.abs(), unit = p10(k);
      const lowerN = ax.div(unit); const fl = lowerN.n / lowerN.d;
      const lower = new Fr(fl).mul(unit), upper = new Fr(fl + 1n).mul(unit);
      const nd = ax.div(p10(k - 1)), digit = Number((nd.n / nd.d) % 10n);
      const result = MK.roundFr(x, Math.max(0, -k)), exactRes = k > 0 ? new Fr(((2n * babsB(lowerN.n) + lowerN.d) / (2n * lowerN.d)) * (x.n < 0n ? -1n : 1n)).mul(unit) : result;
      const rr = k > 0 ? exactRes : result, up = digit >= 5;
      const dec = (fr) => m(MK.decStr(fr, 10));
      return R(big(`${dec(x)} ≈ ${dec(rr)}`),
        sec('قاعدهٔ گرد کردن', ol([
          `رقم ${PLACE[k]} را پیدا می‌کنیم.`,
          `رقم بعد از آن (سمت راست) برابر ${m(digit)} است.`,
          up ? `چون ${m(digit)} ≥ ۵ است، رقم ${PLACE[k]} را یکی زیاد می‌کنیم و رقم‌های بعدی را حذف (یا صفر) می‌کنیم.` : `چون ${m(digit)} < ۵ است، رقم ${PLACE[k]} را نگه می‌داریم و رقم‌های بعدی را حذف (یا صفر) می‌کنیم.`,
        ])),
        sec('روی محور', `<p style="margin:0">${dec(x)} بین ${dec(x.sign() < 0 ? upper.neg() : lower)} و ${dec(x.sign() < 0 ? lower.neg() : upper)} قرار دارد و به ${dec(rr)} نزدیک‌تر است (وسط‌ها به سمت بزرگ‌تر گرد می‌شوند).</p>`));
    },
  });
  function babsB(a) { return a < 0n ? -a : a; }

  /* ---------- ۹. مقسوم‌علیه‌ها و مضرب‌ها ---------- */
  MK.add('factors', {
    inputs: [
      { k: 'n', label: 'عدد طبیعی', type: 'int', def: '36' },
      { k: 'k', label: 'تعداد مضرب‌ها', type: 'int', def: '8' },
    ],
    examples: [{ label: '۳۶', v: { n: '36' } }, { label: '۲۸ (کامل)', v: { n: '28' } }, { label: '۹۷ (اول)', v: { n: '97' } }],
    run(v) {
      const n = v.int('n', { min: 1, max: 1e9 }), k = v.int('k', { min: 1, max: 30 });
      const dv = MK.divisors(n), prime = MK.isPrime(n), sq = Number.isInteger(Math.sqrt(n));
      const proper = dv.slice(0, -1).reduce((a, b) => a + b, 0);
      const tags = [prime ? 'اول' : n === 1 ? 'نه اول نه مرکب' : 'مرکب', sq ? 'مربع کامل' : '', n > 1 && proper === n ? 'عدد کامل' : '', n % 2 ? 'فرد' : 'زوج'].filter(Boolean);
      const pairs = []; for (let i = 0; i < dv.length / 2; i++) pairs.push(m(`${dv[i]} × ${dv[dv.length - 1 - i]} = ${n}`));
      const ds = String(n).split('').map(Number), s3 = ds.reduce((a, b) => a + b, 0);
      const alt = ds.reverse().reduce((a, b, i) => a + (i % 2 ? -b : b), 0);
      const rule = [[2, n % 2 === 0, 'رقم یکان زوج است'], [3, n % 3 === 0, `مجموع رقم‌ها ${s3} است`], [4, n % 4 === 0, 'دو رقم آخر بر ۴ بخش‌پذیر است'], [5, n % 5 === 0, 'یکان ۰ یا ۵ است'],
        [6, n % 6 === 0, 'بر ۲ و ۳ هر دو بخش‌پذیر است'], [9, n % 9 === 0, `مجموع رقم‌ها ${s3} است`], [10, n % 10 === 0, 'یکان ۰ است'], [11, n % 11 === 0, `اختلاف مجموع رقم‌های جایگاه فرد و زوج ${Math.abs(alt)} است`]];
      return R(big(`${n}: ${dv.length} مقسوم‌علیه`), `<p style="margin:0">${tags.map((t) => `<span class="badge">${t}</span>`).join(' ')}</p>`,
        sec('مقسوم‌علیه‌ها', chips(dv)), sec('جفت‌ها', grid(pairs, 170)),
        sec(`${k} مضرب اول`, chips(Array.from({ length: k }, (_, i) => n * (i + 1)))),
        sec('بخش‌پذیری', table(rule.map(([d, ok, why]) => [`بر ${d}`, ok ? '✓' : '✗', `<span style="font-size:.85rem">${why}</span>`]), ['عدد', 'نتیجه', 'دلیل'])));
    },
  });

  /* ---------- ۱۰. عملیات روی کسرها ---------- */
  function rawFr(s, label) {
    const t = MK.norm(s);
    let mm = t.match(/^([+-]?)(\d+)\s+(\d+)\/(\d+)$/);
    if (mm) { if (BigInt(mm[4]) === 0n) throw new Err('مخرج نمی‌تواند صفر باشد.'); const sgn = mm[1] === '-' ? -1n : 1n; return { n: sgn * (BigInt(mm[2]) * BigInt(mm[4]) + BigInt(mm[3])), d: BigInt(mm[4]) }; }
    mm = t.replace(/\s+/g, '').match(/^([+-]?\d+)\/(\d+)$/);
    if (mm) { if (BigInt(mm[2]) === 0n) throw new Err('مخرج نمی‌تواند صفر باشد.'); return { n: BigInt(mm[1]), d: BigInt(mm[2]) }; }
    const f = MK.parseFr(t, label); return { n: f.n, d: f.d };
  }
  MK.add('fracops', {
    inputs: [
      { k: 'a', label: 'کسر اول', type: 'text', def: '3/4', hint: 'مثال: 3/4 یا 2 1/3 یا 0.5' },
      { k: 'op', label: 'عمل', type: 'select', def: '+', options: [['+', 'جمع (+)'], ['-', 'تفریق (−)'], ['*', 'ضرب (×)'], ['/', 'تقسیم (÷)']] },
      { k: 'b', label: 'کسر دوم', type: 'text', def: '5/6' },
    ],
    examples: [{ label: '۳/۴ + ۵/۶', v: { a: '3/4', b: '5/6', op: '+' } }, { label: '۷/۸ − ۱/۲', v: { a: '7/8', b: '1/2', op: '-' } }, { label: '۲/۳ × ۹/۱۰', v: { a: '2/3', b: '9/10', op: '*' } }, { label: '۳/۵ ÷ ۶/۷', v: { a: '3/5', b: '6/7', op: '/' } }],
    run(v) {
      const A = rawFr(v.str('a'), 'کسر اول'), B = rawFr(v.str('b'), 'کسر دوم'), op = v.str('op');
      const a = new Fr(A.n, A.d), b = new Fr(B.n, B.d), steps = [];
      const red = (X, x) => { if (x.d !== X.d || x.n !== X.n) steps.push(`ساده‌کردن: ${F(X.n, X.d)} = ${x.html()}`); };
      red(A, a); red(B, b);
      let r;
      if (op === '+' || op === '-') {
        const L = MK.blcm(a.d, b.d), n1 = a.n * (L / a.d), n2 = b.n * (L / b.d), N = op === '+' ? n1 + n2 : n1 - n2;
        steps.push(`مخرج مشترک = ک.م.م(${m(a.d)}، ${m(b.d)}) = ${m(L)}`);
        steps.push(`هم‌مخرج می‌کنیم: ${F(n1, L)} ${op === '+' ? '+' : '−'} ${F(n2, L)}`);
        steps.push(`صورت‌ها را ${op === '+' ? 'جمع' : 'تفریق'} می‌کنیم و مخرج را نگه می‌داریم: ${F(N, L)}`);
        r = new Fr(N, L);
      } else if (op === '*') {
        steps.push(`صورت × صورت و مخرج × مخرج: ${F(a.n * b.n, a.d * b.d)}`);
        r = a.mul(b);
      } else {
        if (b.isZero()) throw new Err('بر صفر نمی‌شود تقسیم کرد.');
        const inv = new Fr(b.d, b.n);
        steps.push(`تقسیم یعنی ضرب در وارونهٔ کسر دوم: ${a.html()} × ${inv.html()}`);
        steps.push(`ضرب می‌کنیم: ${F(a.n * inv.n, a.d * inv.d)}`);
        r = a.div(b);
      }
      if (r.d !== undefined) steps.push(`ساده می‌کنیم: ${r.html()}`);
      const mixed = MK.mixed(r);
      return R(big(`${a.html()} ${{ '+': '+', '-': '−', '*': '×', '/': '÷' }[op]} ${b.html()} = ${r.html()}`),
        sec('مرحله‌ها', ol(steps.map((s) => `<span>${s}</span>`))),
        sec('معادل‌ها', `<p style="margin:0">${mixed ? `عدد مخلوط: ${mixed} · ` : ''}اعشار: ${m(MK.decStr(r, 10))}</p>`));
    },
  });

  /* ---------- ۱۱. اعداد اعشاری ---------- */
  const dp = (s) => ((MK.norm(s).replace(/^[+-]/, '').split('.')[1]) || '').length;
  const fixed = (fr, pad) => {
    const sc = 10n ** BigInt(pad), x = fr.mul(new Fr(sc)), neg = x.n < 0n, a = neg ? -x.n : x.n;
    const ip = a / sc, fp = String(a % sc).padStart(pad, '0');
    return (neg ? '−' : '') + ip + (pad ? '٫' + fp : '');
  };
  MK.add('decimals', {
    inputs: [
      { k: 'x', label: 'عدد اول', type: 'num', def: '3.5' },
      { k: 'op', label: 'عمل', type: 'select', def: '+', options: [['+', 'جمع (+)'], ['-', 'تفریق (−)'], ['*', 'ضرب (×)'], ['/', 'تقسیم (÷)']] },
      { k: 'y', label: 'عدد دوم', type: 'num', def: '12.07' },
    ],
    examples: [{ label: 'جمع', v: { x: '3.5', y: '12.07', op: '+' } }, { label: 'ضرب', v: { x: '2.4', y: '0.35', op: '*' } }, { label: 'تقسیم مکرر', v: { x: '1', y: '3', op: '/' } }, { label: 'تقسیم', v: { x: '7.5', y: '0.25', op: '/' } }],
    run(v) {
      const x = v.fr('x'), y = v.fr('y'), op = v.str('op'), sx = v.str('x'), sy = v.str('y');
      const px = dp(sx), py = dp(sy), steps = []; let r;
      if (op === '+' || op === '-') {
        const pad = Math.max(px, py);
        steps.push(`رقم‌های اعشار را هم‌تعداد می‌کنیم: ${m(fixed(x, pad))} و ${m(fixed(y, pad))}`);
        steps.push(`ممیزها را زیر هم می‌نویسیم و مثل عدد صحیح ${op === '+' ? 'جمع' : 'تفریق'} می‌کنیم.`);
        r = op === '+' ? x.add(y) : x.sub(y);
      } else if (op === '*') {
        const X = x.mul(new Fr(10n ** BigInt(px))), Y = y.mul(new Fr(10n ** BigInt(py)));
        steps.push(`ممیزها را نادیده می‌گیریم: ${m(`${X.n} × ${Y.n} = ${X.n * Y.n}`)}`);
        steps.push(`تعداد رقم‌های اعشار: ${m(`${px} + ${py} = ${px + py}`)}؛ پس ممیز را ${px + py} رقم از راست جدا می‌کنیم.`);
        r = x.mul(y);
      } else {
        if (y.isZero()) throw new Err('تقسیم بر صفر ممکن نیست.');
        steps.push(`ممیز مقسوم‌علیه را با ضرب در ${m(10 ** py)} حذف می‌کنیم؛ مقسوم را هم در همان عدد ضرب می‌کنیم: ${m(`${fixed(x.mul(new Fr(10n ** BigInt(py))), 0)} ÷ ${fixed(y.mul(new Fr(10n ** BigInt(py))), 0)}`)}`);
        steps.push('تقسیم را ادامه می‌دهیم و پس از ممیز، صفر می‌آوریم تا باقی‌مانده صفر شود.');
        r = x.div(y);
      }
      const dd = MK.decimal(r, 24);
      return R(big(`${m(MK.decStr(x))} ${{ '+': '+', '-': '−', '*': '×', '/': '÷' }[op]} ${m(MK.decStr(y))} = ${m(MK.decStr(r))}`),
        sec('روش', ol(steps)),
        dd.rep ? warn(`این اعشار مکرر است؛ رقم‌های داخل پرانتز بی‌نهایت بار تکرار می‌شوند: ${m(MK.decStr(r))}`) : '',
        sec('به‌صورت کسر', `<p style="margin:0">${r.html()}${MK.mixed(r) ? ' = ' + MK.mixed(r) : ''} · درصد: ${m(nf(r.num() * 100, 4))}٪</p>`));
    },
  });

  /* ---------- ۱۲/۱۳. ب.م.م و ک.م.م ---------- */
  const NUMS = { k: 'nums', label: 'عددها (با کاما یا فاصله جدا کنید)', type: 'text', def: '48, 36, 60', hint: 'از ۲ تا ۴ عدد طبیعی' };
  function ints(v) {
    return v.list('nums', { min: 2, max: 4 }).map((f) => {
      if (!f.isInt() || f.n < 1n || f.n > 10n ** 12n) throw new Err('همهٔ مقدارها باید عدد طبیعی حداکثر ۱۲ رقمی باشند.');
      return Number(f.n);
    });
  }
  const fz = (n) => (n === 1 ? '1' : MK.factorHtml(MK.factor(n)));
  function euclid(a, b) {
    const rows = []; let x = Math.max(a, b), y = Math.min(a, b);
    while (y) { const q = Math.floor(x / y), r = x % y; rows.push(m(`${x} = ${y} × ${q} + ${r}`)); x = y; y = r; }
    return { rows, g: x };
  }
  function ladderTable(rows) {
    return table(rows.map((r) => [r.div === '' ? '' : `<b>${r.div}</b>`, ...r.vals]), ['مقسوم‌علیه', ...rows[0].vals.map((_, i) => `عدد ${i + 1}`)]);
  }
  MK.add('gcd', {
    inputs: [NUMS],
    examples: [{ label: '۴۸، ۳۶، ۶۰', v: { nums: '48, 36, 60' } }, { label: '۸۴ و ۱۲۶', v: { nums: '84, 126' } }, { label: 'اول نسبت به هم', v: { nums: '35, 64' } }],
    run(v) {
      const nums = ints(v), g = Number(MK.gcdN(...nums));
      const fs = nums.map((n) => MK.factor(n)), all = new Map();
      fs[0].forEach(([p]) => { if (fs.every((f) => f.some(([q]) => q === p))) all.set(p, Math.min(...fs.map((f) => f.find(([q]) => q === p)[1]))); });
      const comm = [...all].sort((a, b) => a[0] - b[0]);
      const facLines = nums.map((n) => m(`${n} = ${fz(n)}`));
      let cur = nums.slice(); const rows = [{ div: '', vals: cur.slice() }];
      for (;;) {
        const gg = Number(MK.gcdN(...cur)); if (gg === 1) break;
        const p = MK.factor(gg)[0][0]; cur = cur.map((x) => x / p); rows.push({ div: p, vals: cur.slice() });
      }
      const divs = rows.slice(1).map((r) => r.div);
      let ec = '';
      if (nums.length >= 2) {
        let acc = nums[0]; const parts = [];
        for (let i = 1; i < nums.length; i++) { const e = euclid(acc, nums[i]); parts.push(`<div>${nums.length > 2 ? `ب.م.م(${m(acc)}، ${m(nums[i])}):` : ''}</div>${e.rows.map((r) => `<div>${r}</div>`).join('')}`); acc = e.g; }
        ec = sec('الگوریتم اقلیدس (تقسیم‌های متوالی)', parts.join('') + note('تا وقتی باقی‌مانده صفر شود تقسیم می‌کنیم؛ آخرین مقسوم‌علیه همان ب.م.م است.'));
      }
      return R(big(`ب.م.م(${nums.join('، ')}) = ${g}`),
        sec('روش عوامل اول', `<div style="display:grid;gap:4px">${facLines.join('')}</div>` +
          note(comm.length ? `عامل‌های مشترک با کمترین توان: ${m(comm.map(([p, e]) => (e > 1 ? sup(p, e) : p)).join(' × '))} = ${m(g)}` : 'عامل اول مشترکی وجود ندارد؛ پس ب.م.م = ۱ (عددها نسبت به هم اولند).')),
        sec('روش نردبان (تقسیم بر عامل مشترک)', ladderTable(rows) + note(divs.length ? `ب.م.م = حاصل‌ضرب مقسوم‌علیه‌ها = ${m(divs.join(' × '))} = ${m(g)}` : 'هیچ عدد اولی همهٔ عددها را نمی‌شمارد.')),
        ec,
        g <= 1e7 ? sec('مقسوم‌علیه‌های مشترک', chips(MK.divisors(g))) : '');
    },
  });

  MK.add('lcm', {
    inputs: [{ ...NUMS, def: '12, 18, 30' }],
    examples: [{ label: '۱۲، ۱۸، ۳۰', v: { nums: '12, 18, 30' } }, { label: '۶ و ۸', v: { nums: '6, 8' } }, { label: '۹ و ۱۴', v: { nums: '9, 14' } }],
    run(v) {
      const nums = ints(v), L = MK.lcmN(...nums), g = MK.gcdN(...nums);
      const fs = nums.map((n) => MK.factor(n)), primes = [...new Set(fs.flat().map(([p]) => p))].sort((a, b) => a - b);
      const mx = primes.map((p) => [p, Math.max(...fs.map((f) => (f.find(([q]) => q === p) || [0, 0])[1]))]);
      const facLines = nums.map((n) => m(`${n} = ${fz(n)}`));
      let cur = nums.slice(); const rows = [{ div: '', vals: cur.slice() }], used = [];
      for (;;) {
        const cand = [...new Set(cur.filter((x) => x > 1).flatMap((x) => MK.factor(x).map(([p]) => p)))].sort((a, b) => a - b);
        const p = cand.find((q) => cur.filter((x) => x % q === 0).length >= 2); if (!p) break;
        cur = cur.map((x) => (x % p === 0 ? x / p : x)); used.push(p); rows.push({ div: p, vals: cur.slice() });
      }
      const rest = cur.filter((x) => x > 1);
      let mult = '';
      if (nums.length === 2) {
        const [a, b] = nums;
        if (Number(L) / Math.min(a, b) <= 40) {
          const ma = [], mb = [];
          for (let x = a; x <= Number(L); x += a) ma.push(x === Number(L) ? `<b style="color:var(--accent)">${x}</b>` : x);
          for (let x = b; x <= Number(L); x += b) mb.push(x === Number(L) ? `<b style="color:var(--accent)">${x}</b>` : x);
          mult = sec('فهرست مضرب‌ها تا اولین مضرب مشترک', `<div style="display:grid;gap:6px"><div>مضرب‌های ${m(a)}: ${m(ma.join('، '))}</div><div>مضرب‌های ${m(b)}: ${m(mb.join('، '))}</div></div>`);
        }
        mult += note(`رابطه: ${m(`${a} × ${b} = ب.م.م × ک.م.م = ${g} × ${L} = ${g * L}`)} ✓`);
      }
      return R(big(`ک.م.م(${nums.join('، ')}) = ${L}`),
        sec('روش عوامل اول', `<div style="display:grid;gap:4px">${facLines.join('')}</div>` + note(`همهٔ عامل‌ها با بیشترین توان: ${m(mx.map(([p, e]) => (e > 1 ? sup(p, e) : p)).join(' × '))} = ${m(L)}`)),
        sec('روش نردبان (تقسیم بر عامل مشترکِ دست‌کم دو عدد)', ladderTable(rows) + note(`ک.م.م = ${m([...used, ...rest].join(' × ') || '1')} = ${m(L)} (مقسوم‌علیه‌ها × عددهای باقی‌مانده)`)),
        mult);
    },
  });

  /* ---------- ۱۴. تجزیه و درخت عوامل ---------- */
  MK.add('primefactor', {
    inputs: [{ k: 'n', label: 'عدد طبیعی (۲ تا ۱۰۱۲)', type: 'int', def: '360' }],
    examples: [{ label: '۳۶۰', v: { n: '360' } }, { label: '۸۴', v: { n: '84' } }, { label: '۱۰۲۴', v: { n: '1024' } }, { label: '۹۷', v: { n: '97' } }],
    run(v) {
      const n = v.int('n', { min: 2, max: 1e12 }), f = MK.factor(n);
      const flat = f.flatMap(([p, e]) => Array(e).fill(p)), k = flat.length;
      const nd = f.reduce((a, [, e]) => a * (e + 1), 1), sq = f.every(([, e]) => e % 2 === 0);
      let tree = '';
      if (k === 1) tree = note(`${m(n)} عدد اول است؛ بیش از خودش و ۱ مقسوم‌علیه ندارد.`);
      else if (k <= 12) {
        const H = 50 + 50 * k; let s = '', cur = n;
        for (let i = 0; i < k - 1; i++) {
          const y = 28 + i * 50, p = flat[i], rest = cur / p;
          s += line(150, y + 14, 100, y + 38, 'g-thin') + line(150, y + 14, 150, y + 38, 'g-thin');
          s += `<rect class="g-fa" x="${150 - 36}" y="${y - 14}" width="72" height="28" rx="14"/>` + txt(150, y + 5, cur);
          s += `<circle class="g-fg" cx="100" cy="${y + 52}" r="15"/>` + txt(100, y + 57, p, 'a');
          cur = rest;
          if (i === k - 2) s += `<circle class="g-fg" cx="150" cy="${y + 52}" r="15"/>` + txt(150, y + 57, rest, 'a');
        }
        tree = sec('درخت عوامل', svg(300, H, s, 'درخت عوامل'));
      } else tree = note('درخت فقط برای عددهایی با حداکثر ۱۲ عامل اول رسم می‌شود.');
      return R(big(`${n} = ${MK.factorHtml(f)}`),
        k > 1 ? `<div class="m wrapok" style="font-size:1.1rem">${n} = ${flat.join(' × ')}</div>` : '', tree,
        sec('نکته‌ها', `<p style="margin:0">تعداد مقسوم‌علیه‌ها: ${m(f.map(([, e]) => `(${e}+1)`).join(' × '))} = ${m(nd)}${sq ? ' · مربع کامل است (همهٔ توان‌ها زوج‌اند)' : ''}</p>`));
    },
  });

  /* ---------- ۱۵. غربال اراتستن ---------- */
  MK.add('sieve', {
    inputs: [
      { k: 'n', label: 'تا چه عددی؟', type: 'select', def: '100', options: [['50', '۵۰'], ['100', '۱۰۰'], ['150', '۱۵۰'], ['200', '۲۰۰']] },
      { k: 'st', label: 'گام (مضرب‌های چند عدد اول خط بخورد؟)', type: 'range', min: 0, max: 6, def: 0 },
    ],
    examples: [{ label: 'همهٔ گام‌ها', v: { st: 6 } }],
    run(v) {
      const n = +v.str('n'), st = v.int('st', { min: 0, max: 6 });
      const base = [2, 3, 5, 7, 11, 13].filter((p) => p * p <= n), steps = Math.min(st, base.length), done = st >= base.length;
      const crossed = new Set(), isP = new Set(); let cur = null;
      for (let i = 0; i < steps; i++) { const p = base[i]; isP.add(p); cur = p; for (let x = 2 * p; x <= n; x += p) crossed.add(x); }
      let cells = '';
      for (let x = 1; x <= n; x++) {
        let cls = '';
        if (x === 1) cls = 'x'; else if (crossed.has(x)) cls = 'x'; else if (done && x > 1) cls = 'p'; else if (x === cur) cls = 'cur'; else if (isP.has(x)) cls = 'p';
        cells += `<div class="${cls}">${x}</div>`;
      }
      const primes = []; for (let x = 2; x <= n; x++) if (!crossed.has(x)) primes.push(x);
      const msg = st === 0 ? 'گام ۰: عددهای ۱ تا ' + n + ' را می‌نویسیم. ۱ اول نیست و خط می‌خورد. اسلایدر را حرکت دهید.'
        : done ? `تمام شد! عددهایی که خط نخوردند اول‌اند: ${primes.length} عدد اول تا ${n}.`
          : `گام ${st}: عدد اول ${cur} را نگه می‌داریم و مضرب‌هایش را خط می‌زنیم.`;
      return R(`<div class="sieve-grid">${cells}</div>`, note(msg), done ? sec('اعداد اول', chips(primes)) : '',
        note('چرا فقط تا ' + m(base.length ? base[base.length - 1] : 2) + '؟ هر عدد مرکب ≤ ' + m(n) + ' شمارندهٔ اولی کوچک‌تر یا مساوی ' + m('√' + n) + ' دارد.'));
    },
  });
})();
