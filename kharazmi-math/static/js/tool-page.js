/* بارگذاری ابزار در صفحهٔ ابزار */
(function () {
  'use strict';
  const root = document.getElementById('tool-root');
  if (!root || !window.MK) return;
  MK.mount(root, root.dataset.tool);
  const p = document.getElementById('printBtn');
  if (p) p.addEventListener('click', () => window.print());
})();
