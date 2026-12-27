/* رفتارهای مشترک همهٔ صفحه‌ها: منوی موبایل، تم، نوع رقم، علاقه‌مندی‌ها. */
(function () {
  'use strict';
  const root = document.documentElement;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* خصوصی */ } },
  };
  window.MKStore = store;

  /* منو */
  const burger = document.getElementById('burger'), nav = document.getElementById('nav');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); } });
  }

  /* تم */
  const THEME_COLOR = { paper: '#f6f1e7', snow: '#f3f5f9', ink: '#12151b', sea: '#e9f5f4' };
  function setTheme(t) {
    root.dataset.theme = t; store.set('mk.theme', t);
    document.querySelectorAll('[data-set-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setTheme === t)));
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = THEME_COLOR[t];
  }
  document.querySelectorAll('[data-set-theme]').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.setTheme)));
  setTheme(root.dataset.theme || 'paper');

  /* رقم فارسی / انگلیسی */
  const dt = document.getElementById('digitToggle');
  function paintDigits() { if (dt) dt.textContent = root.dataset.digits === 'en' ? '123' : '۱۲۳'; }
  if (dt) dt.addEventListener('click', () => {
    if (root.dataset.digits === 'en') { delete root.dataset.digits; store.set('mk.digits', 'fa'); }
    else { root.dataset.digits = 'en'; store.set('mk.digits', 'en'); }
    paintDigits();
  });
  paintDigits();

  /* علاقه‌مندی‌ها */
  const FAV = 'mk.fav';
  const favs = () => { try { return JSON.parse(store.get(FAV, '[]')); } catch (e) { return []; } };
  window.MKFav = {
    list: favs,
    toggle(id) { const l = favs(), i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); store.set(FAV, JSON.stringify(l)); return i < 0; },
  };
  function paintFavs() {
    const l = favs();
    document.querySelectorAll('[data-fav-id]').forEach((b) => b.classList.toggle('on', l.includes(b.dataset.favId)));
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fav-id]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    window.MKFav.toggle(b.dataset.favId); paintFavs();
    document.dispatchEvent(new CustomEvent('mk:fav'));
  });
  paintFavs();
})();
