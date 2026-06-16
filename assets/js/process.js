/* =============================================================================
   PSA × IUA — 프로세스 상호 확인서 인터랙션
   조항별 양측(PSA/IUA) 확인 토글 + 진행률, 경매 매칭 계산기, 미확정 항목/서명 기록.
   상태는 localStorage 에 저장.
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LS = { confirm: 'mdp:confirm:v1', record: 'mdp:record:v1', sign: 'mdp:sign:v1' };
  const store = {
    read(k, fb) { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } },
    write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const won = (n) => (isFinite(n) ? Math.round(n).toLocaleString('ko-KR') : '0') + '원';

  /* ---- 조항 확인 상태 ---- */
  let confirmState = store.read(LS.confirm, {});
  const clauses = () => $$('.mdp-clause');

  function applyClause(card) {
    const id = card.dataset.clause;
    const st = confirmState[id] || {};
    $$('[data-confirm]', card).forEach((btn) => {
      const on = !!st[btn.dataset.party];
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const agreed = !!st.psa && !!st.iua;
    card.classList.toggle('is-agreed', agreed);
    return agreed;
  }

  function updateProgress() {
    const cards = clauses();
    const total = cards.length;
    let agreed = 0;
    cards.forEach((c) => { if (applyClause(c)) agreed++; });
    const pct = total ? (agreed / total * 100) : 0;
    const fill = $('.mdp-progress__fill'); if (fill) fill.style.width = pct + '%';
    const cnt = $('#mdp-count'); if (cnt) cnt.innerHTML = `<b>${agreed}</b> / ${total}`;
    const all = $('#mdp-allstatus');
    if (all) {
      all.textContent = agreed === total ? '양측 전 조항 확인 완료' : (agreed ? '확인 진행 중' : '미확인');
      all.style.color = agreed === total ? 'var(--mdp-agreed)' : 'var(--mdm-muted)';
    }
  }

  function toggleConfirm(btn) {
    const card = btn.closest('.mdp-clause');
    const id = card.dataset.clause, party = btn.dataset.party;
    confirmState[id] = confirmState[id] || {};
    confirmState[id][party] = !confirmState[id][party];
    store.write(LS.confirm, confirmState);
    updateProgress();
    if (confirmState[id].psa && confirmState[id].iua) toast(`${id.toUpperCase()} 조항 — 양측 확인 완료`);
  }

  /* ---- 경매 매칭 계산기 ---- */
  const CAP = 500000;
  function calc() {
    const root = $('#mdp-calc'); if (!root) return;
    const bid = Math.max(0, parseInt(($('#mdp-bid').value || '0').replace(/[^0-9]/g, ''), 10) || 0);
    let rA = parseFloat($('#mdp-rA').value) || 0;
    let rO = parseFloat($('#mdp-rO').value) || 0;
    let rD = parseFloat($('#mdp-rD').value) || 0;
    const match = Math.min(bid, CAP);
    const pool = bid + match;
    const sum = rA + rO + rD;
    $('#mdp-out-match').textContent = won(match);
    $('#mdp-out-pool').textContent = won(pool);
    $('#mdp-out-artist').textContent = won(pool * rA / 100);
    $('#mdp-out-ops').textContent = won(pool * rO / 100);
    $('#mdp-out-donation').textContent = won(pool * rD / 100);
    const warn = $('#mdp-ratiowarn');
    if (warn) warn.style.display = Math.round(sum) === 100 ? 'none' : 'block';
    const capnote = $('#mdp-capnote');
    if (capnote) capnote.style.display = bid > CAP ? 'block' : 'none';
  }

  /* ---- 기록(미확정 항목) ---- */
  function initRecords() {
    const rec = store.read(LS.record, {});
    $$('[data-record]').forEach((inp) => {
      if (rec[inp.dataset.record] != null) inp.value = rec[inp.dataset.record];
      inp.addEventListener('input', () => { rec[inp.dataset.record] = inp.value; store.write(LS.record, rec); });
    });
  }
  /* ---- 서명 ---- */
  function initSigns() {
    const sg = store.read(LS.sign, {});
    $$('[data-sign]').forEach((inp) => {
      if (sg[inp.dataset.sign] != null) inp.value = sg[inp.dataset.sign];
      inp.addEventListener('input', () => { sg[inp.dataset.sign] = inp.value; store.write(LS.sign, sg); });
    });
  }

  /* ---- 토스트 ---- */
  let tT;
  function toast(msg) {
    const el = $('#mdp-toast'); if (!el) return;
    el.textContent = msg; el.classList.add('is-on');
    clearTimeout(tT); tT = setTimeout(() => el.classList.remove('is-on'), 2400);
  }

  /* ---- 이벤트 ---- */
  function bind() {
    document.addEventListener('click', (e) => {
      const c = e.target.closest('[data-confirm]');
      if (c) { toggleConfirm(c); return; }
      if (e.target.closest('[data-print]')) { window.print(); return; }
      if (e.target.closest('[data-reset]')) {
        if (confirm('모든 확인 표시를 초기화할까요? (기록·서명은 유지됩니다)')) {
          confirmState = {}; store.write(LS.confirm, confirmState); updateProgress(); toast('확인 표시를 초기화했습니다.');
        }
        return;
      }
      const tl = e.target.closest('[data-goto]');
      if (tl) { const t = $('#' + tl.dataset.goto); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
    $$('#mdp-calc input').forEach((inp) => inp.addEventListener('input', calc));
  }

  document.addEventListener('DOMContentLoaded', () => {
    bind(); updateProgress(); calc(); initRecords(); initSigns();
  });
})();
