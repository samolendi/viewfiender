'use strict';

// ─── Chart config ─────────────────────────────────────────────────────────────
const CFG = {
  cx:     350,   // SVG center X
  cy:     265,   // SVG center Y
  maxR:   155,   // outer radius (score 5)
  scale:  5,     // max score value
  rings:  5,     // grid ring count
  dotR:   5.5,   // data dot radius
  hitR:   26,    // invisible hit-target radius
  labelR: 192,   // distance for axis labels
  vbW:    700,   // viewBox width
  vbH:    520,   // viewBox height
};

const N = SKILLS_DATA.length; // 6 categories

// ─── Geometry ─────────────────────────────────────────────────────────────────
function axisAngle(i) {
  return (-90 + (360 / N) * i) * (Math.PI / 180);
}

function polarPt(i, r) {
  const a = axisAngle(i);
  return { x: CFG.cx + r * Math.cos(a), y: CFG.cy + r * Math.sin(a) };
}

function scorePt(i, score) {
  return polarPt(i, (score / CFG.scale) * CFG.maxR);
}

function polyStr(pts) {
  return pts.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

// ─── SVG helpers ──────────────────────────────────────────────────────────────
const NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

// ─── State ────────────────────────────────────────────────────────────────────
let activeCat = null;

// ─── Draw radar ───────────────────────────────────────────────────────────────
function drawRadar() {
  const svg = document.getElementById('radar-svg');
  svg.innerHTML = '';

  // ── Grid ────────────────────────────────────────────────────────────────────
  const gridG = svgEl('g', { class: 'grid-layer' });

  // Axis lines
  for (let i = 0; i < N; i++) {
    const end = polarPt(i, CFG.maxR);
    gridG.appendChild(svgEl('line', {
      x1: CFG.cx, y1: CFG.cy,
      x2: end.x,  y2: end.y,
      class: 'axis-line',
    }));
  }

  // Grid rings (hexagons)
  for (let ring = 1; ring <= CFG.rings; ring++) {
    const r   = (ring / CFG.scale) * CFG.maxR;
    const pts = Array.from({ length: N }, (_, i) => polarPt(i, r));
    const cls = ring === CFG.rings ? 'grid-ring outer' : 'grid-ring';
    gridG.appendChild(svgEl('polygon', { points: polyStr(pts), class: cls }));

    // Score labels alongside top-right axis (between Research and IxD)
    if (ring < CFG.rings) {
      const lp = polarPt(0, r);
      const lbl = svgEl('text', { x: lp.x + 7, y: lp.y + 3, class: 'ring-label' });
      lbl.textContent = ring;
      gridG.appendChild(lbl);
    }
  }
  svg.appendChild(gridG);

  // ── Data polygon ────────────────────────────────────────────────────────────
  const dataPts = SKILLS_DATA.map((cat, i) => scorePt(i, cat.score));
  const dataG   = svgEl('g', { class: 'data-layer' });

  dataG.appendChild(svgEl('polygon', {
    points: polyStr(dataPts),
    class: 'data-polygon-fill',
  }));

  const stroke = svgEl('polygon', {
    id: 'data-polygon',
    points: polyStr(dataPts),
    class: 'data-polygon-stroke',
  });
  dataG.appendChild(stroke);
  svg.appendChild(dataG);

  // Animate stroke drawing
  requestAnimationFrame(() => {
    const len = stroke.getTotalLength();
    stroke.style.strokeDasharray  = len;
    stroke.style.strokeDashoffset = len;
    requestAnimationFrame(() => {
      stroke.style.transition = 'stroke-dashoffset 900ms cubic-bezier(0.4,0,0.2,1)';
      stroke.style.strokeDashoffset = '0';
    });
  });

  // ── Dots + hit targets ──────────────────────────────────────────────────────
  // Lay hit targets first (below labels), dots above
  const hitsG = svgEl('g', { class: 'hits-layer' });
  const dotsG = svgEl('g', { class: 'dots-layer' });

  SKILLS_DATA.forEach((cat, i) => {
    const pt  = scorePt(i, cat.score);
    const del = 600 + i * 80; // stagger delay ms

    // Hit target (keyboard + mouse)
    const hit = svgEl('circle', {
      cx: pt.x, cy: pt.y,
      r:  CFG.hitR,
      class: 'hit-target',
      tabindex: '0',
      role: 'button',
      'aria-label': `${cat.label}, interest score ${cat.score.toFixed(1)} out of 5. Press Enter to explore subcategories.`,
      'data-id': cat.id,
    });
    hitsG.appendChild(hit);

    // Data dot
    const dot = svgEl('circle', {
      cx: pt.x, cy: pt.y,
      r:  CFG.dotR,
      class: 'data-dot',
      style: `--dot-color:${cat.color}; fill:${cat.color}; stroke:var(--bg); stroke-width:2; animation-delay:${del}ms`,
      'data-id': cat.id,
    });
    dotsG.appendChild(dot);
  });

  svg.appendChild(hitsG);
  svg.appendChild(dotsG);

  // Trigger dot pop-in after they're in DOM
  requestAnimationFrame(() => {
    svg.querySelectorAll('.data-dot').forEach((dot, i) => {
      const del = 600 + i * 80;
      setTimeout(() => {
        dot.style.animation = `dotPop 400ms cubic-bezier(0.34,1.56,0.64,1) forwards`;
        dot.style.opacity   = '1';
      }, del);
    });
  });

  // ── Axis labels ─────────────────────────────────────────────────────────────
  const labelsG = svgEl('g', { class: 'labels-layer' });

  SKILLS_DATA.forEach((cat, i) => {
    const a  = axisAngle(i);
    const lx = CFG.cx + CFG.labelR * Math.cos(a);
    const ly = CFG.cy + CFG.labelR * Math.sin(a);

    // Text-anchor: start for right side, end for left, middle for top/bottom
    const cosVal = Math.cos(a);
    const anchor = Math.abs(cosVal) < 0.2 ? 'middle'
                 : cosVal > 0             ? 'start'
                 :                          'end';

    const lbl = svgEl('text', {
      x: lx,
      y: ly,
      'text-anchor': anchor,
      'dominant-baseline': 'central',
      class: 'axis-label',
      'data-id': cat.id,
    });
    lbl.textContent = cat.label;
    labelsG.appendChild(lbl);
  });

  svg.appendChild(labelsG);

  // Inject dot-pop keyframe once
  if (!document.getElementById('kf-dot-pop')) {
    const style = document.createElement('style');
    style.id = 'kf-dot-pop';
    style.textContent = `
      @keyframes dotPop {
        from { opacity:0; transform:scale(0); }
        to   { opacity:1; transform:scale(1); }
      }
    `;
    document.head.appendChild(style);
  }

  attachSVGEvents(svg);
}

// ─── Events ───────────────────────────────────────────────────────────────────
function attachSVGEvents(svg) {
  // Delegate pointer events from the SVG
  svg.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-id]');
    if (!el) return;
    onHover(el.dataset.id, el);
  });

  svg.addEventListener('mouseout', e => {
    const el   = e.target.closest('[data-id]');
    const toEl = e.relatedTarget?.closest('[data-id]');
    if (!el || toEl === el) return;
    // Only dismiss if not moving to another element with same id
    if (toEl?.dataset?.id !== el.dataset.id) onLeave(el.dataset.id);
  });

  svg.addEventListener('click', e => {
    const el = e.target.closest('[data-id]');
    if (el) showDetail(el.dataset.id);
  });

  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest('[data-id]');
    if (el) { e.preventDefault(); showDetail(el.dataset.id); }
  });

  // Legend
  document.getElementById('legend').addEventListener('click', e => {
    const el = e.target.closest('[data-id]');
    if (el) showDetail(el.dataset.id);
  });

  // Back button
  document.getElementById('back-btn').addEventListener('click', showOverview);
}

// ─── Hover ────────────────────────────────────────────────────────────────────
function onHover(id, sourceEl) {
  const cat = catById(id);
  if (!cat) return;

  // Activate dot
  dotEl(id)?.classList.add('data-dot--active');

  // Highlight label
  labelEl(id)?.classList.add('axis-label--active');

  // Show tooltip above the dot
  const svg   = document.getElementById('radar-svg');
  const svgBB = svg.getBoundingClientRect();
  const i     = SKILLS_DATA.findIndex(c => c.id === id);
  const pt    = scorePt(i, cat.score);
  const scaleX = svgBB.width  / CFG.vbW;
  const scaleY = svgBB.height / CFG.vbH;
  const sx = svgBB.left + pt.x * scaleX;
  const sy = svgBB.top  + pt.y * scaleY;

  showTooltip(cat, sx, sy);
}

function onLeave(id) {
  dotEl(id)?.classList.remove('data-dot--active');
  labelEl(id)?.classList.remove('axis-label--active');
  hideTooltip();
}

function dotEl(id) {
  return document.querySelector(`.data-dot[data-id="${id}"]`);
}
function labelEl(id) {
  return document.querySelector(`.axis-label[data-id="${id}"]`);
}
function catById(id) {
  return SKILLS_DATA.find(c => c.id === id) || null;
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────
function showTooltip(cat, screenX, screenY) {
  const tt = document.getElementById('tooltip');
  tt.innerHTML = `
    <span class="tt-label" style="color:${cat.color}">${cat.label}</span>
    <span class="tt-score">${cat.score.toFixed(1)}<span class="tt-max"> / 5</span></span>
  `;
  tt.style.left = `${screenX}px`;
  tt.style.top  = `${screenY - 70}px`;
  tt.classList.add('tooltip--visible');
  tt.setAttribute('aria-hidden', 'false');
}

function hideTooltip() {
  const tt = document.getElementById('tooltip');
  tt.classList.remove('tooltip--visible');
  tt.setAttribute('aria-hidden', 'true');
}

// ─── Legend ───────────────────────────────────────────────────────────────────
function buildLegend() {
  const legend = document.getElementById('legend');
  legend.innerHTML = SKILLS_DATA.map(cat => `
    <button
      class="legend-item"
      data-id="${cat.id}"
      role="listitem"
      aria-label="${cat.label}: ${cat.score.toFixed(1)} out of 5"
    >
      <span class="legend-dot" style="background:${cat.color}" aria-hidden="true"></span>
      <span class="legend-name">${cat.label}</span>
      <span class="legend-score">${cat.score.toFixed(1)}</span>
    </button>
  `).join('');
}

// ─── Detail view ──────────────────────────────────────────────────────────────
function showDetail(id) {
  const cat = catById(id);
  if (!cat) return;
  activeCat = id;
  hideTooltip();
  onLeave(id);

  // Populate
  document.getElementById('detail-dot').style.background = cat.color;
  document.getElementById('detail-name').textContent      = cat.label;
  document.getElementById('detail-desc').textContent      = cat.description;

  const bars = document.getElementById('detail-bars');
  bars.innerHTML = cat.subcategories.map((sub, idx) => `
    <div class="bar-row" role="listitem" style="animation-delay:${50 + idx * 60}ms">
      <div class="bar-label">${sub.label}</div>
      <div class="bar-track" aria-hidden="true">
        <div class="bar-fill"
          style="--w:${(sub.score / 5) * 100}%; --bar-color:${cat.color}; animation-delay:${80 + idx * 60}ms">
        </div>
        <div class="bar-ticks">
          ${[0,1,2,3,4].map(() => '<div class="bar-tick"></div>').join('')}
        </div>
      </div>
      <div class="bar-score-wrap" aria-label="${sub.score} out of 5">
        <span class="bar-score">${sub.score}</span>
        <span class="bar-max">/5</span>
      </div>
    </div>
  `).join('');

  transition('screen-overview', 'screen-detail', () => {
    document.getElementById('back-btn').focus();
  });
}

// ─── Overview ──────────────────────────────────────────────────────────────────
function showOverview() {
  const prev = activeCat;
  activeCat  = null;

  transition('screen-detail', 'screen-overview', () => {
    if (prev) {
      const el = document.querySelector(`#legend [data-id="${prev}"]`);
      if (el) el.focus();
    }
  });
}

// ─── Screen transition ────────────────────────────────────────────────────────
function transition(fromId, toId, onDone) {
  const from = document.getElementById(fromId);
  const to   = document.getElementById(toId);

  from.classList.add('screen--exit');

  setTimeout(() => {
    from.classList.remove('active', 'screen--exit');
    from.setAttribute('aria-hidden', 'true');

    to.classList.add('active', 'screen--enter');
    to.removeAttribute('aria-hidden');

    if (onDone) onDone();

    setTimeout(() => to.classList.remove('screen--enter'), 300);
  }, 180);
}

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  drawRadar();
  buildLegend();
});
