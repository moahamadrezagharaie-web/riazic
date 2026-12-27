/* ابزارهای هندسی ویژهٔ مشترکان (۱۰ ابزار).
   این فایل از مسیر /premium/geo.js فقط برای کاربر واردشدهٔ دارای اشتراک فعال ارسال می‌شود. */
(function () {
  'use strict';
  const { Fr, Err, m, ol, sec, big, note, warn, good, table, svg, line, txt, poly, frac } = MK;
  const R = MK.res, nf = MK.n, H = (f) => f.html(), DEG = Math.PI / 180;
  const D = (x, dp = 2) => nf(x, dp);
  const relabel = (ctx, map) => Object.keys(map).forEach((k) => { const el = ctx.form.querySelector(`[data-k="${k}"] > span`); if (el) el.textContent = map[k]; });

  /* ---------- ابزارهای مشترک رسم ---------- */
  const fit = (pts, W = 340, Hh = 260, pad = 38) => {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.min((W - 2 * pad) / ((x1 - x0) || 1), (Hh - 2 * pad) / ((y1 - y0) || 1));
    const ox = (W - (x1 - x0) * s) / 2 - x0 * s, oy = (Hh + (y1 - y0) * s) / 2 + y0 * s;
    return { s, W, H: Hh, T: (p) => [ox + p[0] * s, oy - p[1] * s] };
  };
  const sector = (cx, cy, r, a0, a1, sign = 1, cls = 'g-fa') => {
    if (Math.abs(a1 - a0) >= 359.99) return `<circle class="${cls}" cx="${cx}" cy="${cy}" r="${r}"/>`;
    const P = (a) => [cx + r * Math.cos(a * DEG), cy - sign * r * Math.sin(a * DEG)], [x0, y0] = P(a0), [x1, y1] = P(a1);
    return `<path class="${cls}" d="M${cx} ${cy}L${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${sign === 1 ? 0 : 1} ${x1.toFixed(2)} ${y1.toFixed(2)}Z"/>`;
  };
  const polar = (cx, cy, r, a, sign = 1) => [cx + r * Math.cos(a * DEG), cy - sign * r * Math.sin(a * DEG)];
  const isqrt = (n) => { if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; };
  const exactSqrt = (f) => { if (f.n < 0n) return null; const a = isqrt(f.n), b = isqrt(f.d); return a * a === f.n && b * b === f.d ? new Fr(a, b) : null; };
  const sqrtHtml = (f) => {                          // √ یک کسر نامنفی
    const e = exactSqrt(f); if (e) return H(e);
    if (f.isInt() && f.n < 10n ** 12n) return MK.radHtml(Number(f.n));
    return `√(${H(f)})`;
  };
  const sqrtVal = (f) => Math.sqrt(f.num());
  const pos = (v, k, max = 1e6) => { const f = v.fr(k); if (f.sign() <= 0) throw new Err(`${v.label(k)} باید بزرگ‌تر از صفر باشد.`); if (f.num() > max) throw new Err(`${v.label(k)} خیلی بزرگ است.`); return f; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const away = (p, c, d) => { const dx = p[0] - c[0], dy = p[1] - c[1], L = Math.hypot(dx, dy) || 1; return [p[0] + dx / L * d, p[1] + dy / L * d]; };
  const rightMark = (V, A, B, s = 12) => {           // نشانهٔ زاویهٔ قائمه در رأس V
    const u = [A[0] - V[0], A[1] - V[1]], w = [B[0] - V[0], B[1] - V[1]], lu = Math.hypot(...u), lw = Math.hypot(...w);
    const p1 = [V[0] + u[0] / lu * s, V[1] + u[1] / lu * s], p3 = [V[0] + w[0] / lw * s, V[1] + w[1] / lw * s], p2 = [p1[0] + w[0] / lw * s, p1[1] + w[1] / lw * s];
    return `<path class="g-b" d="M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}L${p2[0].toFixed(1)} ${p2[1].toFixed(1)}L${p3[0].toFixed(1)} ${p3[1].toFixed(1)}"/>`;
  };
  const triFromAngles = (al, be) => {                 // مثلث با زاویه‌های A و B
    const ga = 180 - al - be, b = Math.sin(be * DEG) / Math.sin(ga * DEG);
    return [[0, 0], [1, 0], [b * Math.cos(al * DEG), b * Math.sin(al * DEG)]];
  };
  const drawTri = (pts, labels, names = ['A', 'B', 'C'], extra = '') => {
    const F = fit(pts), P = pts.map(F.T), cen = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
    let s = poly(P, 'g-fa') + extra;
    P.forEach((p, i) => {
      const o = away(p, cen, 16), inn = [p[0] + (cen[0] - p[0]) * 0.3, p[1] + (cen[1] - p[1]) * 0.3];
      s += txt(o[0], o[1] + 4, names[i], 'b');
      if (labels && labels[i]) s += txt(inn[0], inn[1] + 4, labels[i], 'a');
    });
    return { s, P, F };
  };
  const ANAME = (d) => (d <= 0 ? 'صفر' : d < 90 ? 'حاده' : d === 90 ? 'قائمه' : d < 180 ? 'منفرجه' : d === 180 ? 'نیم‌صفحه (مستقیم)' : d < 360 ? 'بازتاب' : 'دور کامل (تمام)');

  /* ---------- ۳۱. رسم و نام‌گذاری زاویه ---------- */
  MK.add('angledraw', {
    inputs: [
      { k: 'deg', label: 'اندازهٔ زاویه (۰ تا ۳۶۰ درجه) — با نوار تنظیم کنید', type: 'range', min: 0, max: 360, step: 1, def: 50 },
      { k: 'exact', label: 'یا عدد دقیق را بنویسید (اختیاری)', type: 'num', def: '', ph: 'مثلاً 127.5' },
      { k: 'dir', label: 'جهت رسم', type: 'select', def: 'ccw', options: [['ccw', 'پادساعت‌گرد (استاندارد)'], ['cw', 'ساعت‌گرد']] },
    ],
    examples: [30, 45, 60, 90, 120, 135, 180, 250, 330].map((d) => ({ label: `${d}°`, v: { deg: d, exact: '' } })),
    run(v) {
      let d = v.str('exact').trim() ? v.num('exact', { min: 0, max: 360 }) : v.int('deg', { min: 0, max: 360 });
      const sign = v.str('dir') === 'cw' ? -1 : 1, cx = 170, cy = 165, Rr = 130;
      let s = `<circle cx="${cx}" cy="${cy}" r="${Rr}" class="g-fa" style="fill:var(--surface)"/>`;
      for (let a = 0; a < 360; a += 5) {
        const long = a % 30 === 0, p0 = polar(cx, cy, Rr, a, sign), p1 = polar(cx, cy, Rr - (long ? 14 : a % 10 === 0 ? 9 : 5), a, sign);
        s += line(p0[0], p0[1], p1[0], p1[1], 'g-axis');
        if (long) { const t = polar(cx, cy, Rr + 14, a, sign); s += txt(t[0], t[1] + 4, a, 'sm'); }
      }
      s += sector(cx, cy, 52, 0, d, sign, 'g-fa') + line(cx, cy, cx + Rr, cy, 'g-axis');
      const e = polar(cx, cy, Rr, d, sign); s += line(cx, cy, e[0], e[1], 'g-b') + MK.dot(cx, cy, 4) + MK.dot(e[0], e[1], 5, 'g-dot-b');
      const lp = polar(cx, cy, 78, d / 2, sign); s += txt(lp[0], lp[1] + 4, `${D(d, 1)}°`, 'a');
      if (d === 90) s += `<rect class="g-b" x="${cx}" y="${cy - (sign === 1 ? 14 : 0)}" width="14" height="14" style="fill:none"/>`;
      const rows = [['نوع زاویه', ANAME(d)]];
      if (d > 0 && d < 90) rows.push(['متمم (تا ۹۰°)', `${D(90 - d, 2)}°`]);
      if (d > 0 && d <= 180) rows.push(['مکمل (تا ۱۸۰°)', `${D(180 - d, 2)}°`]);
      if (d > 0 && d < 360) rows.push(['مزدوج (تا ۳۶۰°)', `${D(360 - d, 2)}°`]);
      rows.push(['به رادیان', `${D(d * DEG, 4)} rad`], ['کسر دور کامل', d === 0 ? '۰' : new Fr(Math.round(d * 100), 36000).html()]);
      return R(big(`${D(d, 1)}° — ${ANAME(d)}`), svg(340, 340, s, `زاویهٔ ${d} درجه روی نقاله`), table(rows.map((r) => [r[0], m(r[1])])),
        sec('رسم با نقاله روی کاغذ', ol(['خط افقی (ضلع اول) را بکشید و رأس زاویه را روی آن علامت بزنید.', `مرکز نقاله را روی رأس و صفر نقاله را روی ضلع اول بگذارید؛ عدد ${m(D(d, 1))} را علامت بزنید.`, 'رأس را به علامت وصل کنید و کمان زاویه را بکشید.'])),
        note('زاویهٔ حاده: کمتر از ۹۰° · قائمه: ۹۰° · منفرجه: بین ۹۰° و ۱۸۰° · نیم‌صفحه: ۱۸۰° · بازتاب: بیشتر از ۱۸۰°.'));
    },
  });

  /* ---------- ۳۲. پیدا کردن زاویه‌های مجهول ---------- */
  const AF = {
    comp: { a: 'زاویهٔ x (درجه)' }, tri: { a: 'زاویهٔ اول', b: 'زاویهٔ دوم' }, ext: { a: 'زاویهٔ داخلی دور اول', b: 'زاویهٔ داخلی دور دوم' },
    quad: { a: 'زاویهٔ اول', b: 'زاویهٔ دوم', c: 'زاویهٔ سوم' }, iso: { a: 'زاویهٔ رأس یا قاعده (درجه)' }, around: { a: 'زاویهٔ اول', b: 'زاویهٔ دوم', c: 'زاویهٔ سوم' },
  };
  MK.add('anglefind', {
    inputs: [
      { k: 'mode', label: 'مسئله', type: 'select', def: 'tri', options: [['tri', 'زاویهٔ سوم مثلث'], ['ext', 'زاویهٔ خارجی مثلث'], ['iso', 'مثلث متساوی‌الساقین'], ['comp', 'متمم و مکمل'], ['quad', 'زاویهٔ چهارم چهارضلعی'], ['around', 'زاویه‌های دور یک نقطه']] },
      { k: 'a', label: 'a', type: 'num', def: '55' }, { k: 'b', label: 'b', type: 'num', def: '70', showIf: (r) => ['tri', 'ext', 'quad', 'around'].includes(r.mode) },
      { k: 'c', label: 'c', type: 'num', def: '100', showIf: (r) => ['quad', 'around'].includes(r.mode) },
      { k: 'which', label: 'عدد واردشده', type: 'select', def: 'apex', options: [['apex', 'زاویهٔ رأس'], ['base', 'زاویهٔ قاعده']], showIf: (r) => r.mode === 'iso' },
    ],
    examples: [{ label: 'مثلث ۵۵° و ۷۰°', v: { mode: 'tri', a: '55', b: '70' } }, { label: 'خارجی', v: { mode: 'ext', a: '40', b: '65' } }, { label: 'متساوی‌الساقین رأس ۴۰°', v: { mode: 'iso', a: '40', which: 'apex' } }, { label: 'متمم ۳۵°', v: { mode: 'comp', a: '35' } }, { label: 'چهارضلعی', v: { mode: 'quad', a: '80', b: '95', c: '110' } }, { label: 'دور نقطه', v: { mode: 'around', a: '120', b: '100', c: '90' } }],
    run(v, ctx) {
      const mode = v.str('mode'); relabel(ctx, AF[mode]);
      const a = v.num('a', { min: 0, max: 360 }), fx = (x) => `${D(x, 2)}°`;
      if (mode === 'comp') {
        if (a > 180) throw new Err('زاویه برای مکمل باید حداکثر ۱۸۰ باشد.');
        return R(big(`متمم = ${a <= 90 ? fx(90 - a) : '—'} ، مکمل = ${fx(180 - a)}`), sec('روش', ol([`متمم: مجموع دو زاویه ۹۰° است ⇒ ${m(`90 − ${D(a)} = ${D(90 - a)}`)}${a > 90 ? ' (فقط برای زاویه‌های ≤ ۹۰° معنا دارد)' : ''}`, `مکمل: مجموع دو زاویه ۱۸۰° است ⇒ ${m(`180 − ${D(a)} = ${D(180 - a)}`)}`])),
          sec('نکته', note('زاویه‌های متقابل به رأس برابرند، و دو زاویهٔ مجاور روی یک خط راست مکمل‌اند.')));
      }
      if (mode === 'tri' || mode === 'ext') {
        const b = v.num('b', { min: 0, max: 360 });
        if (a <= 0 || b <= 0 || a + b >= 180) throw new Err('مجموع دو زاویه باید کمتر از ۱۸۰° و هر زاویه مثبت باشد.');
        const c = 180 - a - b, pts = triFromAngles(a, b);
        if (mode === 'tri') { const t = drawTri(pts, [fx(a), fx(b), fx(c)], ['A', 'B', 'C']); return R(big(`زاویهٔ سوم = ${fx(c)}`), svg(340, 260, t.s, 'مثلث'), sec('روش', ol([`مجموع زاویه‌های داخلی مثلث ۱۸۰° است.`, `${m(`180 − (${D(a)} + ${D(b)}) = 180 − ${D(a + b)} = ${D(c)}`)}`])), note(`نوع مثلث از نظر زاویه: ${c === 90 || a === 90 || b === 90 ? 'قائم‌الزاویه' : Math.max(a, b, c) > 90 ? 'منفرج‌الزاویه' : 'حاده‌الزاویه'}.`)); }
        const ext = a + b, t = drawTri(pts, [fx(a), fx(b), '?'], ['A', 'B', 'C']), Cc = t.P[2], Bp = t.P[1], Ap = t.P[0];
        const dir = [Cc[0] - Ap[0], Cc[1] - Ap[1]], L = Math.hypot(...dir), ex = [Cc[0] + dir[0] / L * 60, Cc[1] + dir[1] / L * 60];
        return R(big(`زاویهٔ خارجی رأس C = ${fx(ext)}`), svg(340, 260, t.s + line(Cc[0], Cc[1], ex[0], ex[1], 'g-b') + txt(ex[0] + 6, ex[1] - 6, fx(ext), 'b'), 'زاویهٔ خارجی'),
          sec('روش', ol([`زاویهٔ خارجی برابر مجموع دو زاویهٔ داخلیِ غیرمجاور آن است: ${m(`${D(a)} + ${D(b)} = ${D(ext)}`)}`, `راستی‌آزمایی: زاویهٔ داخلی C برابر ${m(D(180 - a - b))} است و ${m(`${D(180 - a - b)} + ${D(ext)} = 180`)} ✓`])));
      }
      if (mode === 'iso') {
        let apex, base;
        if (v.str('which') === 'apex') { if (a <= 0 || a >= 180) throw new Err('زاویهٔ رأس باید بین ۰ و ۱۸۰ باشد.'); apex = a; base = (180 - a) / 2; } else { if (a <= 0 || a >= 90) throw new Err('زاویهٔ قاعده باید بین ۰ و ۹۰ باشد.'); base = a; apex = 180 - 2 * a; }
        const t = drawTri(triFromAngles(base, base), [fx(base), fx(base), fx(apex)], ['B', 'C', 'A']);
        return R(big(`رأس = ${fx(apex)} ، هر زاویهٔ قاعده = ${fx(base)}`), svg(340, 260, t.s, 'مثلث متساوی‌الساقین'), sec('روش', ol(['در مثلث متساوی‌الساقین دو زاویهٔ مقابل به ساق‌های برابر، برابرند.', `${m(`رأس + ۲ × قاعده = 180`)} ⇒ ${m(`${D(apex)} + 2 × ${D(base)} = 180`)} ✓`])));
      }
      if (mode === 'quad') {
        const b = v.num('b', { min: 0, max: 360 }), c = v.num('c', { min: 0, max: 360 }), d = 360 - a - b - c;
        if (d <= 0) throw new Err('مجموع سه زاویه باید کمتر از ۳۶۰° باشد.');
        return R(big(`زاویهٔ چهارم = ${fx(d)}`), sec('روش', ol(['مجموع زاویه‌های داخلی هر چهارضلعی ۳۶۰° است (دو مثلث).', `${m(`360 − (${D(a)} + ${D(b)} + ${D(c)}) = 360 − ${D(a + b + c)} = ${D(d)}`)}`])));
      }
      const b = v.num('b', { min: 0, max: 360 }), c = v.num('c', { min: 0, max: 360 }), rest = 360 - a - b - c;
      if (rest < 0) throw new Err('مجموع زاویه‌ها از ۳۶۰° بیشتر شده است.');
      let s = ''; let acc = 0; const cols = ['g-fa', 'g-fb', 'g-fg', 'g-slice'];
      [a, b, c, rest].forEach((x, i) => { if (x > 0) { s += sector(150, 130, 100, acc, acc + x, 1, cols[i]); const lp = polar(150, 130, 62, acc + x / 2); s += txt(lp[0], lp[1] + 4, `${D(x, 1)}°`, 'a'); } acc += x; });
      return R(big(`زاویهٔ باقی‌مانده = ${fx(rest)}`), svg(300, 260, s, 'زاویه‌های دور یک نقطه'), sec('روش', ol(['مجموع زاویه‌های دور یک نقطه ۳۶۰° است.', `${m(`360 − (${D(a)} + ${D(b)} + ${D(c)}) = ${D(rest)}`)}`])));
    },
  });

  /* ---------- ۳۳. خطوط موازی و مورب ---------- */
  const REL = {
    corresponding: ['متناظر', [[1, 5], [2, 6], [3, 7], [4, 8]], 'برابرند'], altint: ['متبادل داخلی', [[4, 6], [3, 5]], 'برابرند'], altext: ['متبادل خارجی', [[1, 7], [2, 8]], 'برابرند'],
    coint: ['داخلی هم‌جهت (هم‌سو)', [[4, 5], [3, 6]], 'مکمل‌اند (مجموع ۱۸۰°)'], coext: ['خارجی هم‌جهت', [[1, 8], [2, 7]], 'مکمل‌اند (مجموع ۱۸۰°)'], vertical: ['متقابل به رأس', [[1, 3], [2, 4], [5, 7], [6, 8]], 'برابرند'],
  };
  MK.add('transversal', {
    inputs: [
      { k: 'al', label: 'زاویهٔ ۱ (بین مورب و خط، ۲۵ تا ۱۵۵ درجه)', type: 'range', min: 25, max: 155, step: 1, def: 65 },
      { k: 'rel', label: 'رابطهٔ زاویه‌ها را نشان بده', type: 'select', def: 'corresponding', options: Object.keys(REL).map((k) => [k, REL[k][0]]) },
    ],
    examples: Object.keys(REL).map((k) => ({ label: REL[k][0], v: { rel: k } })),
    run(v) {
      const al = v.int('al', { min: 25, max: 155 }), rel = REL[v.str('rel')], val = [al, 180 - al, al, 180 - al, al, 180 - al, al, 180 - al];
      const W = 420, c = 1 / Math.tan(al * DEG), P1 = [210 + 50 * c, 80], P2 = [210 - 50 * c, 180];
      let s = line(15, 80, W - 15, 80, 'g-axis') + line(15, 180, W - 15, 180, 'g-axis') + txt(30, 70, 'ℓ₁', 'b') + txt(30, 170, 'ℓ₂', 'b');
      const dx = Math.cos(al * DEG), dy = -Math.sin(al * DEG);
      s += line(P1[0] + dx * 55, P1[1] + dy * 55, P2[0] - dx * 55, P2[1] - dy * 55, 'g-a');
      const hl = new Map(); rel[1].forEach((pr, i) => pr.forEach((k) => hl.set(k, i % 2 ? 'g-fb' : 'g-fa')));
      const ranges = [[0, al], [al, 180], [180, 180 + al], [180 + al, 360]];
      [P1, P2].forEach((P, pi) => ranges.forEach(([a0, a1], i) => {
        const k = pi * 4 + i + 1; s += sector(P[0], P[1], 24, a0, a1, 1, hl.get(k) || 'g-slice');
        const lp = polar(P[0], P[1], 40, (a0 + a1) / 2); s += txt(lp[0], lp[1] + 4, k, hl.has(k) ? 'a' : 'sm');
      }));
      const pairs = rel[1].map(([i, j]) => [`زاویهٔ ${i} و ${j}`, `${val[i - 1]}° و ${val[j - 1]}°`, rel[2]]);
      return R(big(`${rel[0]}: ${rel[2]}`), svg(W, 260, s, 'دو خط موازی و یک مورب'), table(pairs, ['جفت', 'اندازه‌ها', 'رابطه']),
        sec('جدول اندازهٔ هر هشت زاویه', table([val.map((x) => `${x}°`)], val.map((_, i) => `زاویهٔ ${i + 1}`))),
        note('وقتی دو خط موازی را مورب قطع کند: متناظرها، متبادل‌ها و متقابل‌به‌رأس‌ها برابرند؛ داخلی‌های هم‌جهت و خارجی‌های هم‌جهت مکمل‌اند.'));
    },
  });

  /* ---------- ۳۴. بررسی و رسم مثلث ---------- */
  MK.add('triangle', {
    inputs: [{ k: 'a', label: 'ضلع a', type: 'num', def: '13' }, { k: 'b', label: 'ضلع b', type: 'num', def: '14' }, { k: 'c', label: 'ضلع c', type: 'num', def: '15' }],
    examples: [{ label: '۱۳، ۱۴، ۱۵', v: { a: '13', b: '14', c: '15' } }, { label: 'قائم ۳،۴،۵', v: { a: '3', b: '4', c: '5' } }, { label: 'متساوی‌الاضلاع', v: { a: '6', b: '6', c: '6' } }, { label: 'ساق‌برابر', v: { a: '5', b: '5', c: '8' } }, { label: 'منفرجه', v: { a: '4', b: '5', c: '8' } }, { label: 'ناممکن', v: { a: '2', b: '3', c: '7' } }],
    run(v) {
      const a = pos(v, 'a'), b = pos(v, 'b'), c = pos(v, 'c');
      const srt = [a, b, c].slice().sort((x, y) => x.cmp(y)), [s1, s2, s3] = srt;
      const ineq = [[a, b, c, 'a', 'b', 'c'], [b, c, a, 'b', 'c', 'a'], [a, c, b, 'a', 'c', 'b']].map(([x, y, z, nx, ny, nz]) => `${m(`${nx} + ${ny} = ${H(x.add(y))}`)} ${x.add(y).cmp(z) > 0 ? '>' : '≤'} ${m(`${nz} = ${H(z)}`)}`);
      if (s1.add(s2).cmp(s3) <= 0) return R(big('این سه ضلع مثلث نمی‌سازند'), sec('نابرابری مثلثی', ol(ineq)), warn('در هر مثلث، مجموع هر دو ضلع باید از ضلع سوم بزرگ‌تر باشد؛ این شرط برقرار نیست.'));
      const bySide = a.eq(b) && b.eq(c) ? 'متساوی‌الاضلاع' : a.eq(b) || b.eq(c) || a.eq(c) ? 'متساوی‌الساقین' : 'مختلف‌الاضلاع';
      const q = s1.mul(s1).add(s2.mul(s2)).cmp(s3.mul(s3)), byAng = q === 0 ? 'قائم‌الزاویه' : q < 0 ? 'منفرج‌الزاویه' : 'حاده‌الزاویه';
      const p = a.add(b).add(c), sp = p.div(new Fr(2)), A2 = sp.mul(sp.sub(a)).mul(sp.sub(b)).mul(sp.sub(c)), ex = exactSqrt(A2), area = Math.sqrt(A2.num());
      const an = a.num(), bn = b.num(), cn = c.num();
      const A = Math.acos((bn * bn + cn * cn - an * an) / (2 * bn * cn)) / DEG, B = Math.acos((an * an + cn * cn - bn * bn) / (2 * an * cn)) / DEG, C = 180 - A - B;
      const pts = [[0, 0], [cn, 0], [bn * Math.cos(A * DEG), bn * Math.sin(A * DEG)]], t = drawTri(pts, [`${D(A, 1)}°`, `${D(B, 1)}°`, `${D(C, 1)}°`], ['A', 'B', 'C']);
      const P = t.P; let extra = '';
      const lab = (p1, p2, s, off) => { const mp = mid(p1, p2), o = away(mp, [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3], off); return txt(o[0], o[1] + 4, s, 'sm'); };
      extra += lab(P[1], P[2], `a=${H(a).replace(/<[^>]+>/g, '')}`, 22) + lab(P[0], P[2], `b=${H(b).replace(/<[^>]+>/g, '')}`, 22) + lab(P[0], P[1], `c=${H(c).replace(/<[^>]+>/g, '')}`, 20);
      const rm = q === 0 ? (() => { const ang = [A, B, C], i = ang.findIndex((x) => Math.abs(x - 90) < 1e-6); return rightMark(P[i], P[(i + 1) % 3], P[(i + 2) % 3]); })() : '';
      const r = area / sp.num(), Rc = an * bn * cn / (4 * area);
      return R(big(`${bySide} و ${byAng}`), svg(340, 260, t.s + extra + rm, 'مثلث به مقیاس'),
        table([[m(H(p)), m(ex ? H(ex) : `≈ ${D(area, 3)}`), m(`${D(A, 2)}° ، ${D(B, 2)}° ، ${D(C, 2)}°`)]], ['محیط', 'مساحت', 'زاویه‌ها (A، B، C)']),
        sec('شرط ساخت (نابرابری مثلثی)', ol(ineq)),
        sec('محیط و مساحت (فرمول هرون)', ol([`نیم‌محیط: ${m(`p = ${H(p)} ÷ 2 = ${H(sp)}`)}`, `${m(`S = √(p(p−a)(p−b)(p−c)) = √(${H(A2)})`)} ${ex ? '= ' + m(H(ex)) : '≈ ' + m(D(area, 3))}`])),
        sec('ارتفاع‌ها و دایره‌ها', table([[m(D(2 * area / an, 3)), m(D(2 * area / bn, 3)), m(D(2 * area / cn, 3)), m(D(r, 3)), m(D(Rc, 3))]], ['ارتفاع وارد بر a', 'ارتفاع وارد بر b', 'ارتفاع وارد بر c', 'شعاع دایرهٔ محاطی', 'شعاع دایرهٔ محیطی'])),
        note('زاویه‌ها با قضیهٔ کسینوس‌ها (تقریبی) حساب شده‌اند؛ نوع مثلث از نظر زاویه با مقایسهٔ دقیق مربع ضلع‌ها تعیین می‌شود.'));
    },
  });

  /* ---------- ۳۵. محیط و مساحت چندضلعی‌ها ---------- */
  const SHP = {
    rect: ['مستطیل', { p1: 'طول', p2: 'عرض' }], square: ['مربع', { p1: 'ضلع' }], para: ['متوازی‌الاضلاع', { p1: 'قاعده', p2: 'ارتفاع', p3: 'ضلع کناری' }],
    rhomb: ['لوزی', { p1: 'قطر اول', p2: 'قطر دوم' }], trap: ['ذوزنقه', { p1: 'قاعدهٔ بزرگ', p2: 'قاعدهٔ کوچک', p3: 'ارتفاع', p4: 'ساق اول', p5: 'ساق دوم' }],
    tri: ['مثلث', { p1: 'قاعده', p2: 'ارتفاع', p3: 'ضلع دوم', p4: 'ضلع سوم' }],
  };
  const need = (shape, n) => Object.keys(SHP[shape][1]).length >= n;
  MK.add('polyarea', {
    inputs: [
      { k: 'shape', label: 'شکل', type: 'select', def: 'rect', options: Object.keys(SHP).map((k) => [k, SHP[k][0]]) },
      { k: 'p1', label: 'p1', type: 'num', def: '8' }, { k: 'p2', label: 'p2', type: 'num', def: '5', showIf: (r) => need(r.shape, 2) },
      { k: 'p3', label: 'p3', type: 'num', def: '6', showIf: (r) => need(r.shape, 3) }, { k: 'p4', label: 'p4', type: 'num', def: '5', showIf: (r) => need(r.shape, 4) }, { k: 'p5', label: 'p5', type: 'num', def: '5', showIf: (r) => need(r.shape, 5) },
    ],
    examples: [{ label: 'مستطیل ۸×۵', v: { shape: 'rect', p1: '8', p2: '5' } }, { label: 'مربع ۷', v: { shape: 'square', p1: '7' } }, { label: 'متوازی‌الاضلاع', v: { shape: 'para', p1: '10', p2: '6', p3: '7' } }, { label: 'لوزی ۶ و ۸', v: { shape: 'rhomb', p1: '6', p2: '8' } }, { label: 'ذوزنقه', v: { shape: 'trap', p1: '12', p2: '6', p3: '4', p4: '5', p5: '5' } }, { label: 'مثلث ۵،۱۲،۱۳', v: { shape: 'tri', p1: '12', p2: '5', p3: '5', p4: '13' } }],
    run(v, ctx) {
      const sh = v.str('shape'); relabel(ctx, SHP[sh][1]);
      const p = ['p1', 'p2', 'p3', 'p4', 'p5'].map((k, i) => (i < Object.keys(SHP[sh][1]).length ? pos(v, k, 1e6) : null));
      const [p1, p2, p3, p4, p5] = p, two = new Fr(2); let area, per, pts, labs = [], dash = '', steps = [], extraRow = '';
      const mk = (txt0, f) => m(`${txt0} = ${H(f)}`);
      if (sh === 'rect') {
        area = p1.mul(p2); per = two.mul(p1.add(p2)); pts = [[0, 0], [p1.num(), 0], [p1.num(), p2.num()], [0, p2.num()]];
        labs = [[[p1.num() / 2, 0], H(p1), [0, 18]], [[p1.num(), p2.num() / 2], H(p2), [16, 4]]];
        steps = [`مساحت = طول × عرض = ${m(`${H(p1)} × ${H(p2)} = ${H(area)}`)}`, `محیط = ۲ × (طول + عرض) = ${m(`2 × (${H(p1)} + ${H(p2)}) = ${H(per)}`)}`];
        const dg = p1.mul(p1).add(p2.mul(p2)); extraRow = `قطر: ${m(sqrtHtml(dg))}`;
      } else if (sh === 'square') {
        area = p1.mul(p1); per = new Fr(4).mul(p1); pts = [[0, 0], [1, 0], [1, 1], [0, 1]]; labs = [[[0.5, 0], H(p1), [0, 18]], [[1, 0.5], H(p1), [16, 4]]];
        steps = [`مساحت = ضلع × ضلع = ${m(`${H(p1)}² = ${H(area)}`)}`, `محیط = ۴ × ضلع = ${m(`4 × ${H(p1)} = ${H(per)}`)}`]; extraRow = `قطر: ${m(sqrtHtml(area.mul(two)))}`;
      } else if (sh === 'para') {
        area = p1.mul(p2); per = two.mul(p1.add(p3)); const sk = Math.sqrt(Math.max(p3.num() ** 2 - p2.num() ** 2, 0)); if (p3.cmp(p2) < 0) throw new Err('ضلع کناری نمی‌تواند از ارتفاع کوچک‌تر باشد.');
        pts = [[0, 0], [p1.num(), 0], [p1.num() + sk, p2.num()], [sk, p2.num()]]; labs = [[[p1.num() / 2, 0], H(p1), [0, 18]], [[p1.num() + sk / 2, p2.num() / 2], H(p3), [18, 4]], [[sk, p2.num() / 2], 'h=' + H(p2), [-4, 4]]];
        dash = { from: [sk, p2.num()], to: [sk, 0] };
        steps = [`مساحت = قاعده × ارتفاع = ${m(`${H(p1)} × ${H(p2)} = ${H(area)}`)}`, `محیط = ۲ × (قاعده + ضلع کناری) = ${m(`2 × (${H(p1)} + ${H(p3)}) = ${H(per)}`)}`];
      } else if (sh === 'rhomb') {
        area = p1.mul(p2).div(two); const side2 = p1.mul(p1).add(p2.mul(p2)).div(new Fr(4)), side = sqrtVal(side2); per = null;
        pts = [[0, -p2.num() / 2], [p1.num() / 2, 0], [0, p2.num() / 2], [-p1.num() / 2, 0]]; labs = [[[p1.num() / 4, 0], H(p1), [0, -8]], [[0, p2.num() / 4], H(p2), [14, 4]]];
        dash = [{ from: [-p1.num() / 2, 0], to: [p1.num() / 2, 0] }, { from: [0, -p2.num() / 2], to: [0, p2.num() / 2] }];
        const sd = exactSqrt(side2);
        steps = [`مساحت = (قطر اول × قطر دوم) ÷ ۲ = ${m(`${H(p1)} × ${H(p2)} ÷ 2 = ${H(area)}`)}`, `قطرها بر هم عمودمنصف‌اند؛ ضلع = ${m(`√((${H(p1)}/2)² + (${H(p2)}/2)²) = √${H(side2)}`)} ${sd ? '= ' + m(H(sd)) : '≈ ' + m(D(side, 3))}`, `محیط = ۴ × ضلع = ${sd ? m(H(sd.mul(new Fr(4)))) : '≈ ' + m(D(4 * side, 3))}`];
        per = sd ? sd.mul(new Fr(4)) : `≈ ${D(4 * side, 3)}`;
      } else if (sh === 'trap') {
        area = p1.add(p2).mul(p3).div(two); per = p1.add(p2).add(p4).add(p5);
        const dd = (p1.num() - p2.num()), c1 = p4.num(), c2 = p5.num(), h = p3.num();
        const xo = (c1 * c1 - c2 * c2 + dd * dd) / (2 * dd || 1); // محل پای ارتفاع (تقریبی) برای رسم
        pts = [[0, 0], [p1.num(), 0], [Math.min(Math.max(xo + p2.num(), 0), p1.num()), h], [Math.min(Math.max(xo, 0), p1.num()), h]];
        if (!(p1.cmp(p2) > 0)) throw new Err('قاعدهٔ بزرگ باید از قاعدهٔ کوچک بزرگ‌تر باشد.');
        labs = [[[p1.num() / 2, 0], H(p1), [0, 18]], [[(pts[2][0] + pts[3][0]) / 2, h], H(p2), [0, -8]], [[(pts[0][0] + pts[3][0]) / 2, h / 2], H(p4), [-16, 4]], [[(pts[1][0] + pts[2][0]) / 2, h / 2], H(p5), [16, 4]]];
        dash = { from: pts[3], to: [pts[3][0], 0] };
        steps = [`مساحت = ½ × (قاعدهٔ بزرگ + قاعدهٔ کوچک) × ارتفاع = ${m(`½ × (${H(p1)} + ${H(p2)}) × ${H(p3)} = ${H(area)}`)}`, `محیط = مجموع چهار ضلع = ${m(`${H(p1)} + ${H(p2)} + ${H(p4)} + ${H(p5)} = ${H(per)}`)}`];
        extraRow = 'شکل با ارتفاع و ساق‌های واردشده به‌صورت تقریبی رسم شده است.';
      } else {
        area = p1.mul(p2).div(two); per = p1.add(p3).add(p4); const x = (p1.num() ** 2 + p3.num() ** 2 - p4.num() ** 2) / (2 * p1.num());
        pts = [[0, 0], [p1.num(), 0], [x, p2.num()]]; labs = [[[p1.num() / 2, 0], H(p1), [0, 18]], [[x, p2.num() / 2], 'h=' + H(p2), [-4, 4]]];
        dash = { from: [x, p2.num()], to: [x, 0] };
        if (p3.add(p4).cmp(p1) <= 0 || p1.add(p3).cmp(p4) <= 0 || p1.add(p4).cmp(p3) <= 0) throw new Err('ضلع‌های واردشده مثلث نمی‌سازند.');
        steps = [`مساحت = ½ × قاعده × ارتفاع = ${m(`½ × ${H(p1)} × ${H(p2)} = ${H(area)}`)}`, `محیط = مجموع سه ضلع = ${m(`${H(p1)} + ${H(p3)} + ${H(p4)} = ${H(per)}`)}`];
        extraRow = 'ارتفاع و ضلع‌ها باید با هم سازگار باشند؛ شکل با ضلع‌های واردشده رسم می‌شود.';
      }
      const F = fit(pts, 340, 240, 40), T = F.T; let s = poly(pts.map(T), 'g-fa');
      (Array.isArray(dash) ? dash : dash ? [dash] : []).forEach((d) => { const a = T(d.from), b = T(d.to); s += line(a[0], a[1], b[0], b[1], 'g-thin'); });
      labs.forEach(([pp, t, off]) => { const q = T(pp); s += txt(q[0] + off[0], q[1] + off[1], t, 'a'); });
      return R(big(`مساحت = ${H(area)}${per && typeof per !== 'string' ? ` ، محیط = ${H(per)}` : ''}`), svg(340, 240, s, SHP[sh][0]),
        sec(`فرمول‌ها (${SHP[sh][0]})`, ol(steps)), extraRow ? note(extraRow) : '', typeof per === 'string' ? note(`محیط: ${m(per)}`) : '',
        note(`واحد مساحت مربعی است (مثلاً cm² در برابر cm برای محیط).`));
    },
  });

  /* ---------- ۳۶. دایره، کمان و قطاع ---------- */
  MK.add('circle', {
    inputs: [
      { k: 'given', label: 'کدام مقدار را دارید؟', type: 'select', def: 'r', options: [['r', 'شعاع'], ['d', 'قطر'], ['c', 'محیط'], ['s', 'مساحت']] },
      { k: 'val', label: 'مقدار', type: 'num', def: '7' },
      { k: 'pi', label: 'عدد π', type: 'select', def: '22/7', options: [['3.14', 'π ≈ ۳٫۱۴'], ['22/7', 'π ≈ ۲۲/۷'], ['3', 'π ≈ ۳'], ['exact', 'نمادین (π)']] },
      { k: 'th', label: 'زاویهٔ مرکزی قطاع (درجه)', type: 'num', def: '90' },
    ],
    examples: [{ label: 'r=۷، π=۲۲/۷', v: { given: 'r', val: '7', pi: '22/7', th: '90' } }, { label: 'قطر ۱۰ نمادین', v: { given: 'd', val: '10', pi: 'exact', th: '120' } }, { label: 'محیط ۶۲٫۸', v: { given: 'c', val: '62.8', pi: '3.14', th: '60' } }, { label: 'مساحت ۱۵۴', v: { given: 's', val: '154', pi: '22/7', th: '45' } }],
    run(v) {
      const g = v.str('given'), x = pos(v, 'val', 1e7), th = v.num('th', { min: 0, max: 360 }), pm = v.str('pi'), exact = pm === 'exact';
      const piF = exact ? null : MK.parseFr(pm), pi = exact ? Math.PI : piF.num(); let r, rF = null;
      if (g === 'r') { r = x.num(); rF = x; } else if (g === 'd') { r = x.num() / 2; rF = x.div(new Fr(2)); } else if (g === 'c') { r = x.num() / (2 * pi); if (piF) rF = x.div(new Fr(2).mul(piF)); } else { r = Math.sqrt(x.num() / pi); if (piF) rF = exactSqrt(x.div(piF)); }
      const C = 2 * pi * r, S = pi * r * r, arc = th / 360 * C, sec_ = th / 360 * S;
      const sym = exact && rF ? { C: `${H(new Fr(2).mul(rF))}π`, S: `${H(rF.mul(rF))}π`, arc: `${H(new Fr(2).mul(rF).mul(MK.parseFr(String(th)).div(new Fr(360))))}π`, sec: `${H(rF.mul(rF).mul(MK.parseFr(String(th)).div(new Fr(360))))}π` } : null;
      const cell = (k, val) => m(`${sym ? sym[k] + ' ≈ ' : ''}${D(val, 3)}`);
      const cx = 140, cy = 130, rr = 90; let s = `<circle class="g-fa" style="fill:var(--surface)" cx="${cx}" cy="${cy}" r="${rr}"/>` + sector(cx, cy, rr, 0, th, 1, 'g-fb') + `<circle class="g-a" style="fill:none" cx="${cx}" cy="${cy}" r="${rr}"/>`;
      const e = polar(cx, cy, rr, th); s += line(cx, cy, cx + rr, cy, 'g-a') + line(cx, cy, e[0], e[1], 'g-a') + MK.dot(cx, cy, 4) + txt(cx + rr / 2, cy + 16, 'r', 'a');
      const lp = polar(cx, cy, 34, th / 2); s += txt(lp[0], lp[1] + 4, `${D(th, 0)}°`, 'b');
      return R(big(`r = ${D(r, 3)} ، C = ${D(C, 3)} ، S = ${D(S, 3)}`), svg(280, 260, s, 'دایره و قطاع'),
        table([[m(`r = ${rF ? H(rF) : D(r, 3)}`), m(`d = ${D(2 * r, 3)}`), cell('C', C), cell('S', S)]], ['شعاع', 'قطر', 'محیط', 'مساحت']),
        sec('فرمول‌ها', ol([`محیط: ${m('C = 2πr')} = ${m(`2 × ${exact ? 'π' : pm} × ${D(r, 3)}`)}`, `مساحت: ${m('S = πr²')} = ${m(`${exact ? 'π' : pm} × ${D(r, 3)}²`)}`, g === 'c' ? `از محیط: ${m('r = C ÷ 2π')}` : g === 's' ? `از مساحت: ${m('r = √(S ÷ π)')}` : ''].filter(Boolean))),
        sec(`کمان و قطاع (زاویهٔ ${D(th, 1)}°)`, table([[m(`${D(th, 1)} ÷ 360 = ${new Fr(Math.round(th * 100), 36000).html()}`), cell('arc', arc), cell('sec', sec_)]], ['کسر دایره', 'طول کمان', 'مساحت قطاع'])));
    },
  });

  /* ---------- ۳۷. قضیهٔ فیثاغورس ---------- */
  const PL = { hyp: { a: 'ضلع قائم اول (a)', b: 'ضلع قائم دوم (b)' }, leg: { a: 'ضلع قائم معلوم (a)', c: 'وتر (c)' }, chk: { a: 'ضلع اول', b: 'ضلع دوم', c: 'ضلع سوم' } };
  const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37], [11, 60, 61]];
  MK.add('pythagoras', {
    inputs: [
      { k: 'mode', label: 'می‌خواهم', type: 'select', def: 'hyp', options: [['hyp', 'وتر را پیدا کنم'], ['leg', 'یک ضلع قائم را پیدا کنم'], ['chk', 'بررسی کنم قائم‌الزاویه است یا نه']] },
      { k: 'a', label: 'a', type: 'num', def: '6' }, { k: 'b', label: 'b', type: 'num', def: '8', showIf: (r) => r.mode !== 'leg' }, { k: 'c', label: 'c', type: 'num', def: '10', showIf: (r) => r.mode !== 'hyp' },
    ],
    examples: [{ label: 'وتر ۳،۴', v: { mode: 'hyp', a: '3', b: '4' } }, { label: 'وتر ۱ و ۲ (رادیکالی)', v: { mode: 'hyp', a: '1', b: '2' } }, { label: 'ضلع ۵ و وتر ۱۳', v: { mode: 'leg', a: '5', c: '13' } }, { label: 'بررسی ۸،۱۵،۱۷', v: { mode: 'chk', a: '8', b: '15', c: '17' } }, { label: 'بررسی ۴،۵،۶', v: { mode: 'chk', a: '4', b: '5', c: '6' } }],
    run(v, ctx) {
      const mode = v.str('mode'); relabel(ctx, PL[mode]);
      const a = pos(v, 'a'); let b, c, steps = [], head, ok = true, sorted3 = null;
      if (mode === 'hyp') {
        b = pos(v, 'b'); const c2 = a.mul(a).add(b.mul(b)); c = new Fr(0); const cv = sqrtVal(c2);
        steps = [`${m(`c² = a² + b² = ${H(a)}² + ${H(b)}² = ${H(a.mul(a))} + ${H(b.mul(b))} = ${H(c2)}`)}`, `${m(`c = √${H(c2)} = ${sqrtHtml(c2)}`)}${exactSqrt(c2) || (c2.isInt() && MK.sqrtSimp(Number(c2.n)).r === 1) ? '' : ` ≈ ${m(D(cv, 3))}`}`];
        head = `وتر = ${sqrtHtml(c2)}${exactSqrt(c2) ? '' : ' ≈ ' + D(cv, 3)}`; c = cv;
      } else if (mode === 'leg') {
        c = pos(v, 'c'); if (c.cmp(a) <= 0) throw new Err('وتر باید از ضلع قائم بزرگ‌تر باشد.');
        const b2 = c.mul(c).sub(a.mul(a)), bv = sqrtVal(b2);
        steps = [`${m(`b² = c² − a² = ${H(c)}² − ${H(a)}² = ${H(c.mul(c))} − ${H(a.mul(a))} = ${H(b2)}`)}`, `${m(`b = √${H(b2)} = ${sqrtHtml(b2)}`)}${exactSqrt(b2) || (b2.isInt() && MK.sqrtSimp(Number(b2.n)).r === 1) ? '' : ` ≈ ${m(D(bv, 3))}`}`];
        head = `ضلع قائم دیگر = ${sqrtHtml(b2)}${exactSqrt(b2) ? '' : ' ≈ ' + D(bv, 3)}`; b = bv; c = c.num();
      } else {
        b = pos(v, 'b'); c = pos(v, 'c'); const [s1, s2, s3] = [a, b, c].slice().sort((x, y) => x.cmp(y)), l = s1.mul(s1).add(s2.mul(s2)), rr = s3.mul(s3);
        ok = l.eq(rr); head = ok ? 'مثلث قائم‌الزاویه است ✓' : 'مثلث قائم‌الزاویه نیست ✗';
        steps = [`بزرگ‌ترین ضلع (${m(H(s3))}) را وتر می‌گیریم.`, `${m(`${H(s1)}² + ${H(s2)}² = ${H(s1.mul(s1))} + ${H(s2.mul(s2))} = ${H(l)}`)} و ${m(`${H(s3)}² = ${H(rr)}`)}`, ok ? 'دو مقدار برابرند ⇒ طبق عکس قضیهٔ فیثاغورس مثلث قائم‌الزاویه است.' : `دو مقدار برابر نیستند ⇒ مثلث ${l.cmp(rr) > 0 ? 'حاده' : 'منفرج'}‌الزاویه است.`];
        sorted3 = [s1.num(), s2.num(), s3.num()];
      }
      let A, B;
      if (mode === 'chk') { if (!ok) return R(big(head), sec('بررسی', ol(steps)), tripleTable()); [A, B] = sorted3; } else { A = a.num(); B = mode === 'hyp' ? b.num() : b; }
      const pts0 = [[0, 0], [A, 0], [0, B]], Cc = Math.hypot(A, B), sq = (P, Q, d) => [P, Q, [Q[0] + d[0], Q[1] + d[1]], [P[0] + d[0], P[1] + d[1]]];
      const sqs = [sq([0, 0], [A, 0], [0, -A]), sq([0, B], [0, 0], [-B, 0]), sq([0, B], [A, 0], [B, A])];
      const all = [...pts0, ...sqs.flat()], F = fit(all, 360, 320, 18), T = F.T; let s = '';
      const area = (arr, cls) => poly(arr.map(T), cls);
      s += area(sqs[0], 'g-fa') + area(sqs[1], 'g-fb') + area(sqs[2], 'g-fg') + poly(pts0.map(T), 'g-slice');
      const C0 = T([0, 0]), Aa = T([A, 0]), Bb = T([0, B]);
      const mc = (P) => { const q = T(P); return [q[0], q[1] + 4]; };
      s += rightMark(C0, Aa, Bb, 11) + txt(...mc([A / 2, -A / 2]), `a² = ${nf(A * A, 2)}`, 'a') + txt(...mc([-B / 2, B / 2]), `b² = ${nf(B * B, 2)}`, 'b') + txt(...mc([A / 2 + B / 2, B / 2 + A / 2]), `c² = ${nf(Cc * Cc, 2)}`, 'a');
      return R(big(head), svg(360, 320, s, 'مربع‌های روی ضلع‌های مثلث قائم‌الزاویه'), sec('حل', ol(steps)), note('مساحت مربع روی وتر برابر مجموع مساحت‌های مربع‌های روی دو ضلع قائم است.'), tripleTable());
    },
  });
  function tripleTable() {
    return sec('سه‌تایی‌های فیثاغورسی رایج', table([TRIPLES.map((t) => m(t.join('، ')))], null) + `<p class="muted" style="margin:6px 0 0">مضرب‌های هر سه‌تایی هم فیثاغورسی‌اند: مثلاً (۶، ۸، ۱۰) و (۹، ۱۲، ۱۵).</p>`);
  }

  /* ---------- ۳۸. چندضلعی‌های منتظم ---------- */
  const PN = { 3: 'مثلث', 4: 'چهارضلعی', 5: 'پنج‌ضلعی', 6: 'شش‌ضلعی', 7: 'هفت‌ضلعی', 8: 'هشت‌ضلعی', 9: 'نه‌ضلعی', 10: 'ده‌ضلعی', 11: 'یازده‌ضلعی', 12: 'دوازده‌ضلعی' };
  MK.add('polygons', {
    inputs: [
      { k: 'by', label: 'ورودی', type: 'select', def: 'n', options: [['n', 'تعداد ضلع‌ها'], ['ang', 'اندازهٔ هر زاویهٔ داخلی (منتظم)']] },
      { k: 'n', label: 'تعداد ضلع‌ها (۳ تا ۳۰)', type: 'int', def: '6', showIf: (r) => r.by === 'n' },
      { k: 'ang', label: 'زاویهٔ داخلی (درجه)', type: 'num', def: '135', showIf: (r) => r.by === 'ang' },
      { k: 's', label: 'طول ضلع (برای محیط و مساحت)', type: 'num', def: '4' },
    ],
    examples: [{ label: 'شش‌ضلعی', v: { by: 'n', n: '6' } }, { label: 'پنج‌ضلعی', v: { by: 'n', n: '5' } }, { label: 'زاویه ۱۴۰°', v: { by: 'ang', ang: '140' } }, { label: 'دوازده‌ضلعی', v: { by: 'n', n: '12' } }],
    run(v) {
      let n;
      if (v.str('by') === 'ang') { const ang = v.fr('ang'); if (ang.cmp(new Fr(60)) < 0 || ang.cmp(new Fr(180)) >= 0) throw new Err('زاویهٔ داخلی چندضلعی منتظم باید از ۶۰° تا کمتر از ۱۸۰° باشد.'); const nn = new Fr(360).div(new Fr(180).sub(ang)); if (!nn.isInt() || nn.n > 30n) throw new Err(`با این زاویه چندضلعی منتظم وجود ندارد (n = ${H(nn)} عدد طبیعی ≤ ۳۰ نیست).`); n = Number(nn.n); } else n = v.int('n', { min: 3, max: 30 });
      const sL = pos(v, 's', 1e5).num(), sum = (n - 2) * 180, each = new Fr(sum, n), ext = new Fr(360, n), diag = n * (n - 3) / 2, per = n * sL, ap = sL / (2 * Math.tan(Math.PI / n)), area = per * ap / 2;
      const cx = 160, cy = 140, rr = 100, vs = Array.from({ length: n }, (_, i) => polar(cx, cy, rr, 90 + i * 360 / n));
      let s = poly(vs, 'g-fa'); for (let j = 2; j < n - 1; j++) s += line(vs[0][0], vs[0][1], vs[j][0], vs[j][1], 'g-thin');
      s += MK.dot(cx, cy, 3);
      return R(big(`${PN[n] || n + '-ضلعی'} منتظم: هر زاویهٔ داخلی = ${H(each)}°`), svg(320, 280, s, `${n} ضلعی منتظم`),
        table([[m(`${n}`), m(`${sum}°`), m(`${H(each)}°`), m(`${H(ext)}°`), m(diag)]], ['تعداد ضلع', 'مجموع زاویه‌های داخلی', 'هر زاویهٔ داخلی', 'هر زاویهٔ خارجی', 'تعداد قطرها']),
        sec('فرمول‌ها', ol([`مجموع زاویه‌های داخلی = ${m(`(n − 2) × 180 = ${n - 2} × 180 = ${sum}`)}`, `هر زاویهٔ داخلی (منتظم) = ${m(`${sum} ÷ ${n} = ${H(each)}`)}`, `هر زاویهٔ خارجی = ${m(`360 ÷ ${n} = ${H(ext)}`)} و مجموع زاویه‌های خارجی همیشه ۳۶۰° است.`, `قطرها = ${m(`n(n − 3) ÷ 2 = ${n} × ${n - 3} ÷ 2 = ${diag}`)}`, `از هر رأس ${m(n - 3)} قطر می‌گذرد و چندضلعی با آن‌ها به ${m(n - 2)} مثلث تقسیم می‌شود.`])),
        sec(`محیط و مساحت (ضلع ${m(D(sL, 2))})`, table([[m(D(per, 3)), m(D(ap, 3)), m(D(area, 3))]], ['محیط', 'فاصلهٔ مرکز تا ضلع (آپوتم)', 'مساحت'])));
    },
  });

  /* ---------- ۳۹. تقارن و تبدیل‌های هندسی ---------- */
  const parsePts = (s) => {
    const parts = MK.norm(s).split(/[;؛]+/).map((x) => x.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 8) throw new Err('بین ۳ تا ۸ نقطه وارد کنید؛ هر نقطه به شکل x,y و نقطه‌ها با ؛ جدا شوند.');
    return parts.map((p, i) => { const xy = p.split(/[,\s]+/).filter(Boolean); if (xy.length !== 2) throw new Err(`نقطهٔ ${i + 1} باید به شکل x,y باشد.`); return xy.map((z) => MK.parseFr(z, `مختصات نقطهٔ ${i + 1}`)); });
  };
  const TLAB = { move: 'انتقال', rx: 'بازتاب نسبت به محور x', ry: 'بازتاب نسبت به محور y', yx: 'بازتاب نسبت به خط y = x', ymx: 'بازتاب نسبت به خط y = −x', pt: 'بازتاب نسبت به یک نقطه (مرکز)', r90: 'دوران ۹۰° پادساعت‌گرد حول مرکز', r180: 'دوران ۱۸۰° حول مرکز', r270: 'دوران ۹۰° ساعت‌گرد حول مرکز', dil: 'بزرگ‌نمایی (تجانس) حول مرکز' };
  MK.add('transform', {
    inputs: [
      { k: 'pts', label: 'رأس‌های شکل (x,y؛ x,y؛ …)', type: 'text', def: '1,1; 4,1; 2,3', hint: 'نقطه‌ها را با ؛ یا ; جدا کنید' },
      { k: 'tr', label: 'تبدیل', type: 'select', def: 'move', options: Object.keys(TLAB).map((k) => [k, TLAB[k]]) },
      { k: 'dx', label: 'جابه‌جایی افقی (dx)', type: 'num', def: '3', showIf: (r) => r.tr === 'move' }, { k: 'dy', label: 'جابه‌جایی عمودی (dy)', type: 'num', def: '2', showIf: (r) => r.tr === 'move' },
      { k: 'k', label: 'ضریب بزرگ‌نمایی k', type: 'num', def: '2', showIf: (r) => r.tr === 'dil' },
      { k: 'cx', label: 'x مرکز', type: 'num', def: '0', showIf: (r) => ['pt', 'r90', 'r180', 'r270', 'dil'].includes(r.tr) }, { k: 'cy', label: 'y مرکز', type: 'num', def: '0', showIf: (r) => ['pt', 'r90', 'r180', 'r270', 'dil'].includes(r.tr) },
    ],
    examples: [{ label: 'انتقال', v: { tr: 'move', dx: '3', dy: '2' } }, { label: 'بازتاب محور y', v: { tr: 'ry' } }, { label: 'دوران ۹۰°', v: { tr: 'r90', cx: '0', cy: '0' } }, { label: 'بزرگ‌نمایی ×۲', v: { tr: 'dil', k: '2', cx: '0', cy: '0' } }, { label: 'نسبت به y=x', v: { tr: 'yx' } }],
    run(v) {
      const P = parsePts(v.str('pts')), tr = v.str('tr'); const Z = new Fr(0);
      const cx = ['pt', 'r90', 'r180', 'r270', 'dil'].includes(tr) ? v.fr('cx') : Z, cy = ['pt', 'r90', 'r180', 'r270', 'dil'].includes(tr) ? v.fr('cy') : Z;
      const f = {
        move: ([x, y]) => [x.add(v.fr('dx')), y.add(v.fr('dy'))], rx: ([x, y]) => [x, y.neg()], ry: ([x, y]) => [x.neg(), y], yx: ([x, y]) => [y, x], ymx: ([x, y]) => [y.neg(), x.neg()],
        pt: ([x, y]) => [cx.add(cx).sub(x), cy.add(cy).sub(y)], r90: ([x, y]) => [cx.sub(y.sub(cy)), cy.add(x.sub(cx))], r180: ([x, y]) => [cx.add(cx).sub(x), cy.add(cy).sub(y)], r270: ([x, y]) => [cx.add(y.sub(cy)), cy.sub(x.sub(cx))],
        dil: ([x, y]) => { const k = v.fr('k'); return [cx.add(k.mul(x.sub(cx))), cy.add(k.mul(y.sub(cy)))]; },
      }[tr];
      const Q = P.map(f); const all = P.concat(Q), vals = all.flat().map((z) => z.num());
      if (vals.some((z) => Math.abs(z) > 1e4)) throw new Err('مختصات خیلی بزرگ می‌شود؛ ورودی‌ها را کوچک‌تر کنید.');
      const [xl, xh] = [Math.floor(Math.min(0, ...all.map((p) => p[0].num()))) - 1, Math.ceil(Math.max(0, ...all.map((p) => p[0].num()))) + 1], [yl, yh] = [Math.floor(Math.min(0, ...all.map((p) => p[1].num()))) - 1, Math.ceil(Math.max(0, ...all.map((p) => p[1].num()))) + 1];
      const Pl = MK.plane(xl, xh, yl, yh, 520, 400), { X, Y } = Pl; let s = Pl.g;
      if (tr === 'yx') s += line(X(xl), Y(xl), X(xh), Y(xh), 'g-thin'); if (tr === 'ymx') s += line(X(xl), Y(-xl), X(xh), Y(-xh), 'g-thin');
      s += poly(P.map((p) => [X(p[0].num()), Y(p[1].num())]), 'g-fa') + poly(Q.map((p) => [X(p[0].num()), Y(p[1].num())]), 'g-fb');
      const nm = (i) => String.fromCharCode(65 + i);
      P.forEach((p, i) => { s += txt(X(p[0].num()) - 10, Y(p[1].num()) - 7, nm(i), 'a'); }); Q.forEach((p, i) => { s += txt(X(p[0].num()) + 12, Y(p[1].num()) - 7, nm(i) + '′', 'b'); });
      if (['pt', 'r90', 'r180', 'r270', 'dil'].includes(tr)) s += MK.dot(X(cx.num()), Y(cy.num()), 4, 'g-dot-b');
      const rule = { move: '(x, y) ← (x + dx ، y + dy)', rx: '(x, y) ← (x ، −y)', ry: '(x, y) ← (−x ، y)', yx: '(x, y) ← (y ، x)', ymx: '(x, y) ← (−y ، −x)', pt: 'قرینه نسبت به مرکز: P′ = 2C − P', r90: '(x, y) ← (−y ، x) حول مبدأ', r180: '(x, y) ← (−x ، −y) حول مبدأ', r270: '(x, y) ← (y ، −x) حول مبدأ', dil: 'P′ = C + k(P − C)' }[tr];
      const kk = tr === 'dil' ? v.fr('k') : null;
      return R(big(TLAB[tr]), svg(Pl.W, Pl.H, s, 'شکل و تصویر آن'), table(P.map((p, i) => [nm(i), `(${H(p[0])}، ${H(p[1])})`, `${nm(i)}′`, `(${H(Q[i][0])}، ${H(Q[i][1])})`]), ['رأس', 'مختصات اولیه', 'تصویر', 'مختصات جدید']),
        sec('قاعده', note(m(rule))), tr === 'dil' ? note(`ضریب ${m(H(kk))}: طول‌ها ${m(H(kk.abs()))} برابر و مساحت ${m(H(kk.mul(kk)))} برابر می‌شود.`) : note('انتقال، بازتاب و دوران، شکل را همنهشت (هم‌اندازه) نگه می‌دارند؛ بزرگ‌نمایی شکل را متشابه می‌کند.'));
    },
  });

  /* ---------- ۴۰. حجم و مساحت جسم‌ها ---------- */
  const SL = {
    cube: ['مکعب', { p1: 'طول یال' }], cuboid: ['مکعب‌مستطیل', { p1: 'طول', p2: 'عرض', p3: 'ارتفاع' }], cyl: ['استوانه', { p1: 'شعاع قاعده', p2: 'ارتفاع' }], cone: ['مخروط', { p1: 'شعاع قاعده', p2: 'ارتفاع' }],
    pyr: ['هرم با قاعدهٔ مربع', { p1: 'ضلع قاعده', p2: 'ارتفاع هرم' }], sph: ['کره', { p1: 'شعاع' }], prism: ['منشور با قاعدهٔ مثلث قائم‌الزاویه', { p1: 'ضلع قائم اول', p2: 'ضلع قائم دوم', p3: 'ارتفاع منشور' }],
  };
  const needS = (sh, n) => Object.keys(SL[sh][1]).length >= n;
  const obl = (x, y, w, h, dx, dy) => poly([[x, y + h], [x + w, y + h], [x + w, y], [x, y]], 'g-fa') + poly([[x, y], [x + w, y], [x + w + dx, y - dy], [x + dx, y - dy]], 'g-fg') + poly([[x + w, y + h], [x + w + dx, y + h - dy], [x + w + dx, y - dy], [x + w, y]], 'g-fb');
  MK.add('solids', {
    inputs: [
      { k: 'sh', label: 'جسم', type: 'select', def: 'cuboid', options: Object.keys(SL).map((k) => [k, SL[k][0]]) },
      { k: 'p1', label: 'p1', type: 'num', def: '6' }, { k: 'p2', label: 'p2', type: 'num', def: '4', showIf: (r) => needS(r.sh, 2) }, { k: 'p3', label: 'p3', type: 'num', def: '5', showIf: (r) => needS(r.sh, 3) },
      { k: 'pi', label: 'عدد π', type: 'select', def: '3.14', options: [['3.14', 'π ≈ ۳٫۱۴'], ['22/7', 'π ≈ ۲۲/۷'], ['3', 'π ≈ ۳'], ['exact', 'نمادین (π)']] },
    ],
    examples: [{ label: 'مکعب ۵', v: { sh: 'cube', p1: '5' } }, { label: 'مکعب‌مستطیل', v: { sh: 'cuboid', p1: '6', p2: '4', p3: '5' } }, { label: 'استوانه', v: { sh: 'cyl', p1: '3', p2: '10', pi: '3.14' } }, { label: 'مخروط ۳،۴', v: { sh: 'cone', p1: '3', p2: '4', pi: 'exact' } }, { label: 'کره ۶', v: { sh: 'sph', p1: '6', pi: 'exact' } }, { label: 'هرم', v: { sh: 'pyr', p1: '6', p2: '4' } }, { label: 'منشور', v: { sh: 'prism', p1: '3', p2: '4', p3: '10' } }],
    run(v, ctx) {
      const sh = v.str('sh'); relabel(ctx, SL[sh][1]);
      const [p1, p2, p3] = ['p1', 'p2', 'p3'].map((k, i) => (i < Object.keys(SL[sh][1]).length ? pos(v, k, 1e5) : null)), pm = v.str('pi'), exact = pm === 'exact', pi = exact ? Math.PI : MK.parseFr(pm).num();
      const Pi = (k) => (exact ? `${H(k)}π ≈ ${D(k.num() * Math.PI, 3)}` : D(k.num() * pi, 3)), rows = []; let s = '', f = [];
      const one = new Fr(1), S = (f0) => m(f0);
      if (sh === 'cube') {
        const a = p1, V = a.mul(a).mul(a), T = new Fr(6).mul(a).mul(a); rows.push(['حجم', S(`a³ = ${H(a)}³ = ${H(V)}`)], ['مساحت کل', S(`6a² = 6 × ${H(a)}² = ${H(T)}`)], ['قطر مکعب', S(`a√3 ≈ ${D(a.num() * Math.sqrt(3), 3)}`)]);
        s = obl(60, 90, 110, 110, 55, 45); f = [`V = a³`, `S = 6a²`];
      } else if (sh === 'cuboid') {
        const V = p1.mul(p2).mul(p3), T = new Fr(2).mul(p1.mul(p2).add(p1.mul(p3)).add(p2.mul(p3))), L = new Fr(2).mul(p1.add(p2)).mul(p3);
        rows.push(['حجم', S(`l×w×h = ${H(p1)}×${H(p2)}×${H(p3)} = ${H(V)}`)], ['مساحت جانبی', S(`2(l+w)h = ${H(L)}`)], ['مساحت کل', S(`2(lw+lh+wh) = ${H(T)}`)], ['قطر', S(`√(l²+w²+h²) ≈ ${D(Math.sqrt(p1.num() ** 2 + p2.num() ** 2 + p3.num() ** 2), 3)}`)]);
        s = obl(50, 100, 130, 90, 60, 40); f = ['V = l × w × h', 'S = 2(lw + lh + wh)'];
      } else if (sh === 'cyl') {
        const r = p1, h = p2, V = r.mul(r).mul(h), Lk = new Fr(2).mul(r).mul(h), Tk = new Fr(2).mul(r).mul(r.add(h));
        rows.push(['حجم', S(`πr²h = π × ${H(r)}² × ${H(h)}`) + ' = ' + m(Pi(V))], ['مساحت جانبی', S(`2πrh`) + ' = ' + m(Pi(Lk))], ['مساحت کل', S(`2πr(r+h)`) + ' = ' + m(Pi(Tk))]);
        s = `<ellipse class="g-fa" cx="140" cy="190" rx="70" ry="22"/><rect x="70" y="60" width="140" height="130" style="fill:var(--accent-soft)"/>${line(70, 60, 70, 190)}${line(210, 60, 210, 190)}<ellipse class="g-fg" cx="140" cy="60" rx="70" ry="22"/>${line(140, 60, 210, 60, 'g-b')}${txt(178, 54, 'r', 'b')}${line(222, 60, 222, 190, 'g-thin')}${txt(236, 128, 'h', 'b')}`;
        f = ['V = πr²h', 'S = 2πr(r + h)'];
      } else if (sh === 'cone') {
        const r = p1, h = p2, l2 = r.mul(r).add(h.mul(h)), l = sqrtVal(l2), V = r.mul(r).mul(h).div(new Fr(3)), lat = exactSqrt(l2);
        rows.push(['ارتفاع مایل', S(`l = √(r²+h²) = √${H(l2)} = ${sqrtHtml(l2)}`) + (lat ? '' : ' ≈ ' + m(D(l, 3)))], ['حجم', S(`⅓πr²h`) + ' = ' + m(Pi(V))]);
        if (lat) rows.push(['مساحت جانبی', S('πrl') + ' = ' + m(Pi(r.mul(lat)))], ['مساحت کل', S('πr(r+l)') + ' = ' + m(Pi(r.mul(r.add(lat))))]);
        else rows.push(['مساحت جانبی', S(`πrl ≈ ${D(pi * r.num() * l, 3)}`)], ['مساحت کل', S(`πr(r+l) ≈ ${D(pi * r.num() * (r.num() + l), 3)}`)]);
        s = `<polygon class="g-fg" points="140,40 60,190 220,190"/><ellipse class="g-fa" cx="140" cy="190" rx="80" ry="24"/>${line(140, 40, 140, 190, 'g-thin')}${line(140, 190, 220, 190, 'g-b')}${txt(180, 184, 'r', 'b')}${txt(128, 120, 'h', 'b')}${txt(196, 100, 'l', 'b')}`;
        f = ['V = ⅓πr²h', 'S = πr(r + l) ,  l = √(r² + h²)'];
      } else if (sh === 'pyr') {
        const a = p1, h = p2, V = a.mul(a).mul(h).div(new Fr(3)), sl2 = h.mul(h).add(a.mul(a).div(new Fr(4))), sl = sqrtVal(sl2), lat = exactSqrt(sl2), Lt = lat ? new Fr(2).mul(a).mul(lat) : null;
        rows.push(['حجم', S(`⅓a²h = ⅓ × ${H(a)}² × ${H(h)} = ${H(V)}`)], ['ارتفاع وجه جانبی', S(`√(h² + (a/2)²) = ${sqrtHtml(sl2)}`) + (lat ? '' : ' ≈ ' + m(D(sl, 3)))],
          ['مساحت جانبی', S('۴ × ½ × a × ارتفاع وجه') + ' = ' + (Lt ? m(H(Lt)) : m('≈ ' + D(2 * a.num() * sl, 3)))], ['مساحت کل', Lt ? m(H(Lt.add(a.mul(a)))) : m('≈ ' + D(2 * a.num() * sl + a.num() ** 2, 3))]);
        s = `<polygon class="g-fa" points="40,190 190,190 240,160 90,160"/><polygon class="g-fg" points="40,190 190,190 140,40"/><polygon class="g-fb" points="190,190 240,160 140,40"/>${line(140, 40, 140, 175, 'g-thin')}${txt(128, 120, 'h', 'b')}`;
        f = ['V = ⅓ × (مساحت قاعده) × h'];
      } else if (sh === 'sph') {
        const r = p1, V = new Fr(4, 3).mul(r).mul(r).mul(r), T = new Fr(4).mul(r).mul(r);
        rows.push(['حجم', S(`⁴⁄₃πr³ = ⁴⁄₃ × π × ${H(r)}³`) + ' = ' + m(Pi(V))], ['مساحت سطح', S('4πr²') + ' = ' + m(Pi(T))]);
        s = `<circle class="g-fa" cx="140" cy="120" r="85"/><ellipse cx="140" cy="120" rx="85" ry="24" class="g-thin"/>${line(140, 120, 225, 120, 'g-b')}${txt(185, 112, 'r', 'b')}${MK.dot(140, 120, 3)}`;
        f = ['V = ⁴⁄₃πr³', 'S = 4πr²'];
      } else {
        const a = p1, b = p2, h = p3, B = a.mul(b).div(new Fr(2)), V = B.mul(h), c2 = a.mul(a).add(b.mul(b)), c = sqrtVal(c2), perim = exactSqrt(c2) ? a.add(b).add(exactSqrt(c2)) : null, Lt = perim ? perim.mul(h) : null;
        rows.push(['مساحت قاعده', S(`½ab = ½ × ${H(a)} × ${H(b)} = ${H(B)}`)], ['حجم', S(`مساحت قاعده × h = ${H(B)} × ${H(h)} = ${H(V)}`)], ['وتر قاعده', S(`√${H(c2)} = ${sqrtHtml(c2)}`)],
          ['مساحت جانبی', Lt ? S(`محیط قاعده × h = ${H(perim)} × ${H(h)} = ${H(Lt)}`) : S(`(a+b+c) × h ≈ ${D((a.num() + b.num() + c) * h.num(), 3)}`)], ['مساحت کل', Lt ? S(H(Lt.add(new Fr(2).mul(B)))) : S(`≈ ${D((a.num() + b.num() + c) * h.num() + 2 * B.num(), 3)}`)]);
        s = `${poly([[60, 180], [150, 180], [60, 110]], 'g-fa')}${poly([[100, 150], [190, 150], [100, 80]], 'g-fg')}${line(60, 180, 100, 150)}${line(150, 180, 190, 150)}${line(60, 110, 100, 80)}${line(60, 180, 150, 180)}${txt(105, 196, 'a', 'b')}${txt(46, 148, 'b', 'b')}${txt(88, 122, 'h', 'b')}`;
        f = ['V = (مساحت قاعده) × h', 'S = (محیط قاعده) × h + ۲ × (مساحت قاعده)'];
      }
      return R(big(SL[sh][0]), svg(280, 220, s, SL[sh][0]), table(rows, ['کمیت', 'محاسبه']), sec('فرمول‌ها', `<div class="m wrapok" style="direction:rtl">${f.map((x) => `<div>${x}</div>`).join('')}</div>`),
        note('واحد حجم، مکعبی است (مثلاً cm³) و واحد مساحت، مربعی (cm²).'));
    },
  });
})();
