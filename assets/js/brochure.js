/* =============================================================================
   MAISON DE MARÉE × PSA — Brochure Interactions
   스크롤 reveal · 카운터 · 3단계 로드맵 탭 · 선순환 사이클 · 차트 애니메이션 · 갤러리 티저.
   data.js / art.js 를 재사용한다.
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 한 번만 실행되는 reveal 옵저버 */
  function onReveal(el, fn, ratio) {
    if (!el) return;
    if (reduce) { fn(); return; }
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => { if (e.isIntersecting) { fn(); io.disconnect(); } });
    }, { threshold: ratio || 0.25 });
    io.observe(el);
  }

  /* =========================================================================
     1) 커버 아트
     ====================================================================== */
  function cover() {
    const wrap = $('.mdb-cover__art');
    if (wrap && typeof mdmArt === 'function') {
      wrap.innerHTML = mdmArt({ id: 'cover', scene: 'rays', ratio: 'wide', title: '', photographer: '', location: '' });
    }
  }

  /* =========================================================================
     2) 일반 reveal + stagger
     ====================================================================== */
  function reveals() {
    $$('.mdb-reveal').forEach((el) => onReveal(el, () => el.classList.add('is-in'), 0.15));
  }

  /* =========================================================================
     3) 카운터
     ====================================================================== */
  function counters() {
    $$('[data-count]').forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      onReveal(el, () => {
        if (reduce) { el.firstChild ? (el.childNodes[0].nodeValue = target) : (el.textContent = target + suffix); return; }
        const dur = 1400, t0 = performance.now();
        const tick = (t) => {
          const p = Math.min(1, (t - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const v = Math.round(target * eased);
          el.childNodes[0].nodeValue = v;
          if (p < 1) requestAnimationFrame(tick);
        };
        // 숫자 텍스트노드 + small(suffix) 구조 유지
        if (!el.childNodes.length) el.textContent = '0';
        el.childNodes[0].nodeValue = '0';
        requestAnimationFrame(tick);
      });
    });
  }

  /* =========================================================================
     4) 문제 — 가치 격차 바
     ====================================================================== */
  function gapBars() {
    $$('.mdb-bar').forEach((bar) => {
      const fill = $('.mdb-bar__fill', bar);
      const val = $('.mdb-bar__val', bar);
      const target = parseFloat(bar.dataset.value);
      onReveal(bar, () => {
        fill.style.width = target + '%';
        if (val && !reduce) {
          const dur = 1200, t0 = performance.now();
          const tick = (t) => { const p = Math.min(1, (t - t0) / dur); val.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
          requestAnimationFrame(tick);
        } else if (val) { val.textContent = target; }
      });
    });
  }

  /* =========================================================================
     5) 로드맵 — 탭 전환 + 패널 아트 + 진행선
     ====================================================================== */
  function roadmap() {
    const tabs = $$('.mdb-phasetab');
    const panels = $$('.mdb-panel');
    const fill = $('.mdb-phaseline__fill');
    // 패널 미디어 아트 주입 + 번호 오버레이(아트 주입 후 부착)
    $$('.mdb-panel__media').forEach((m) => {
      if (m.dataset.scene && typeof mdmArt === 'function') {
        m.innerHTML = mdmArt({ id: 'p' + m.dataset.scene, scene: m.dataset.scene, ratio: 'wide', title: '', photographer: '', location: '' });
      }
      if (m.dataset.no) {
        const no = document.createElement('span'); no.className = 'mdb-panel__no'; no.textContent = m.dataset.no; no.setAttribute('aria-hidden', 'true');
        m.appendChild(no);
      }
    });
    function activate(i) {
      tabs.forEach((t, k) => { t.classList.toggle('is-active', k === i); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      panels.forEach((p, k) => p.classList.toggle('is-active', k === i));
      if (fill) fill.style.width = ((i + 1) / tabs.length * 100) + '%';
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activate(i));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); tabs[(i + 1) % tabs.length].focus(); tabs[(i + 1) % tabs.length].click(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); tabs[(i - 1 + tabs.length) % tabs.length].focus(); tabs[(i - 1 + tabs.length) % tabs.length].click(); }
      });
    });
    activate(0);
  }

  /* =========================================================================
     6) 선순환 사이클 다이어그램
     ====================================================================== */
  const CYCLE = [
    { idx: '01', t: '창작', d: '다이빙 직업인이 현장에서 길어 올린 전문 촬영. 모든 가치의 출발점이 된다.' },
    { idx: '02', t: '전시', d: '메종드마레 온라인 갤러리에 양질의 작품을 게시해 세상에 내보인다.' },
    { idx: '03', t: '평가', d: '일정 기간 대중의 시선과 좋아요가 쌓이며 작품이 자연스럽게 평가받는다.' },
    { idx: '04', t: '가치 인정', d: '높은 평가를 받은 작품은 전문성과 가치를 비로소 인정받는다.' },
    { idx: '05', t: '보상', d: '콘테스트 수상·오리지널 카피 판매·오프라인 바잉으로 가치가 작가에게 돌아온다.' },
    { idx: '06', t: '교육·순환', d: '전문가의 지식이 교육으로 이어져 새 창작자를 길러내고, 다시 창작으로 순환한다.' },
  ];
  function cycle() {
    const host = $('#mdb-cycle-svg');
    const stepEl = $('.mdb-cycle__step');
    const descEl = $('.mdb-cycle__desc');
    const dotsEl = $('.mdb-cycle__dots');
    if (!host) return;
    const C = 360, cx = 180, cy = 180, R = 122, nodeR = 34;
    const pos = CYCLE.map((_, i) => {
      const a = (-90 + i * (360 / CYCLE.length)) * Math.PI / 180;
      return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
    });
    // 화살표(시계방향) — 노드 사이 호의 중간점
    let arrows = '';
    for (let i = 0; i < CYCLE.length; i++) {
      const a0 = -90 + i * 60, a1 = -90 + (i + 1) * 60;
      const am = (a0 + a1) / 2 * Math.PI / 180;
      const ax = cx + R * Math.cos(am), ay = cy + R * Math.sin(am);
      const tang = am + Math.PI / 2; // 접선(시계방향)
      const s = 7;
      const p1x = ax + s * Math.cos(tang), p1y = ay + s * Math.sin(tang);
      const p2x = ax - s * Math.cos(tang) + s * Math.cos(am), p2y = ay - s * Math.sin(tang) + s * Math.sin(am);
      const p3x = ax - s * Math.cos(tang) - s * Math.cos(am), p3y = ay - s * Math.sin(tang) - s * Math.sin(am);
      arrows += `<polygon points="${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)} ${p3x.toFixed(1)},${p3y.toFixed(1)}" style="fill: var(--mdm-foam)" opacity="0.55"/>`;
    }
    let nodes = '';
    CYCLE.forEach((n, i) => {
      nodes += `<g class="mdb-cycle__node" data-i="${i}" role="button" tabindex="0" aria-label="${n.idx} ${n.t}">
        <circle cx="${pos[i].x.toFixed(1)}" cy="${pos[i].y.toFixed(1)}" r="${nodeR}" style="fill: color-mix(in srgb, var(--mdm-abyss) 88%, transparent); stroke: color-mix(in srgb, var(--mdm-foam) 35%, transparent); stroke-width:1.5"/>
        <text class="mdb-cycle__idx" x="${pos[i].x.toFixed(1)}" y="${(pos[i].y - 6).toFixed(1)}" text-anchor="middle">${n.idx}</text>
        <text x="${pos[i].x.toFixed(1)}" y="${(pos[i].y + 12).toFixed(1)}" text-anchor="middle">${n.t}</text>
      </g>`;
    });
    host.innerHTML = `<svg viewBox="0 0 ${C} ${C}" class="mdb-cycle__svg" role="img" aria-label="수중사진 문화 선순환 다이어그램">
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="color-mix(in srgb, var(--mdm-foam) 22%, transparent)" stroke-width="1" stroke-dasharray="3 5"/>
      ${arrows}
      <text class="mdb-cycle__center" x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="15" opacity="0.9">선순환</text>
      <text class="mdb-cycle__center" x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="11" style="fill: var(--mdm-foam)">The Cycle</text>
      ${nodes}
    </svg>`;
    // dots
    dotsEl.innerHTML = CYCLE.map((_, i) => `<button class="mdb-cycle__dot" data-i="${i}" aria-label="${i + 1}단계 보기"></button>`).join('');
    let active = 0, timer = null;
    function set(i) {
      active = i;
      $$('.mdb-cycle__node', host).forEach((g, k) => g.classList.toggle('is-active', k === i));
      $$('.mdb-cycle__dot', dotsEl).forEach((d, k) => d.classList.toggle('is-active', k === i));
      stepEl.textContent = CYCLE[i].idx + '. ' + CYCLE[i].t;
      descEl.textContent = CYCLE[i].d;
    }
    function stopAuto() { if (timer) { clearInterval(timer); timer = null; } }
    $$('.mdb-cycle__node', host).forEach((g, i) => {
      g.addEventListener('mouseenter', () => { stopAuto(); set(i); });
      g.addEventListener('click', () => { stopAuto(); set(i); });
      g.addEventListener('focus', () => { stopAuto(); set(i); });
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(i); } });
    });
    $$('.mdb-cycle__dot', dotsEl).forEach((d, i) => d.addEventListener('click', () => { stopAuto(); set(i); }));
    set(0);
    // 보일 때 자동 순환
    if (!reduce) onReveal(host, () => { timer = setInterval(() => set((active + 1) % CYCLE.length), 2600); }, 0.4);
  }

  /* =========================================================================
     7) 차트 — 가치 성장 라인 / 수익 도넛 / 커뮤니티 성장
     ====================================================================== */
  const LINE = [
    { x: '현재', y: 34 }, { x: '1단계', y: 58 }, { x: '2단계', y: 80 }, { x: '3단계', y: 95 },
  ];
  function chartLine() {
    const card = $('[data-chart="line"]');
    if (!card) return;
    const W = 520, H = 240, pad = { l: 34, r: 24, t: 24, b: 34 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const X = (i) => pad.l + (i / (LINE.length - 1)) * iw;
    const Y = (v) => pad.t + (1 - v / 100) * ih;
    const pts = LINE.map((p, i) => [X(i), Y(p.y)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = `M${pts[0][0].toFixed(1)} ${(H - pad.b).toFixed(1)} ` + pts.map((p) => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ` L${pts[pts.length - 1][0].toFixed(1)} ${(H - pad.b).toFixed(1)} Z`;
    let grid = '';
    [0, 25, 50, 75, 100].forEach((g) => { const y = Y(g); grid += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${W - pad.r}" y2="${y.toFixed(1)}" stroke="var(--mdm-line)" stroke-width="1"/>`; });
    let dots = '', labels = '';
    LINE.forEach((p, i) => {
      dots += `<circle class="mdb-line__dot" cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="5"/>`;
      labels += `<text class="mdb-line__lbl" x="${X(i).toFixed(1)}" y="${(H - pad.b + 18).toFixed(1)}" text-anchor="middle">${p.x}</text>`;
      labels += `<text class="mdb-line__val" x="${X(i).toFixed(1)}" y="${(Y(p.y) - 12).toFixed(1)}" text-anchor="middle">${p.y}</text>`;
    });
    const svg = `<svg class="mdb-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="단계별 작품 가치 지수 성장 곡선">
      <defs><linearGradient id="mdb-area" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--mdm-gold)" stop-opacity="0.28"/>
        <stop offset="1" stop-color="var(--mdm-gold)" stop-opacity="0"/></linearGradient></defs>
      ${grid}
      <path class="mdb-line__area" d="${area}" fill="url(#mdb-area)"/>
      <path class="mdb-line__path" d="${line}"/>
      ${dots}${labels}</svg>`;
    card.querySelector('[data-slot]').innerHTML = svg;
    const path = card.querySelector('.mdb-line__path');
    if (path && !reduce) {
      const len = path.getTotalLength();
      path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
      onReveal(card, () => { card.classList.add('is-in'); path.style.transition = 'stroke-dashoffset 1.6s ' + 'cubic-bezier(0.16,1,0.3,1)'; path.style.strokeDashoffset = '0'; });
    } else if (path) { onReveal(card, () => card.classList.add('is-in')); }
  }

  const DONUT = [
    { label: '오리지널 카피 판매', pct: 35, c: '--mdm-gold' },
    { label: '오프라인 전시 바잉', pct: 30, c: '--mdm-sea' },
    { label: '온라인 콘테스트', pct: 20, c: '--mdm-coral' },
    { label: '교육 과정', pct: 15, c: '--mdm-foam' },
  ];
  function chartDonut() {
    const card = $('[data-chart="donut"]');
    if (!card) return;
    const r = 60, cx = 84, cy = 84, Circ = 2 * Math.PI * r;
    let segs = '', offset = 0;
    DONUT.forEach((s, i) => {
      const len = (s.pct / 100) * Circ;
      segs += `<circle data-seg="${i}" cx="${cx}" cy="${cy}" r="${r}" fill="none" style="stroke: var(${s.c}); stroke-width:20" stroke-dasharray="0 ${Circ}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt" transform="rotate(-90 ${cx} ${cy})" data-len="${len.toFixed(2)}" data-gap="${(Circ - len).toFixed(2)}"/>`;
      offset += len;
    });
    const svg = `<svg class="mdb-donut" viewBox="0 0 168 168" role="img" aria-label="예상 수익 구성 도넛 차트">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--mdm-sand-deep)" stroke-width="20"/>
      ${segs}
      <text class="mdb-donut__center" x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22">4</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="9" style="fill: var(--mdm-muted); letter-spacing:1px">수익원</text>
    </svg>`;
    const legend = `<div class="mdb-legend">${DONUT.map((s) => `<div class="mdb-legend__row"><span class="mdb-legend__sw" style="background: var(${s.c})"></span><span>${s.label}</span><span class="mdb-legend__pct">${s.pct}%</span></div>`).join('')}</div>`;
    card.querySelector('[data-slot]').innerHTML = `<div class="mdb-donut-wrap">${svg}${legend}</div>`;
    onReveal(card, () => {
      $$('[data-seg]', card).forEach((seg) => {
        seg.setAttribute('stroke-dasharray', seg.dataset.len + ' ' + seg.dataset.gap);
      });
    }, 0.4);
  }

  const GROW = [
    { x: '현재', v: 18 }, { x: '1단계', v: 42 }, { x: '2단계', v: 66 }, { x: '3단계', v: 95 },
  ];
  function chartGrow() {
    const card = $('[data-chart="grow"]');
    if (!card) return;
    const html = `<div class="mdb-grow">${GROW.map((g) => `<div class="mdb-grow__col"><div class="mdb-grow__bar" data-h="${g.v}"></div><div class="mdb-grow__lbl">${g.x}</div></div>`).join('')}</div>`;
    card.querySelector('[data-slot]').innerHTML = html;
    onReveal(card, () => { $$('.mdb-grow__bar', card).forEach((b) => { b.style.height = b.dataset.h + '%'; }); }, 0.35);
  }

  /* =========================================================================
     8) 갤러리 티저
     ====================================================================== */
  function teaser() {
    const host = $('#mdb-teaser');
    if (!host || typeof MDM_FEEDS === 'undefined') return;
    const pick = ['f02', 'f05', 'f06', 'f04'].map((id) => MDM_FEEDS.find((f) => f.id === id)).filter(Boolean);
    host.innerHTML = pick.map((f) => `<a class="mdb-teaser__item" href="index.html" aria-label="${f.title} 갤러리에서 보기">
      ${mdmArt({ ...f, ratio: 'portrait' })}
      <span class="mdb-teaser__veil"></span>
      <span class="mdb-teaser__cap"><b>${f.title}</b><span>${f.photographer} · ${f.location}</span></span>
    </a>`).join('');
  }

  /* =========================================================================
     9) 진행 레일
     ====================================================================== */
  function rail() {
    const secs = $$('[data-rail]');
    const host = $('#mdb-rail');
    if (!host || !secs.length) return;
    host.innerHTML = secs.map((s, i) => `<button class="mdb-rail__dot" data-i="${i}" aria-label="${s.dataset.rail} 섹션으로"></button>`).join('');
    const dots = $$('.mdb-rail__dot', host);
    dots.forEach((d, i) => d.addEventListener('click', () => secs[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })));
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (e.isIntersecting) {
          const i = secs.indexOf(e.target);
          dots.forEach((d, k) => d.classList.toggle('is-active', k === i));
        }
      });
    }, { threshold: 0.5 });
    secs.forEach((s) => io.observe(s));
  }

  /* ---- init ---- */
  document.addEventListener('DOMContentLoaded', () => {
    cover(); reveals(); counters(); gapBars(); roadmap(); cycle();
    chartLine(); chartDonut(); chartGrow(); teaser(); rail();
  });
})();
