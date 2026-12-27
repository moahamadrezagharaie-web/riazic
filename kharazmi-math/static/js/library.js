/* فیلتر و جست‌وجوی فهرست ابزارها */
(function () {
  'use strict';
  const cards = [...document.querySelectorAll('#cards .tcard')];
  const q = document.getElementById('q'), empty = document.getElementById('empty');
  const state = { grade: 0, cat: '', fav: false, q: '' };

  const fold = (s) => String(s).replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c))
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[‌ً-ٟ]/g, '').replace(/[.\s]+/g, '').toLowerCase();

  function apply() {
    const favs = window.MKFav ? window.MKFav.list() : [];
    let shown = 0;
    cards.forEach((c) => {
      const grades = c.dataset.grades.split(',').map(Number);
      const ok = (!state.grade || grades.includes(state.grade)) &&
        (!state.cat || c.dataset.cat === state.cat) &&
        (!state.fav || favs.includes(c.dataset.id)) &&
        (!state.q || fold(c.dataset.text).includes(state.q));
      c.hidden = !ok; if (ok) shown++;
    });
    empty.hidden = shown !== 0;
  }

  q.addEventListener('input', () => { state.q = fold(q.value); apply(); });
  document.getElementById('filters').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (b.dataset.grade !== undefined) {
      state.grade = +b.dataset.grade;
      document.querySelectorAll('[data-grade]').forEach((x) => x.classList.toggle('on', x === b));
    } else if (b.dataset.cat !== undefined) {
      state.cat = b.dataset.cat;
      document.querySelectorAll('[data-cat]').forEach((x) => { if (x.classList.contains('chip')) x.classList.toggle('on', x === b); });
      document.getElementById('favOnly').classList.remove('on'); state.fav = false;
    } else if (b.dataset.fav) {
      state.fav = !state.fav; b.classList.toggle('on', state.fav);
    }
    apply();
  });
  document.addEventListener('mk:fav', apply);

  const g = +new URLSearchParams(location.search).get('grade');
  if (g >= 1 && g <= 8) { const b = document.querySelector(`.chip[data-grade="${g}"]`); if (b) b.click(); }
})();
