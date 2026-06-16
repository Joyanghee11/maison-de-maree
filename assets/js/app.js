/* =============================================================================
   MAISON DE MARÉE — App Logic (vanilla JS)
   카테고리 필터 · 랭킹 산출 · 마조너리 그리드 · 좋아요 · 댓글 · 글쓰기 · 상세 모달.
   상태는 localStorage 에 저장(목업). data.js / art.js 를 사용한다.
   ========================================================================== */
(function () {
  'use strict';

  const LS = { likes: 'mdm:likes:v1', posts: 'mdm:posts:v1', comments: 'mdm:comments:v1' };
  const GUEST = '@guest';
  const catLabel = (k) => (MDM_CATEGORIES.find((c) => c.key === k) || { ko: k }).ko;
  const catEn = (k) => (MDM_CATEGORIES.find((c) => c.key === k) || { en: k }).en;

  /* ---- 상태 ---- */
  let state = {
    activeCat: 'all',
    query: '',
    feeds: [],
  };

  const store = {
    read(k, fb) { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } },
    write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  /* ---- 데이터 구성: 사용자 글 + 목업, 좋아요/댓글 병합 ---- */
  function buildFeeds() {
    const likes = store.read(LS.likes, {});
    const userPosts = store.read(LS.posts, []);
    const extraComments = store.read(LS.comments, {});
    const base = [...userPosts, ...MDM_FEEDS.map((f) => ({ ...f, comments: [...f.comments] }))];
    base.forEach((f) => {
      f.liked = !!likes[f.id];
      // 데이터의 likes/periodLikes 는 "좋아요 안 한" 기준값 → 리로드 시 +1 복원해 하트 상태와 일치
      if (f.liked) {
        f.likes += 1;
        if (inRankingPeriod(f.date)) f.periodLikes = (f.periodLikes || 0) + 1;
      }
      const added = extraComments[f.id] || [];
      f.comments = [...(f.comments || []), ...added];
    });
    state.feeds = base;
  }

  /* ---- 유틸 ---- */
  const fmtNum = (n) => n.toLocaleString('en-US');
  function fmtDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}분 전`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
    if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`;
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const displayLikes = (f) => f.likes; // f.likes 는 토글 시 직접 증감

  // 랭킹 집계 기간 판정 — start/end/feed.date 를 모두 로컬 자정 기준으로 일관 파싱
  function inRankingPeriod(iso) {
    const t = new Date(iso).getTime();
    const start = new Date(MDM_RANKING_PERIOD.start + 'T00:00:00').getTime();
    const end = new Date(MDM_RANKING_PERIOD.end + 'T23:59:59').getTime();
    return t >= start && t <= end;
  }

  /* ---- 좋아요 카운트/하트 SVG ---- */
  const heartSvg = (filled) =>
    `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
       <path d="M12 21s-7.5-4.6-10-9.2C.3 8.4 2 5 5.2 5c2 0 3.3 1.1 4 2.2.7-1.1 2-2.2 4-2.2C16.5 5 18.2 8.4 16.5 11.8 14 16.4 12 21 12 21Z"
         fill="${filled ? 'var(--mdm-coral)' : 'none'}" stroke="${filled ? 'var(--mdm-coral)' : 'currentColor'}" stroke-width="1.5"/></svg>`;
  const commentSvg = () =>
    `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.1 7.6L3 21l1.9-5.9A8.4 8.4 0 1 1 21 11.5Z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;

  function likeBtn(f, big) {
    return `<button class="mdm-like ${f.liked ? 'is-on' : ''} ${big ? 'mdm-like--lg' : ''}" data-like="${f.id}"
      aria-pressed="${f.liked ? 'true' : 'false'}" aria-label="좋아요">
      ${heartSvg(f.liked)}<span class="mdm-like__n" data-likecount="${f.id}">${fmtNum(displayLikes(f))}</span></button>`;
  }

  /* =========================================================================
     카테고리 내비게이션
     ====================================================================== */
  function renderCats() {
    const nav = document.getElementById('mdm-cats');
    nav.innerHTML = MDM_CATEGORIES.map((c) => `
      <button class="mdm-cat ${c.key === state.activeCat ? 'is-active' : ''}" data-cat="${c.key}"
        aria-pressed="${c.key === state.activeCat}">
        <span class="mdm-cat__ko">${c.ko}</span><span class="mdm-cat__en">${c.en}</span></button>`).join('');
  }

  /* =========================================================================
     랭킹 — 관리자 설정 기간 내 좋아요 상위 3 (크기로 위계 차별)
     ====================================================================== */
  function topThree() {
    return state.feeds
      .filter((f) => inRankingPeriod(f.date))
      .sort((a, b) => (b.periodLikes || 0) - (a.periodLikes || 0))
      .slice(0, 3);
  }

  function rankCard(f, rank) {
    return `<article class="mdm-rank mdm-rank--${rank}">
      <div class="mdm-rank__media">
        <button class="mdm-rank__open" data-open="${f.id}" aria-label="${rank}위 작품 ${esc(f.title)}, 상세 보기">${mdmArt(f)}</button>
        <span class="mdm-rank__no" aria-hidden="true">${rank}</span>
      </div>
      <div class="mdm-rank__body">
        <span class="mdm-eyebrow">${rank === 1 ? 'No.1 · ' : ''}${esc(catEn(f.category))}</span>
        <h3 class="mdm-rank__title">${esc(f.title)}</h3>
        <p class="mdm-rank__meta">${esc(f.photographer)} · ${esc(f.location)}</p>
        <div class="mdm-rank__stats"><span class="mdm-stat">${heartSvg(false)} ${fmtNum(f.periodLikes)}</span></div>
      </div>
    </article>`;
  }

  function renderRanking() {
    const top = topThree();
    const wrap = document.getElementById('mdm-ranking');
    const p = MDM_RANKING_PERIOD;
    const fmtP = (s) => s.replaceAll('-', '.');
    if (top.length < 3) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = `
      <header class="mdm-section-head">
        <span class="mdm-eyebrow">Ranking · ${esc(p.note)}</span>
        <h2 class="mdm-section-title">${esc(p.label)}</h2>
        <p class="mdm-section-sub">${fmtP(p.start)} – ${fmtP(p.end)} · 기간 내 가장 사랑받은 세 작품</p>
      </header>
      <div class="mdm-rank-grid">
        ${rankCard(top[0], 1)}
        <div class="mdm-rank-col">${rankCard(top[1], 2)}${rankCard(top[2], 3)}</div>
      </div>`;
  }

  /* =========================================================================
     피드 그리드 — 최신순, 마조너리
     ====================================================================== */
  function filtered() {
    let list = state.feeds.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
    if (state.activeCat !== 'all') list = list.filter((f) => f.category === state.activeCat);
    if (state.query) {
      const q = state.query.toLowerCase();
      list = list.filter((f) => (f.title + f.caption + f.photographer + f.location + catLabel(f.category)).toLowerCase().includes(q));
    }
    return list;
  }

  function tile(f) {
    return `<article class="mdm-card mdm-card--${f.ratio}">
      <div class="mdm-card__media">
        <button class="mdm-card__open" data-open="${f.id}" aria-label="${esc(f.title)} · ${esc(f.photographer)}, 상세 보기">${mdmArt(f)}</button>
        <span class="mdm-card__cat">${esc(catLabel(f.category))}</span>
      </div>
      <div class="mdm-card__body">
        <h3 class="mdm-card__title">${esc(f.title)}</h3>
        <p class="mdm-card__meta">${esc(f.photographer)} <span>·</span> ${esc(f.location)}</p>
        <div class="mdm-card__foot">
          ${likeBtn(f)}
          <span class="mdm-stat mdm-stat--muted">${commentSvg()} ${fmtNum(f.comments.length)}</span>
          <time class="mdm-card__date">${fmtDate(f.date)}</time>
        </div>
      </div>
    </article>`;
  }

  function renderGrid() {
    const grid = document.getElementById('mdm-grid');
    const list = filtered();
    const head = document.getElementById('mdm-grid-count');
    if (head) head.textContent = `${list.length}점`;
    if (!list.length) {
      grid.innerHTML = `<p class="mdm-empty">이 조건에 맞는 작품이 아직 없습니다.</p>`;
      return;
    }
    grid.innerHTML = list.map(tile).join('');
  }

  /* =========================================================================
     모달 공통 — 배경 inert & 포커스 트랩 (aria-modal 약속을 코드로 이행)
     ====================================================================== */
  const BG_SELECTOR = '.mdm-topbar, .mdm-hero, .mdm-catbar, main, .mdm-footer';
  function setBackgroundInert(on) {
    document.querySelectorAll(BG_SELECTOR).forEach((el) => {
      if (on) { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
      else { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
    });
  }
  function getFocusable(container) {
    return Array.from(container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter((el) => el.getClientRects().length > 0);
  }
  function makeTrap(getEl) {
    return function (e) {
      if (e.key !== 'Tab') return;
      const el = getEl();
      if (!el) return;
      const f = getFocusable(el);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!el.contains(document.activeElement)) { e.preventDefault(); first.focus(); return; }
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
  }

  /* =========================================================================
     상세 모달 (인스타그램형) — 작품 · 캡션 · 좋아요 · 댓글
     ====================================================================== */
  const modal = {
    el: null, lastFocus: null, _trap: null,
    open(id) {
      const f = state.feeds.find((x) => x.id === id);
      if (!f) return;
      this.lastFocus = document.activeElement;
      this.el = document.getElementById('mdm-modal');
      this.el.querySelector('[data-modal-body]').innerHTML = this.markup(f);
      this.el.classList.add('is-open');
      this.el.setAttribute('aria-hidden', 'false');
      document.body.classList.add('mdm-noscroll');
      setBackgroundInert(true);
      this._trap = makeTrap(() => this.el);
      document.addEventListener('keydown', this._trap);
      const close = this.el.querySelector('[data-modal-close]');
      if (close) close.focus();
    },
    markup(f) {
      const comments = f.comments.length
        ? f.comments.map((c) => `<li class="mdm-cmt"><span class="mdm-cmt__u">${esc(c.user)}</span><span class="mdm-cmt__t">${esc(c.text)}</span><time>${fmtDate(c.date)}</time></li>`).join('')
        : `<li class="mdm-cmt mdm-cmt--empty">첫 덧글을 남겨보세요.</li>`;
      return `
        <div class="mdm-modal__media">${mdmArt(f)}</div>
        <div class="mdm-modal__side">
          <header class="mdm-modal__head">
            <span class="mdm-eyebrow">${esc(catEn(f.category))} · ${esc(catLabel(f.category))}</span>
            <h2 class="mdm-modal__title">${esc(f.title)}</h2>
            <p class="mdm-modal__by">${esc(f.photographer)} <span class="mdm-modal__handle">${esc(f.handle || '')}</span></p>
            <p class="mdm-modal__loc">${esc(f.location)} · ${fmtDate(f.date)}</p>
          </header>
          <p class="mdm-modal__caption">${esc(f.caption)}</p>
          <div class="mdm-modal__actions">
            ${likeBtn(f, true)}
            <span class="mdm-stat mdm-stat--muted" data-cmtcount="${f.id}">${commentSvg()} ${fmtNum(f.comments.length)}</span>
          </div>
          <ul class="mdm-cmts" data-cmts="${f.id}">${comments}</ul>
          <form class="mdm-cmt-form" data-cmt-form="${f.id}">
            <input class="mdm-input" name="cmt" placeholder="덧글 달기…" maxlength="200" autocomplete="off" aria-label="덧글 입력">
            <button class="mdm-btn mdm-btn--ghost" type="submit">게시</button>
          </form>
        </div>`;
    },
    close() {
      if (!this.el || !this.el.classList.contains('is-open')) return;
      this.el.classList.remove('is-open');
      this.el.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('mdm-noscroll');
      if (this._trap) document.removeEventListener('keydown', this._trap);
      setBackgroundInert(false);
      if (this.lastFocus) this.lastFocus.focus();
    },
  };

  /* =========================================================================
     글쓰기 모달
     ====================================================================== */
  const SCENE_POOL = {
    portrait: ['diver', 'bubbles', 'rays'],
    wide: ['whale', 'manta', 'fish', 'kelp', 'rays'],
    marine: ['turtle', 'jelly', 'coral', 'manta'],
    macro: ['macro'],
    etc: ['cave', 'rays', 'bubbles'],
  };
  const compose = {
    el: null, lastFocus: null, _trap: null,
    open() {
      this.lastFocus = document.activeElement;
      this.el = document.getElementById('mdm-compose');
      this.el.classList.add('is-open');
      this.el.setAttribute('aria-hidden', 'false');
      document.body.classList.add('mdm-noscroll');
      setBackgroundInert(true);
      this._trap = makeTrap(() => this.el);
      document.addEventListener('keydown', this._trap);
      this.refreshPreview();
      const first = this.el.querySelector('#mdm-c-title');
      if (first) first.focus();
    },
    close() {
      if (!this.el || !this.el.classList.contains('is-open')) return;
      this.el.classList.remove('is-open');
      this.el.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('mdm-noscroll');
      if (this._trap) document.removeEventListener('keydown', this._trap);
      setBackgroundInert(false);
      this.el.querySelector('form').reset();
      if (this.lastFocus) this.lastFocus.focus();
    },
    refreshPreview() {
      const cat = this.el.querySelector('#mdm-c-cat').value;
      const ratio = this.el.querySelector('#mdm-c-ratio').value;
      const pool = SCENE_POOL[cat] || ['rays'];
      const scene = pool[Math.floor(Math.random() * pool.length)];
      this._preview = { scene, ratio };
      this.el.querySelector('[data-c-preview]').innerHTML = mdmArt({ id: 'preview', scene, ratio, title: '미리보기', photographer: '나', location: '' });
    },
  };

  function submitPost(form) {
    const data = new FormData(form);
    const title = (data.get('title') || '').toString().trim() || '무제';
    const cat = data.get('cat').toString();
    const caption = (data.get('caption') || '').toString().trim();
    const location = (data.get('location') || '').toString().trim() || '미상';
    const pv = compose._preview || { scene: (SCENE_POOL[cat] || ['rays'])[0], ratio: 'portrait' };
    const feed = {
      id: 'u' + Date.now(),
      title, titleEn: '', category: cat,
      photographer: '나', handle: GUEST, location,
      date: new Date().toISOString(),
      caption: caption || '캡션이 없습니다.',
      likes: 0, periodLikes: 0, liked: false,
      scene: pv.scene, ratio: pv.ratio, comments: [],
    };
    const posts = store.read(LS.posts, []);
    posts.unshift(feed);
    store.write(LS.posts, posts);
    buildFeeds();
    state.activeCat = 'all';
    state.query = '';
    const s = document.getElementById('mdm-search');
    if (s) s.value = '';
    renderAll();
    compose.close();
    toast('작품이 갤러리에 등록되었습니다.');
  }

  /* =========================================================================
     좋아요 · 댓글 핸들러
     ====================================================================== */
  function toggleLike(id) {
    const likes = store.read(LS.likes, {});
    const f = state.feeds.find((x) => x.id === id);
    if (!f) return;
    f.liked = !f.liked;
    f.likes += f.liked ? 1 : -1;
    // 기간 내 작품이면 랭킹 집계(periodLikes)에도 반영하고 랭킹 섹션을 재렌더
    if (inRankingPeriod(f.date)) {
      f.periodLikes = (f.periodLikes || 0) + (f.liked ? 1 : -1);
      renderRanking();
    }
    if (f.liked) likes[id] = true; else delete likes[id];
    store.write(LS.likes, likes);
    // 화면의 모든 동일 피드 좋아요 UI 동기화
    document.querySelectorAll(`[data-like="${id}"]`).forEach((btn) => {
      btn.classList.toggle('is-on', f.liked);
      btn.setAttribute('aria-pressed', f.liked ? 'true' : 'false');
      const path = btn.querySelector('path');
      if (path) { path.setAttribute('fill', f.liked ? 'var(--mdm-coral)' : 'none'); path.setAttribute('stroke', f.liked ? 'var(--mdm-coral)' : 'currentColor'); }
    });
    document.querySelectorAll(`[data-likecount="${id}"]`).forEach((n) => (n.textContent = fmtNum(f.likes)));
  }

  function addComment(id, text) {
    text = text.trim();
    if (!text) return;
    const f = state.feeds.find((x) => x.id === id);
    if (!f) return;
    const c = { user: GUEST, text, date: new Date().toISOString() };
    f.comments.push(c);
    const all = store.read(LS.comments, {});
    (all[id] = all[id] || []).push(c);
    store.write(LS.comments, all);
    // 모달 댓글 목록 갱신
    const ul = document.querySelector(`[data-cmts="${id}"]`);
    if (ul) {
      const empty = ul.querySelector('.mdm-cmt--empty');
      if (empty) empty.remove();
      const li = document.createElement('li');
      li.className = 'mdm-cmt mdm-cmt--new';
      li.innerHTML = `<span class="mdm-cmt__u">${esc(c.user)}</span><span class="mdm-cmt__t">${esc(c.text)}</span><time>방금</time>`;
      ul.appendChild(li);
      li.scrollIntoView({ block: 'nearest' });
    }
    // 모달 액션 영역의 댓글 수 갱신 + 보조기술용 라이브 안내
    const cnt = document.querySelector(`[data-cmtcount="${id}"]`);
    if (cnt) cnt.innerHTML = `${commentSvg()} ${fmtNum(f.comments.length)}`;
    toast('덧글이 등록되었습니다.');
    renderGrid(); // 그리드의 댓글 수 갱신
  }

  /* ---- 토스트 ---- */
  let toastT;
  function toast(msg) {
    let el = document.getElementById('mdm-toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('is-on'), 2600);
  }

  /* =========================================================================
     이벤트 — 위임
     ====================================================================== */
  function bind() {
    // 클릭 위임
    document.addEventListener('click', (e) => {
      const likeEl = e.target.closest('[data-like]');
      if (likeEl) { e.stopPropagation(); toggleLike(likeEl.dataset.like); return; }

      const catEl = e.target.closest('[data-cat]');
      if (catEl) { state.activeCat = catEl.dataset.cat; renderCats(); renderGrid(); return; }

      const openEl = e.target.closest('[data-open]');
      if (openEl) { modal.open(openEl.dataset.open); return; }

      if (e.target.closest('[data-modal-close]') || e.target.matches('[data-modal-overlay]')) { modal.close(); return; }
      if (e.target.closest('[data-compose-open]')) { compose.open(); return; }
      if (e.target.closest('[data-compose-close]') || e.target.matches('[data-compose-overlay]')) { compose.close(); return; }
      if (e.target.closest('[data-c-shuffle]')) { compose.refreshPreview(); return; }
    });

    // 키보드: Esc 로 모달 닫기 (카드/랭크/좋아요는 네이티브 button 이라 Enter/Space 기본 동작)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { modal.close(); compose.close(); }
    });

    // 폼 제출 위임 (댓글 / 글쓰기)
    document.addEventListener('submit', (e) => {
      const cf = e.target.closest('[data-cmt-form]');
      if (cf) { e.preventDefault(); const input = cf.querySelector('input[name="cmt"]'); addComment(cf.dataset.cmtForm, input.value); input.value = ''; input.focus(); return; }
      if (e.target.id === 'mdm-compose-form') { e.preventDefault(); submitPost(e.target); return; }
    });

    // 글쓰기 미리보기 갱신
    document.addEventListener('change', (e) => {
      if (e.target.id === 'mdm-c-cat' || e.target.id === 'mdm-c-ratio') compose.refreshPreview();
    });

    // 검색
    const search = document.getElementById('mdm-search');
    if (search) search.addEventListener('input', (e) => { state.query = e.target.value; renderGrid(); });
  }

  function renderAll() { renderCats(); renderRanking(); renderGrid(); }

  /* ---- 시작 ---- */
  document.addEventListener('DOMContentLoaded', () => {
    buildFeeds();
    renderAll();
    bind();
  });
})();
