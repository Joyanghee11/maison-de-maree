/* =============================================================================
   IUA → 딥스퀘어 — 장소 협조 제안서 인터랙션
   스크롤 reveal · 카운트업 · 발신/연락처 편집 저장 · 히어로 수중 아트 · 인쇄.
   art.js 를 재사용한다.
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LS = 'mdq:contact:v1';
  const store = {
    read() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } },
    write(v) { try { localStorage.setItem(LS, JSON.stringify(v)); } catch {} },
  };

  function onReveal(el, fn, ratio) {
    if (!el) return;
    if (reduce) { fn(); return; }
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => { if (e.isIntersecting) { fn(); io.disconnect(); } });
    }, { threshold: ratio || 0.2 });
    io.observe(el);
  }

  /* 커버 수중 아트 */
  function cover() {
    const w = $('.mdq-cover__art');
    if (w && typeof mdmArt === 'function') w.innerHTML = mdmArt({ id: 'qcover', scene: 'rays', ratio: 'wide', title: '', photographer: '', location: '' });
    const m = $('#mdq-bg-art');
    if (m && typeof mdmArt === 'function') m.innerHTML = mdmArt({ id: 'qbg', scene: 'cave', ratio: 'square', title: '', photographer: '', location: '' });
  }

  /* reveal */
  function reveals() { $$('.mdq-reveal').forEach((el) => onReveal(el, () => el.classList.add('is-in'), 0.12)); }

  /* 카운트업 */
  function counters() {
    $$('[data-count]').forEach((el) => {
      const target = parseFloat(el.dataset.count);
      onReveal(el, () => {
        if (reduce) { el.childNodes[0].nodeValue = target; return; }
        const dur = 1300, t0 = performance.now();
        const tick = (t) => { const p = Math.min(1, (t - t0) / dur); el.childNodes[0].nodeValue = Math.round(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
        el.childNodes[0].nodeValue = '0';
        requestAnimationFrame(tick);
      });
    });
  }

  /* 발신/연락처 편집 저장 */
  function contact() {
    const data = store.read();
    $$('[data-pf]').forEach((inp) => {
      if (data[inp.dataset.pf] != null) inp.value = data[inp.dataset.pf];
      inp.addEventListener('input', () => { data[inp.dataset.pf] = inp.value; store.write(data); });
    });
  }

  function bind() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-print]')) { window.print(); return; }
      const g = e.target.closest('[data-goto]');
      if (g) { const t = $('#' + g.dataset.goto); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
    });
  }

  document.addEventListener('DOMContentLoaded', () => { cover(); reveals(); counters(); contact(); bind(); });
})();
