/* هستهٔ ابزارها: کسر دقیق، قالب‌سازی HTML/SVG، و اجراکنندهٔ عمومی فرم‌ها.
   هر ابزار با MK.add(id, spec) ثبت می‌شود (فایل‌های tools_*.js). */
(function (global) {
  'use strict';
  const MK = (global.MK = { tools: {} });
  class Err extends Error {}
  MK.Err = Err;

  /* ---------- ارقام و متن ---------- */
  const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
  MK.norm = (s) => String(s == null ? '' : s)
    .replace(/[۰-۹]/g, (c) => FA.indexOf(c)).replace(/[٠-٩]/g, (c) => AR.indexOf(c))
    .replace(/٫/g, '.').replace(/٬/g, '').replace(/[−–—]/g, '-').replace(/،/g, ',')
    .replace(/÷/g, '/').replace(/[×·]/g, '*').trim();
  MK.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  MK.m = (s) => `<span class="m">${s}</span>`;
  MK.sup = (b, e) => `${b}<sup>${e}</sup>`;
  MK.minus = (s) => String(s).replace(/-/g, '−');
  MK.n = (x, dp = 2) => {                       // نمایش عدد اعشاری بدون نویز
    if (!isFinite(x)) return '—';
    let s = (+x.toFixed(dp)).toString();
    if (/e/.test(s)) s = x.toFixed(dp);
    if (s === '-0') s = '0';
    return s.replace('.', '٫').replace('-', '−');
  };
  MK.frac = (n, d) => `<span class="fr"><i>${n}</i><i>${d}</i></span>`;

  /* ---------- کسر دقیق با BigInt ---------- */
  const babs = (a) => (a < 0n ? -a : a);
  const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
  class Fr {
    constructor(n, d = 1n) {
      n = BigInt(n); d = BigInt(d);
      if (d === 0n) throw new Err('مخرج کسر نمی‌تواند صفر باشد.');
      if (d < 0n) { n = -n; d = -d; }
      const g = bgcd(n, d) || 1n;
      this.n = n / g; this.d = d / g;
    }
    add(o) { return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Fr(this.n * o.n, this.d * o.d); }
    div(o) { if (o.n === 0n) throw new Err('تقسیم بر صفر ممکن نیست.'); return new Fr(this.n * o.d, this.d * o.n); }
    neg() { return new Fr(-this.n, this.d); }
    abs() { return new Fr(babs(this.n), this.d); }
    pow(k) { let r = new Fr(1n); for (let i = 0; i < k; i++) r = r.mul(this); return r; }
    cmp(o) { const l = this.n * o.d, r = o.n * this.d; return l < r ? -1 : l > r ? 1 : 0; }
    eq(o) { return this.cmp(o) === 0; }
    isInt() { return this.d === 1n; }
    isZero() { return this.n === 0n; }
    sign() { return this.n < 0n ? -1 : this.n > 0n ? 1 : 0; }
    num() { return Number(this.n) / Number(this.d); }
    str() { return MK.minus(this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`); }
    html() {
      if (this.d === 1n) return MK.minus(String(this.n));
      return (this.n < 0n ? '−' : '') + MK.frac(String(babs(this.n)), String(this.d));
    }
  }
  MK.Fr = Fr;
  MK.fr = (n, d = 1) => new Fr(n, d);
  MK.bgcd = bgcd;
  MK.blcm = (a, b) => (a === 0n || b === 0n ? 0n : babs(a / bgcd(a, b) * b));

  MK.parseFr = (s, label = 'عدد') => {
    s = MK.norm(s).replace(/\s+/g, '');
    if (!s) throw new Err(`${label} را وارد کنید.`);
    if (s.length > 40) throw new Err(`${label} بیش از حد بزرگ است.`);
    let m;
    if ((m = s.match(/^([+-]?)(\d+)\/(\d+)$/))) return new Fr(BigInt(m[1] + m[2]), BigInt(m[3]));
    if ((m = s.match(/^([+-]?)(\d*)\.?(\d*)$/)) && (m[2] || m[3])) {
      const ip = m[2] || '0', fp = m[3] || '';
      return new Fr(BigInt(m[1] + ip + fp), 10n ** BigInt(fp.length));
    }
    throw new Err(`${label} معتبر نیست (مثال: 12 یا 3.5 یا 7/4).`);
  };
  MK.parseInt = (s, label = 'عدد', o = {}) => {
    const f = MK.parseFr(s, label);
    if (!f.isInt()) throw new Err(`${label} باید عدد صحیح باشد.`);
    const v = Number(f.n);
    if (o.min != null && v < o.min) throw new Err(`${label} باید حداقل ${o.min} باشد.`);
    if (o.max != null && v > o.max) throw new Err(`${label} باید حداکثر ${o.max} باشد.`);
    return v;
  };
  MK.parseList = (s, label = 'اعداد', o = {}) => {
    const parts = MK.norm(s).split(/[,\s;]+/).filter(Boolean);
    if (o.min && parts.length < o.min) throw new Err(`حداقل ${o.min} مقدار در ${label} وارد کنید.`);
    if (o.max && parts.length > o.max) throw new Err(`حداکثر ${o.max} مقدار در ${label} مجاز است.`);
    return parts.map((p) => MK.parseFr(p, label));
  };

  /* عدد مخلوط (فقط وقتی کسر غیرصحیح و غیرعدد صحیح باشد؛ وگرنه رشتهٔ خالی) */
  MK.mixed = (fr) => {
    const a = babs(fr.n);
    if (fr.d === 1n || a < fr.d) return '';
    return (fr.n < 0n ? '−' : '') + String(a / fr.d) + MK.frac(String(a % fr.d), String(fr.d));
  };

  /* گسترش اعشاری با تشخیص دورهٔ تکرار */
  MK.decimal = (fr, maxDigits = 24) => {
    const d = fr.d; let r = babs(fr.n) % d; const ip = babs(fr.n) / d;
    const digits = [], seen = new Map(); let rep = '';
    while (r !== 0n && digits.length < maxDigits) {
      const key = r.toString();
      if (seen.has(key)) { rep = digits.splice(seen.get(key)).join(''); break; }
      seen.set(key, digits.length); r *= 10n; digits.push(String(r / d)); r %= d;
    }
    return { neg: fr.n < 0n, int: String(ip), frac: digits.join(''), rep, cut: r !== 0n && !rep };
  };
  MK.decStr = (fr, maxDigits = 24) => {
    const x = MK.decimal(fr, maxDigits);
    let s = (x.neg ? '−' : '') + x.int;
    if (x.frac || x.rep) s += '٫' + x.frac + (x.rep ? `(${x.rep})` : '');
    return s + (x.cut ? '…' : '');
  };
  MK.roundFr = (fr, places) => {                 // گرد کردن «۵ به بالا» (دور از صفر)
    const sc = 10n ** BigInt(places), x = fr.mul(new Fr(sc));
    const q = (2n * babs(x.n) + x.d) / (2n * x.d);
    return new Fr(x.n < 0n ? -q : q, sc);
  };

  /* ---------- عدد و عوامل ---------- */
  MK.factor = (n) => {                           // n عدد طبیعی ≥ ۲ (تا 10^12)
    const f = []; let x = n;
    for (let p = 2; p * p <= x; p += p === 2 ? 1 : 2) { let e = 0; while (x % p === 0) { x /= p; e++; } if (e) f.push([p, e]); }
    if (x > 1) f.push([x, 1]);
    return f;
  };
  MK.factorHtml = (f) => f.map(([p, e]) => (e > 1 ? MK.sup(p, e) : String(p))).join(' × ');
  MK.divisors = (n) => {
    const s = [], l = [];
    for (let i = 1; i * i <= n; i++) if (n % i === 0) { s.push(i); if (i !== n / i) l.push(n / i); }
    return s.concat(l.reverse());
  };
  MK.isPrime = (n) => n > 1 && MK.factor(n).length === 1 && MK.factor(n)[0][1] === 1;
  MK.gcdN = (...a) => a.map(BigInt).reduce(bgcd);
  MK.lcmN = (...a) => a.map(BigInt).reduce(MK.blcm);

  /* ساده‌کردن رادیکال: n = k² × r */
  MK.sqrtSimp = (n) => {
    let k = 1, r = n;
    if (n > 1) MK.factor(n).forEach(([p, e]) => { const h = Math.floor(e / 2); k *= p ** h; r /= p ** (2 * h); });
    return { k, r };
  };
  MK.radHtml = (n) => {
    if (n === 0) return '0';
    const { k, r } = MK.sqrtSimp(n);
    if (r === 1) return String(k);
    return (k > 1 ? String(k) : '') + `<span class="rad">√<span class="ov">${r}</span></span>`;
  };

  const ONES = ['صفر', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه', 'ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
  const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
  const HUND = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
  const SCALE = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'];
  const below1000 = (n) => {
    const p = [], h = Math.floor(n / 100), r = n % 100;
    if (h) p.push(HUND[h]);
    if (r) { if (r < 20) p.push(ONES[r]); else { p.push(TENS[Math.floor(r / 10)]); if (r % 10) p.push(ONES[r % 10]); } }
    return p.join(' و ');
  };
  MK.words = (n) => {
    n = BigInt(n); if (n === 0n) return 'صفر';
    const neg = n < 0n; if (neg) n = -n;
    const parts = []; let i = 0;
    while (n > 0n) {
      if (i > 4) throw new Err('عدد برای خواندن با حروف خیلی بزرگ است.');
      const g = Number(n % 1000n);
      if (g) parts.unshift(below1000(g) + (SCALE[i] ? ' ' + SCALE[i] : ''));
      n /= 1000n; i++;
    }
    return (neg ? 'منفی ' : '') + parts.join(' و ');
  };

  /* ---------- قطعه‌های HTML ---------- */
  MK.ol = (items) => `<ol class="steps">${items.map((x) => `<li>${x}</li>`).join('')}</ol>`;
  MK.sec = (title, html) => `<div><h3>${title}</h3>${html}</div>`;
  MK.big = (s) => `<div class="res-big">${s}</div>`;
  MK.note = (s) => `<div class="note">${s}</div>`;
  MK.warn = (s) => `<div class="warn">${s}</div>`;
  MK.good = (s) => `<div class="ok-b">${s}</div>`;
  MK.res = (...parts) => `<div class="res">${parts.filter(Boolean).join('')}</div>`;
  MK.table = (rows, head) => `<div class="tbl-scroll"><table class="tbl-math">${head ? `<tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>` : ''}${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;

  /* ---------- SVG ---------- */
  MK.svg = (w, h, inner, label = 'شکل') => `<div class="svgbox"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${MK.esc(label)}" xmlns="http://www.w3.org/2000/svg">${inner}</svg></div>`;
  const r2 = (x) => Math.round(x * 100) / 100;
  MK.line = (x1, y1, x2, y2, cls = 'g-a') => `<line class="${cls}" x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}"/>`;
  MK.txt = (x, y, s, cls = '') => `<text class="g-t ${cls}" x="${r2(x)}" y="${r2(y)}">${s}</text>`;
  MK.dot = (x, y, r = 4, cls = 'g-dot-a') => `<circle class="${cls}" cx="${r2(x)}" cy="${r2(y)}" r="${r}"/>`;
  MK.poly = (pts, cls = 'g-fa') => `<polygon class="${cls}" points="${pts.map((p) => r2(p[0]) + ',' + r2(p[1])).join(' ')}"/>`;
  MK.path = (d, cls = 'g-a') => `<path class="${cls}" d="${d}"/>`;
  /* محور مختصات با شبکه؛ برمی‌گرداند {svg, X, Y} برای تبدیل مختصات */
  MK.plane = (xmin, xmax, ymin, ymax, W = 520, H = 400, pad = 28) => {
    const sx = (W - 2 * pad) / (xmax - xmin), sy = (H - 2 * pad) / (ymax - ymin), s = Math.min(sx, sy);
    const ox = (W - s * (xmax - xmin)) / 2, oy = (H - s * (ymax - ymin)) / 2;
    const X = (x) => ox + (x - xmin) * s, Y = (y) => H - oy - (y - ymin) * s;
    let g = '';
    const step = Math.max(1, Math.ceil(Math.max(xmax - xmin, ymax - ymin) / 14));
    for (let x = Math.ceil(xmin / step) * step; x <= xmax; x += step) {
      g += MK.line(X(x), Y(ymin), X(x), Y(ymax), 'g-grid');
      if (x !== 0) g += MK.txt(X(x), Y(0) + 14 > H - 4 ? H - 4 : Y(0) + 14, MK.n(x, 0), 'sm');
    }
    for (let y = Math.ceil(ymin / step) * step; y <= ymax; y += step) {
      g += MK.line(X(xmin), Y(y), X(xmax), Y(y), 'g-grid');
      if (y !== 0) g += `<text class="g-t sm" x="${r2(Math.min(Math.max(X(0) - 6, 14), W - 6))}" y="${r2(Y(y) + 4)}" style="text-anchor:end">${MK.n(y, 0)}</text>`;
    }
    if (xmin <= 0 && xmax >= 0) g += MK.line(X(0), Y(ymin), X(0), Y(ymax), 'g-axis');
    if (ymin <= 0 && ymax >= 0) g += MK.line(X(xmin), Y(0), X(xmax), Y(0), 'g-axis');
    return { g, X, Y, W, H, s };
  };

  /* ---------- ثبت و اجرای ابزار ---------- */
  MK.add = (id, spec) => { MK.tools[id] = spec; };

  class Vals {
    constructor(spec, raw) { this.spec = spec; this.raw = raw; }
    label(k) { const f = (this.spec.inputs || []).find((x) => x.k === k); return f ? f.label : k; }
    str(k) { return String(this.raw[k] == null ? '' : this.raw[k]); }
    int(k, o) { return MK.parseInt(this.str(k), this.label(k), o); }
    fr(k) { return MK.parseFr(this.str(k), this.label(k)); }
    num(k, o = {}) {                             // عدد اعشاری جاوااسکریپتی
      const v = MK.parseFr(this.str(k), this.label(k)).num();
      if (o.min != null && v < o.min) throw new Err(`${this.label(k)} باید حداقل ${o.min} باشد.`);
      if (o.max != null && v > o.max) throw new Err(`${this.label(k)} باید حداکثر ${o.max} باشد.`);
      return v;
    }
    pos(k, max = 1e6) { const v = this.num(k); if (!(v > 0)) throw new Err(`${this.label(k)} باید بزرگ‌تر از صفر باشد.`); if (v > max) throw new Err(`${this.label(k)} خیلی بزرگ است.`); return v; }
    list(k, o) { return MK.parseList(this.str(k), this.label(k), o); }
  }

  const fieldHTML = (f) => {
    const id = 'f_' + f.k;
    let ctrl;
    if (f.type === 'select') {
      ctrl = `<select id="${id}" name="${f.k}">${f.options.map((o) => `<option value="${MK.esc(o[0])}"${String(o[0]) === String(f.def) ? ' selected' : ''}>${MK.esc(o[1])}</option>`).join('')}</select>`;
    } else if (f.type === 'range') {
      ctrl = `<input id="${id}" name="${f.k}" type="range" min="${f.min}" max="${f.max}" step="${f.step || 1}" value="${f.def}"><output class="m" for="${id}">${f.def}</output>`;
    } else {
      ctrl = `<input id="${id}" name="${f.k}" type="text" inputmode="${f.type === 'text' ? 'text' : 'decimal'}" dir="ltr" autocomplete="off" spellcheck="false" value="${MK.esc(f.def == null ? '' : f.def)}"${f.ph ? ` placeholder="${MK.esc(f.ph)}"` : ''}>`;
    }
    return `<label class="field" data-k="${f.k}"><span>${MK.esc(f.label)}</span>${ctrl}${f.hint ? `<small class="muted">${MK.esc(f.hint)}</small>` : ''}</label>`;
  };

  MK.mount = (root, id) => {
    const spec = MK.tools[id];
    if (!spec) { root.innerHTML = '<p class="out-err">این ابزار پیدا نشد.</p>'; return; }
    root.innerHTML = '<div class="tool-in"><h2>ورودی‌ها</h2><form class="tin" novalidate></form><div class="examples"></div></div>' +
      '<div class="tool-out"><h2>نتیجه</h2><div class="out" aria-live="polite"></div></div>';
    const form = root.querySelector('form'), out = root.querySelector('.out'), exBox = root.querySelector('.examples');
    form.addEventListener('submit', (e) => e.preventDefault());
    const ctx = { root, form, out, spec, id };
    ctx.raw = () => {
      const o = {};
      (spec.inputs || []).forEach((f) => {
        const el = form.elements[f.k];
        o[f.k] = el ? el.value : '';
      });
      return o;
    };
    ctx.set = (k, v) => { const el = form.elements[k]; if (el) { el.value = v; const o = el.nextElementSibling; if (o && o.tagName === 'OUTPUT') o.textContent = v; } };
    ctx.show = (html) => { out.innerHTML = html; };
    ctx.err = (msg) => { out.innerHTML = `<div class="out-err" role="alert">${MK.esc(msg)}</div>`; };

    ctx.run = () => {
      const raw = ctx.raw();
      (spec.inputs || []).forEach((f) => {
        const lab = form.querySelector(`[data-k="${f.k}"]`);
        if (lab && f.showIf) lab.hidden = !f.showIf(raw);
      });
      try {
        const res = spec.run(new Vals(spec, raw), ctx);
        if (res != null) out.innerHTML = res;
        if (spec.after) spec.after(out, new Vals(spec, raw), ctx);
      } catch (e) {
        if (e instanceof Err) ctx.err(e.message);
        else { console.error(e); ctx.err('خطای غیرمنتظره؛ ورودی‌ها را بررسی کنید.'); }
      }
    };

    if (spec.render) { spec.render(ctx); return ctx; }

    form.innerHTML = spec.inputs.map(fieldHTML).join('');
    let t;
    form.addEventListener('input', (e) => {
      if (e.target.type === 'range') { const o = e.target.nextElementSibling; if (o) o.textContent = e.target.value; }
      clearTimeout(t); t = setTimeout(ctx.run, 90);
    });
    form.addEventListener('change', ctx.run);
    if (spec.setup) spec.setup(ctx);
    (spec.examples || []).forEach((ex, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = ex.label || `مثال ${i + 1}`;
      b.addEventListener('click', () => { Object.keys(ex.v).forEach((k) => ctx.set(k, ex.v[k])); ctx.run(); });
      exBox.appendChild(b);
    });
    ctx.run();
    return ctx;
  };
})(typeof window !== 'undefined' ? window : globalThis);
