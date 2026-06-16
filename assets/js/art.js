/* =============================================================================
   MAISON DE MARÉE — Underwater SVG Art Generator
   네트워크 없이도 각 피드가 고유한 수중 장면(수심 그라데이션·빛줄기·실루엣)을
   갖도록 SVG를 생성한다. feed.image 가 있으면 art.js 대신 실제 사진을 쓴다.
   반환값은 인라인 삽입용 SVG 문자열. gradient/filter id는 feed.id로 네임스페이스.
   ========================================================================== */

/* 결정적 난수 — 같은 피드는 항상 같은 그림 */
function mdmRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function () {
    h += 0x6D2B79F5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 수심 팔레트 프리셋 (위=수면 밝음 → 아래=심해 어둠) */
const MDM_DEPTH = {
  shallow: ['#2E7480', '#15414B', '#0A2730'],
  deep:    ['#1C5460', '#0C2C35', '#05151B'],
  macro:   ['#143038', '#0B2129', '#06151B'],
};

function mdmArt(feed) {
  if (feed.image) {
    return `<img class="mdm-photo" src="${feed.image}" alt="${feed.title} — ${feed.photographer}" loading="lazy">`;
  }

  const rnd = mdmRng(feed.id + '·' + feed.scene);
  const r = (a, b) => a + rnd() * (b - a);
  const ri = (a, b) => Math.floor(r(a, b + 1));

  const W = 800;
  const H = feed.ratio === 'wide' ? 500 : feed.ratio === 'square' ? 800 : 1040;
  const uid = 'a' + feed.id;

  const shallowScenes = ['rays', 'kelp', 'jelly', 'fish'];
  const palKey = feed.scene === 'macro' ? 'macro' : (shallowScenes.includes(feed.scene) ? 'shallow' : 'deep');
  const pal = MDM_DEPTH[palKey];

  const sil = '#04121A';            // 역광 실루엣 색
  const sunX = W * r(0.32, 0.68);   // 빛의 근원
  const cx = W / 2;

  /* ---- 빛줄기(God rays) ---- */
  function godRays() {
    if (feed.scene === 'cave') return '';
    const n = ri(4, 7);
    let s = `<g filter="url(#${uid}-blur)" opacity="${palKey === 'macro' ? 0.1 : 0.5}" style="mix-blend-mode:screen">`;
    for (let i = 0; i < n; i++) {
      const topW = r(8, 26);
      const drift = r(-W * 0.5, W * 0.5);
      const botW = r(60, 140);
      const x = sunX + r(-40, 40);
      const op = r(0.05, 0.18);
      s += `<polygon points="${x - topW},0 ${x + topW},0 ${x + drift + botW},${H} ${x + drift - botW},${H}" fill="#DCF1F2" opacity="${op.toFixed(3)}"/>`;
    }
    return s + '</g>';
  }

  /* ---- 부유 입자(marine snow) ---- */
  function particles() {
    const n = palKey === 'macro' ? 26 : 46;
    let s = '<g>';
    for (let i = 0; i < n; i++) {
      const px = r(0, W), py = r(0, H), rad = r(0.6, 2.4), op = r(0.06, 0.32);
      s += `<circle cx="${px.toFixed(0)}" cy="${py.toFixed(0)}" r="${rad.toFixed(1)}" fill="#EAF6F6" opacity="${op.toFixed(2)}"/>`;
    }
    return s + '</g>';
  }

  /* ---- 실루엣 헬퍼 ---- */
  const fish = (x, y, sc, dir = 1) =>
    `<g transform="translate(${x},${y}) scale(${sc * dir},${sc})" fill="${sil}" opacity="0.82">
       <ellipse cx="0" cy="0" rx="7" ry="3"/>
       <polygon points="6,0 12,-4 12,4"/></g>`;

  function scene() {
    const Y = H * 0.6;
    switch (feed.scene) {
      case 'whale': {
        const y = H * 0.55, rx = W * 0.33, ry = H * 0.085;
        return `<g fill="${sil}" opacity="0.9" transform="rotate(-7 ${cx} ${y})">
          <ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}"/>
          <ellipse cx="${cx - rx * 0.78}" cy="${y - ry * 0.2}" rx="${rx * 0.28}" ry="${ry * 0.6}"/>
          <polygon points="${cx + rx * 0.92},${y} ${cx + rx * 1.34},${y - ry * 1.5} ${cx + rx * 1.18},${y} ${cx + rx * 1.34},${y + ry * 1.5}"/>
          <ellipse cx="${cx - rx * 0.1}" cy="${y + ry * 1.4}" rx="${rx * 0.42}" ry="${ry * 0.34}" transform="rotate(24 ${cx - rx * 0.1} ${y + ry * 1.4})"/>
        </g>`;
      }
      case 'turtle': {
        const y = H * 0.56, R = W * 0.13;
        return `<g fill="${sil}" opacity="0.88">
          <ellipse cx="${cx}" cy="${y}" rx="${R}" ry="${R * 0.82}"/>
          <ellipse cx="${cx + R * 0.95}" cy="${y - R * 0.2}" rx="${R * 0.3}" ry="${R * 0.24}"/>
          <ellipse cx="${cx - R * 0.7}" cy="${y - R * 0.7}" rx="${R * 0.7}" ry="${R * 0.26}" transform="rotate(-38 ${cx - R * 0.7} ${y - R * 0.7})"/>
          <ellipse cx="${cx + R * 0.6}" cy="${y - R * 0.8}" rx="${R * 0.62}" ry="${R * 0.24}" transform="rotate(34 ${cx + R * 0.6} ${y - R * 0.8})"/>
          <ellipse cx="${cx - R * 0.8}" cy="${y + R * 0.6}" rx="${R * 0.42}" ry="${R * 0.2}" transform="rotate(28 ${cx - R * 0.8} ${y + R * 0.6})"/>
          <ellipse cx="${cx + R * 0.7}" cy="${y + R * 0.6}" rx="${R * 0.4}" ry="${R * 0.2}" transform="rotate(-28 ${cx + R * 0.7} ${y + R * 0.6})"/>
        </g>`;
      }
      case 'manta': {
        const y = H * 0.55, w = W * 0.4, h = H * 0.16;
        return `<g fill="${sil}" opacity="0.9">
          <path d="M ${cx} ${y - h * 0.4}
            C ${cx - w * 0.3} ${y - h} ${cx - w} ${y - h * 0.2} ${cx - w} ${y + h * 0.1}
            C ${cx - w * 0.5} ${y + h * 0.5} ${cx - w * 0.2} ${y + h} ${cx} ${y + h * 0.7}
            C ${cx + w * 0.2} ${y + h} ${cx + w * 0.5} ${y + h * 0.5} ${cx + w} ${y + h * 0.1}
            C ${cx + w} ${y - h * 0.2} ${cx + w * 0.3} ${y - h} ${cx} ${y - h * 0.4} Z"/>
          <rect x="${cx - w * 0.16}" y="${y - h * 0.9}" width="${w * 0.07}" height="${h * 0.7}" rx="3"/>
          <rect x="${cx + w * 0.09}" y="${y - h * 0.9}" width="${w * 0.07}" height="${h * 0.7}" rx="3"/>
          <rect x="${cx - 2}" y="${y + h * 0.6}" width="4" height="${h * 1.4}"/>
        </g>`;
      }
      case 'diver': {
        const y = H * 0.42, s = W * 0.0011, x = cx + r(-W * 0.08, W * 0.08);
        return `<g fill="${sil}" opacity="0.92" transform="translate(${x},${y}) scale(${s * 60}) rotate(12)">
          <circle cx="0" cy="-10" r="3.4"/>
          <rect x="-3" y="-7" width="6" height="13" rx="3"/>
          <rect x="2" y="-7" width="3.2" height="9" rx="1.5"/>
          <rect x="-7" y="-5" width="5" height="2.2" rx="1" transform="rotate(-25)"/>
          <rect x="3.5" y="-5" width="5" height="2.2" rx="1" transform="rotate(20)"/>
          <rect x="-2.6" y="5" width="2.4" height="9" rx="1.2" transform="rotate(-8)"/>
          <rect x="0.4" y="5" width="2.4" height="9" rx="1.2" transform="rotate(8)"/>
          <polygon points="-3,14 0,14 -2,20"/>
          <polygon points="1,14 4,14 3,20"/>
        </g>`;
      }
      case 'fish': {
        let s = '';
        const n = 42, ax = cx + r(-60, 60), ay = H * 0.52;
        for (let i = 0; i < n; i++) {
          const ang = r(0, Math.PI * 2), rad = r(20, W * 0.32);
          const fx = ax + Math.cos(ang) * rad, fy = ay + Math.sin(ang) * rad * 0.62;
          s += fish(fx, fy, r(0.7, 1.5), rnd() > 0.5 ? 1 : -1);
        }
        return s;
      }
      case 'jelly': {
        let s = '';
        const n = ri(4, 6);
        for (let i = 0; i < n; i++) {
          const jx = r(W * 0.12, W * 0.88), jy = r(H * 0.18, H * 0.7), R = r(22, 52);
          let tent = '';
          for (let t = -2; t <= 2; t++) {
            const tx = jx + t * R * 0.22;
            tent += `<path d="M ${tx} ${jy} q ${r(-8, 8)} ${R * 0.9} ${r(-6, 6)} ${R * 1.8}" stroke="#CDEBEC" stroke-width="1.6" fill="none" opacity="0.4"/>`;
          }
          s += `<g filter="url(#${uid}-soft)">
            <path d="M ${jx - R} ${jy} a ${R} ${R * 0.8} 0 0 1 ${R * 2} 0 Z" fill="#CFEDEE" opacity="0.42"/>
            ${tent}</g>`;
        }
        return s;
      }
      case 'coral': {
        let s = `<g fill="${sil}" opacity="0.9">`;
        const n = ri(5, 8);
        for (let i = 0; i < n; i++) {
          const bx = (W / (n + 1)) * (i + 1) + r(-20, 20);
          const bh = r(H * 0.14, H * 0.34);
          s += `<path d="M ${bx} ${H} C ${bx - 30} ${H - bh * 0.6} ${bx + 18} ${H - bh * 0.7} ${bx} ${H - bh}
            C ${bx - 16} ${H - bh * 1.1} ${bx + 26} ${H - bh * 1.1} ${bx + 8} ${H - bh * 1.35}" stroke="${sil}" stroke-width="${r(5, 11).toFixed(1)}" fill="none" stroke-linecap="round"/>`;
        }
        return s + '</g>';
      }
      case 'kelp': {
        let s = `<g stroke="${sil}" fill="none" opacity="0.85" stroke-linecap="round">`;
        const n = ri(5, 8);
        for (let i = 0; i < n; i++) {
          const kx = (W / (n + 1)) * (i + 1) + r(-18, 18);
          const sway = r(-30, 30);
          s += `<path d="M ${kx} ${H} C ${kx + sway} ${H * 0.66} ${kx - sway} ${H * 0.33} ${kx + sway * 0.5} 0" stroke-width="${r(4, 9).toFixed(1)}"/>`;
        }
        return s + '</g>';
      }
      case 'cave': {
        const ox = W * r(0.4, 0.62), oy = H * r(0.34, 0.46);
        return `<g>
          <polygon points="0,0 ${W},0 ${W},${H} 0,${H}" fill="#04121A" opacity="0.5"/>
          <ellipse cx="${ox}" cy="${oy}" rx="${W * 0.14}" ry="${H * 0.13}" fill="url(#${uid}-open)"/>
          <polygon points="${ox - 30},${oy} ${ox + 30},${oy} ${ox + 160},${H} ${ox - 130},${H}" fill="#DCF1F2" opacity="0.14" filter="url(#${uid}-blur)" style="mix-blend-mode:screen"/>
          <path d="M0,0 H${W} V${H * 0.16} C ${W * 0.7} ${H * 0.3} ${W * 0.62} ${H * 0.1} ${W * 0.5} ${H * 0.22} C ${W * 0.4} ${H * 0.32} ${W * 0.2} ${H * 0.1} 0 ${H * 0.26} Z" fill="${sil}"/>
          <path d="M0,${H} H${W} V${H * 0.74} C ${W * 0.7} ${H * 0.6} ${W * 0.6} ${H * 0.92} ${W * 0.45} ${H * 0.78} C ${W * 0.3} ${H * 0.66} ${W * 0.16} ${H * 0.95} 0 ${H * 0.76} Z" fill="${sil}"/>
        </g>`;
      }
      case 'bubbles': {
        let s = '';
        const cols = ri(3, 5);
        for (let c = 0; c < cols; c++) {
          const bx = r(W * 0.2, W * 0.8);
          const bn = ri(7, 12);
          for (let i = 0; i < bn; i++) {
            const by = H - (i / bn) * H * r(0.85, 1) - r(0, 20);
            const rad = r(2, 9) * (1 - i / bn * 0.4);
            s += `<circle cx="${(bx + r(-14, 14)).toFixed(0)}" cy="${by.toFixed(0)}" r="${rad.toFixed(1)}" fill="none" stroke="#DCF2F3" stroke-width="1.2" opacity="${r(0.25, 0.6).toFixed(2)}"/>`;
          }
        }
        // 하단의 핀/프리다이버 암시
        s += `<g fill="${sil}" opacity="0.85" transform="translate(${cx + r(-40, 40)},${H * 0.86})">
          <polygon points="-12,0 12,0 4,40 -4,40"/><polygon points="-10,40 10,40 0,58"/></g>`;
        return s;
      }
      case 'rays':
      default: {
        // 빛에 집중, 저 멀리 작은 다이버 한 점
        return `<g fill="${sil}" opacity="0.7" transform="translate(${cx + r(-W * 0.2, W * 0.2)},${H * 0.66}) scale(0.7) rotate(10)">
          <circle cx="0" cy="-10" r="3"/><rect x="-2.6" y="-7" width="5.2" height="12" rx="2.6"/>
          <rect x="-2.2" y="5" width="2" height="8" rx="1" transform="rotate(-8)"/>
          <rect x="0.4" y="5" width="2" height="8" rx="1" transform="rotate(8)"/>
        </g>`;
      }
    }
  }

  /* ---- 매크로: 컬러 보케 + 화려한 피사체 ---- */
  function macroLayer() {
    if (feed.scene !== 'macro') return '';
    const warm = ['#D98060', '#E9B872', '#C8669A', '#6FB6BD', '#E0CFA8'];
    let bokeh = '<g filter="url(#' + uid + '-soft)">';
    for (let i = 0; i < 7; i++) {
      bokeh += `<circle cx="${r(0, W).toFixed(0)}" cy="${r(0, H).toFixed(0)}" r="${r(40, 110).toFixed(0)}" fill="${warm[ri(0, warm.length - 1)]}" opacity="${r(0.06, 0.16).toFixed(2)}"/>`;
    }
    bokeh += '</g>';
    // 피사체: 휘어진 몸 + 색점(촉수/돌기)
    const sx = cx + r(-40, 40), sy = H * r(0.52, 0.62);
    let body = `<path d="M ${sx - 110} ${sy + 40} C ${sx - 60} ${sy - 30} ${sx + 40} ${sy - 60} ${sx + 120} ${sy - 10}"
        stroke="${warm[0]}" stroke-width="26" fill="none" stroke-linecap="round" opacity="0.92" filter="url(#${uid}-soft2)"/>`;
    let dots = '';
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const dx = sx - 110 + t * 230 + r(-6, 6);
      const dy = sy + 40 - Math.sin(t * Math.PI) * 95 + r(-6, 6);
      dots += `<circle cx="${dx.toFixed(0)}" cy="${dy.toFixed(0)}" r="${r(5, 11).toFixed(0)}" fill="${warm[ri(1, warm.length - 1)]}" opacity="0.95"/>`;
    }
    return bokeh + body + dots;
  }

  return `<svg class="mdm-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"
       role="img" aria-label="${feed.title} — ${feed.photographer}, ${feed.location}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${uid}-depth" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${pal[0]}"/>
        <stop offset="0.5" stop-color="${pal[1]}"/>
        <stop offset="1" stop-color="${pal[2]}"/>
      </linearGradient>
      <radialGradient id="${uid}-sun" cx="${(sunX / W).toFixed(2)}" cy="0" r="0.9">
        <stop offset="0" stop-color="#EAF8F6" stop-opacity="${palKey === 'macro' ? 0.12 : 0.5}"/>
        <stop offset="0.5" stop-color="#9FD2D2" stop-opacity="0.06"/>
        <stop offset="1" stop-color="#9FD2D2" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}-open" cx="0.5" cy="0.4" r="0.7">
        <stop offset="0" stop-color="#CFEEEE" stop-opacity="0.9"/>
        <stop offset="1" stop-color="#1C5460" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}-vig" cx="0.5" cy="0.42" r="0.8">
        <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
        <stop offset="1" stop-color="#02090D" stop-opacity="0.55"/>
      </radialGradient>
      <filter id="${uid}-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="${uid}-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="${uid}-soft2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#${uid}-depth)"/>
    <rect width="${W}" height="${H}" fill="url(#${uid}-sun)"/>
    ${macroLayer()}
    ${godRays()}
    ${scene()}
    ${particles()}
    <rect width="${W}" height="${H}" fill="url(#${uid}-vig)"/>
  </svg>`;
}
