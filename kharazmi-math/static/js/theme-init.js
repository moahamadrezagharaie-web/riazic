/* قبل از رسم صفحه اجرا می‌شود تا هنگام بارگذاری، تم و نوع رقم‌ها «چشمک» نزند. */
(function () {
  try {
    var t = localStorage.getItem('mk.theme');
    if (t && /^(paper|snow|ink|sea)$/.test(t)) document.documentElement.dataset.theme = t;
    if (localStorage.getItem('mk.digits') === 'en') document.documentElement.dataset.digits = 'en';
  } catch (e) { /* حالت خصوصی مرورگر */ }
})();
