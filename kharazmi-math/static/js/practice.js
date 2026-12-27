/* آزمون تصادفی هر پایه؛ سؤال‌ها همه با کسر دقیق (MK.Fr) تصحیح می‌شوند. */
(function () {
  'use strict';
  const { Fr } = MK;
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[ri(0, arr.length - 1)];
  const sgn = (n) => (n < 0 ? `(${MK.minus(n)})` : String(n));
  const Q = (q, a, hint) => ({ q, a: a instanceof Fr ? a : new Fr(a), hint: hint || '' });

  const G = {
    1: [
      () => { const a = ri(1, 12), b = ri(1, 20 - a); return Q(`${a} + ${b} = ؟`, a + b); },
      () => { const a = ri(5, 20), b = ri(1, a); return Q(`${a} − ${b} = ؟`, a - b); },
      () => { const a = ri(1, 9); return Q(`${a} + ؟ = 10`, 10 - a, 'مکمل ۱۰'); },
      () => { const a = ri(2, 9); return Q(`بعد از ${a * 2}، عدد زوج بعدی کدام است؟`, a * 2 + 2); },
    ],
    2: [
      () => { const a = ri(10, 60), b = ri(10, 99 - a); return Q(`${a} + ${b} = ؟`, a + b); },
      () => { const a = ri(30, 99), b = ri(10, a); return Q(`${a} − ${b} = ؟`, a - b); },
      () => { const a = ri(2, 5), b = ri(1, 10); return Q(`${a} × ${b} = ؟`, a * b); },
      () => { const a = ri(2, 9), b = ri(1, 9); return Q(`مجموع ارزش رقم‌ها: ${a}0 + ${b} = ؟`, a * 10 + b); },
    ],
    3: [
      () => { const a = ri(2, 9), b = ri(2, 10); return Q(`${a} × ${b} = ؟`, a * b); },
      () => { const a = ri(2, 9), b = ri(2, 10); return Q(`${a * b} ÷ ${a} = ؟`, b); },
      () => { const a = ri(120, 600), b = ri(120, 390); return Q(`${a} + ${b} = ؟`, a + b); },
      () => { const a = ri(500, 999), b = ri(100, 499); return Q(`${a} − ${b} = ؟`, a - b); },
    ],
    4: [
      () => { const a = ri(12, 99), b = ri(2, 9); return Q(`${a} × ${b} = ؟`, a * b); },
      () => { const b = ri(3, 9), q = ri(11, 99); return Q(`${b * q} ÷ ${b} = ؟`, q); },
      () => { const a = ri(1000, 9999); return Q(`${a} را تا نزدیک‌ترین صدگان گرد کنید.`, Math.round(a / 100) * 100); },
      () => { const a = ri(2, 6), b = ri(2, 6), c = ri(2, 9); return Q(`${a} × ${b} + ${c} = ؟`, a * b + c); },
    ],
    5: [
      () => { const g = ri(2, 9), a = ri(2, 6), b = ri(2, 6); return Q(`ب.م.م ${g * a} و ${g * b} کدام است؟`, Number(MK.gcdN(g * a, g * b))); },
      () => { const a = ri(2, 9), b = ri(2, 9); return Q(`ک.م.م ${a} و ${b} کدام است؟`, Number(MK.lcmN(a, b))); },
      () => { const d = pick([3, 4, 5, 6, 8]), a = ri(1, d - 1), b = ri(1, d - 1); return Q(`${a}/${d} + ${b}/${d} = ؟ (به صورت کسر ساده یا عدد)`, new Fr(a + b, d), 'مثلاً 3/4'); },
      () => { const a = ri(11, 99) / 10, b = ri(11, 99) / 10; return Q(`${a} + ${b} = ؟`, MK.parseFr(String((a + b).toFixed(1)))); },
    ],
    6: [
      () => { const a = ri(1, 5), b = ri(2, 7), c = ri(1, 5), d = ri(2, 7); return Q(`${a}/${b} + ${c}/${d} = ؟ (کسر ساده)`, new Fr(a, b).add(new Fr(c, d)), 'مثلاً 7/12'); },
      () => { const p = pick([10, 20, 25, 50, 15]), x = pick([40, 80, 120, 200, 360]); return Q(`${p}٪ از ${x} چقدر است؟`, new Fr(p * x, 100)); },
      () => { const a = ri(-15, 15), b = ri(-15, 15); return Q(`${sgn(a)} + ${sgn(b)} = ؟`, a + b); },
      () => { const a = ri(2, 6), b = ri(2, 6), c = ri(2, 7), d = ri(2, 7); return Q(`${a}/${b} × ${c}/${d} = ؟ (کسر ساده)`, new Fr(a * c, b * d)); },
    ],
    7: [
      () => { const a = ri(-12, 12), b = ri(-12, 12) || 3; return Q(`${sgn(a)} × ${sgn(b)} = ؟`, a * b); },
      () => { const x = ri(-9, 12), a = ri(2, 9), b = ri(1, 20); return Q(`${a}x + ${b} = ${a * x + b}  ⇒  x = ؟`, x); },
      () => { const x = pick([60, 80, 150, 250]), p = pick([10, 20, 30, 40]); return Q(`قیمتی ${x} است. با ${p}٪ افزایش چند می‌شود؟`, new Fr(x * (100 + p), 100)); },
      () => { const k = ri(2, 6), a = ri(2, 8), b = ri(2, 8); return Q(`${a} : ${b} = ${a * k} : x  ⇒  x = ؟`, b * k); },
    ],
    8: [
      () => { const a = ri(3, 9), b = ri(-9, 9), c = ri(1, a - 1), x = ri(-6, 8); return Q(`${a}x + ${sgn(b)} = ${c}x + ${sgn(a * x + b - c * x)}  ⇒  x = ؟`, x); },
      () => { const a = ri(2, 15), p = ri(2, 4), q = ri(1, 3); return Q(`√${a * a} + ${p}² − ${q}³ = ؟`, a + p * p - q ** 3); },
      () => { const t = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25]]); return Q(`در مثلث قائم‌الزاویه دو ضلع ${t[0]} و ${t[1]} هستند. وتر چند است؟`, t[2]); },
      () => { const x = ri(1, 9), y = ri(1, 9), a1 = ri(1, 4), b1 = ri(1, 4); return Q(`x + y = ${x + y} و x − y = ${x - y}  ⇒  x = ؟`, x); },
      () => { const n = ri(5, 12); return Q(`مجموع زاویه‌های داخلی یک ${n}ضلعی چند درجه است؟`, (n - 2) * 180); },
      () => { const a = ri(2, 12), b = ri(2, 12); return Q(`(x + ${a})(x + ${b}) = x² + ?x + ${a * b}  ⇒  ? = ؟`, a + b); },
    ],
  };
  function generate(grade, count) {
    const pool = G[grade] || G[8], out = [], seen = new Set();
    let guard = 0;
    while (out.length < count && guard++ < 400) {
      const q = pool[out.length % pool.length]();
      if (!seen.has(q.q) || guard > 300) { seen.add(q.q); out.push(q); }
    }
    return out;
  }
  window.MKPractice = { generate, G };

  /* ---------- رابط ---------- */
  const $ = (id) => document.getElementById(id);
  if (!$('practice')) return;
  const store = window.MKStore || { get: (k, d) => d, set() {} };
  let qs = [], idx = 0, wrong = [], t0 = 0, timer = null, locked = false, grade = 1;

  const key = (g) => 'mk.best.g' + g;
  const fmtT = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const showBest = () => {
    const g = +$('pGrade').value; let b = null;
    try { b = JSON.parse(store.get(key(g), 'null')); } catch (e) { /* ندارد */ }
    $('pBest').textContent = b ? `بهترین رکورد پایهٔ ${g}: ${b.score} از ${b.count} در ${fmtT(b.time)}` : 'هنوز رکوردی ثبت نشده است.';
  };
  $('pGrade').addEventListener('change', showBest); showBest();

  function show(id) { ['setup', 'run', 'result'].forEach((x) => { $(x).hidden = x !== id; }); }
  function ask() {
    if (idx >= qs.length) return finish();
    $('pNo').textContent = `سؤال ${idx + 1} از ${qs.length}`;
    $('pBar').style.width = (idx / qs.length * 100) + '%';
    $('pQ').textContent = qs[idx].q; $('pAns').value = ''; $('pFeedback').textContent = ''; $('pFeedback').className = 'feedback';
    locked = false; $('pAns').focus();
  }
  function start() {
    grade = +$('pGrade').value; qs = generate(grade, +$('pCount').value); idx = 0; wrong = []; t0 = Date.now();
    show('run'); clearInterval(timer);
    timer = setInterval(() => { $('pTime').textContent = fmtT(Math.floor((Date.now() - t0) / 1000)); }, 500);
    $('pTime').textContent = '00:00'; ask();
  }
  $('pStart').addEventListener('click', start);
  $('pAgain').addEventListener('click', () => { show('setup'); showBest(); });
  $('pForm').addEventListener('submit', (e) => {
    e.preventDefault(); if (locked) return;
    const raw = $('pAns').value; if (!raw.trim()) return;
    let ok = false;
    try { ok = MK.parseFr(raw).eq(qs[idx].a); } catch (er) { ok = false; }
    locked = true;
    const fb = $('pFeedback');
    if (ok) { fb.className = 'feedback ok'; fb.textContent = 'درست است ✓'; } else {
      wrong.push(idx); fb.className = 'feedback bad'; fb.textContent = `نادرست؛ پاسخ درست: ${qs[idx].a.str()}${qs[idx].hint ? ' (' + qs[idx].hint + ')' : ''}`;
    }
    qs[idx].ok = ok; qs[idx].given = raw;
    setTimeout(() => { idx++; ask(); }, ok ? 650 : 1700);
  });
  function finish() {
    clearInterval(timer);
    const secs = Math.floor((Date.now() - t0) / 1000), score = qs.filter((q) => q.ok).length;
    let best = null; try { best = JSON.parse(store.get(key(grade), 'null')); } catch (e) { /* ندارد */ }
    const better = !best || score > best.score || (score === best.score && secs < best.time);
    if (better) store.set(key(grade), JSON.stringify({ score, count: qs.length, time: secs }));
    $('rTitle').textContent = score === qs.length ? 'عالی! همه درست بود 🎉' : score >= qs.length * 0.7 ? 'آفرین!' : 'ادامه بده، پیشرفت می‌کنی';
    $('rSummary').textContent = `${score} پاسخ درست از ${qs.length} سؤال در ${fmtT(secs)}${better ? ' — رکورد جدید!' : ''}`;
    $('rList').innerHTML = qs.map((q) => `<div class="${q.ok ? 'good' : 'bad'}"><span dir="auto">${MK.esc(q.q)}</span> — ${q.ok ? 'درست' : `پاسخ شما: ${MK.esc(q.given || '—')} · پاسخ درست: ${MK.esc(q.a.str())}`}</div>`).join('');
    show('result');
  }
})();
