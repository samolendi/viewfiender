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

// ─── Sheet state ──────────────────────────────────────────────────────────────
let sheetOpen        = false;
let sheetCatId       = null;
let savedScrollY     = 0;
let sheetOpenedAt    = 0; // timestamp of last open, to guard against immediate close

// ─── Draw radar ───────────────────────────────────────────────────────────────
function drawRadar() {
  const svg = document.getElementById('radar-svg');
  svg.innerHTML = '';

  // ── Grid ────────────────────────────────────────────────────────────────────
  const gridG = svgEl('g', { class: 'grid-layer' });

  for (let i = 0; i < N; i++) {
    const end = polarPt(i, CFG.maxR);
    gridG.appendChild(svgEl('line', {
      x1: CFG.cx, y1: CFG.cy,
      x2: end.x,  y2: end.y,
      class: 'axis-line',
    }));
  }

  for (let ring = 1; ring <= CFG.rings; ring++) {
    const r   = (ring / CFG.scale) * CFG.maxR;
    const pts = Array.from({ length: N }, (_, i) => polarPt(i, r));
    const cls = ring === CFG.rings ? 'grid-ring outer' : 'grid-ring';
    gridG.appendChild(svgEl('polygon', { points: polyStr(pts), class: cls }));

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
  const hitsG = svgEl('g', { class: 'hits-layer' });
  const dotsG = svgEl('g', { class: 'dots-layer' });

  SKILLS_DATA.forEach((cat, i) => {
    const pt  = scorePt(i, cat.score);
    const del = 600 + i * 80;

    const hit = svgEl('circle', {
      cx: pt.x, cy: pt.y,
      r:  CFG.hitR,
      class: 'hit-target',
      tabindex: '0',
      role: 'button',
      'aria-label': `${cat.label}, interest score ${cat.score.toFixed(1)} out of 5. Press Enter to see subcategories.`,
      'data-id': cat.id,
    });
    hitsG.appendChild(hit);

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

  requestAnimationFrame(() => {
    svg.querySelectorAll('.data-dot').forEach((dot, i) => {
      const del = 600 + i * 80;
      setTimeout(() => {
        dot.style.animation = 'dotPop 400ms cubic-bezier(0.34,1.56,0.64,1) forwards';
      }, del);
    });
  });

  // ── Axis labels ─────────────────────────────────────────────────────────────
  const labelsG = svgEl('g', { class: 'labels-layer' });

  SKILLS_DATA.forEach((cat, i) => {
    const a  = axisAngle(i);
    const lx = CFG.cx + CFG.labelR * Math.cos(a);
    const ly = CFG.cy + CFG.labelR * Math.sin(a);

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

  attachEvents();
}

// ─── Events ───────────────────────────────────────────────────────────────────
function attachEvents() {
  const svg = document.getElementById('radar-svg');

  svg.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-id]');
    if (!el) return;
    onHover(el.dataset.id);
  });

  svg.addEventListener('mouseout', e => {
    const el   = e.target.closest('[data-id]');
    const toEl = e.relatedTarget?.closest('[data-id]');
    if (!el) return;
    if (toEl?.dataset?.id !== el.dataset.id) onLeave(el.dataset.id);
  });

  svg.addEventListener('click', e => {
    const el = e.target.closest('[data-id]');
    if (el) openSheet(el.dataset.id);
  });

  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest('[data-id]');
    if (el) { e.preventDefault(); openSheet(el.dataset.id); }
  });

  // Legend clicks
  document.getElementById('legend').addEventListener('click', e => {
    const el = e.target.closest('[data-id]');
    if (el) openSheet(el.dataset.id);
  });

  // Sheet close button
  document.getElementById('sheet-close').addEventListener('click', closeSheet);

  // Close on outside click (capture phase so it runs before other handlers)
  document.addEventListener('click', e => {
    if (!sheetOpen) return;
    if (Date.now() - sheetOpenedAt < 300) return;  // ignore clicks within 300ms of opening
    const sheet = document.getElementById('sheet');
    if (sheet.contains(e.target)) return;          // inside sheet — ignore
    if (e.target.closest('[data-id]')) return;      // category click — openSheet handles it
    closeSheet();
  }, true);
}

// ─── Hover ────────────────────────────────────────────────────────────────────
function onHover(id) {
  const cat = catById(id);
  if (!cat) return;

  dotEl(id)?.classList.add('data-dot--active');
  labelEl(id)?.classList.add('axis-label--active');

  const svg    = document.getElementById('radar-svg');
  const svgBB  = svg.getBoundingClientRect();
  const i      = SKILLS_DATA.findIndex(c => c.id === id);
  const pt     = scorePt(i, cat.score);
  const scaleX = svgBB.width  / CFG.vbW;
  const scaleY = svgBB.height / CFG.vbH;

  showTooltip(cat,
    svgBB.left + pt.x * scaleX,
    svgBB.top  + pt.y * scaleY
  );
}

function onLeave(id) {
  dotEl(id)?.classList.remove('data-dot--active');
  labelEl(id)?.classList.remove('axis-label--active');
  hideTooltip();
}

function dotEl(id)   { return document.querySelector(`.data-dot[data-id="${id}"]`); }
function labelEl(id) { return document.querySelector(`.axis-label[data-id="${id}"]`); }
function catById(id) { return SKILLS_DATA.find(c => c.id === id) || null; }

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
      style="--item-color:${cat.color}"
      aria-label="${cat.label}: ${cat.score.toFixed(1)} out of 5"
    >
      <span class="legend-dot" style="background:${cat.color}" aria-hidden="true"></span>
      <span class="legend-name">${cat.label}</span>
      <span class="legend-score">${cat.score.toFixed(1)}</span>
    </button>
  `).join('');
}

// ─── Selected state (legend + label highlight) ────────────────────────────────
function setSelected(id) {
  // Legend items
  document.querySelectorAll('.legend-item').forEach(el => {
    el.classList.toggle('legend-item--selected', el.dataset.id === id);
  });
  // Axis labels
  document.querySelectorAll('.axis-label').forEach(el => {
    el.classList.toggle('axis-label--selected', el.dataset.id === id);
  });
}

function clearSelected() {
  document.querySelectorAll('.legend-item--selected, .axis-label--selected')
    .forEach(el => el.classList.remove('legend-item--selected', 'axis-label--selected'));
}

// ─── Sheet: populate ──────────────────────────────────────────────────────────
function populateSheet(cat) {
  document.getElementById('sheet-dot').style.background = cat.color;
  document.getElementById('sheet-name').textContent     = cat.label;
  document.getElementById('sheet-desc').textContent     = cat.description;

  document.getElementById('sheet-bars').innerHTML = cat.subcategories.map((sub, idx) => `
    <div class="bar-row" role="listitem" style="animation-delay:${40 + idx * 50}ms">
      <div class="bar-label">${sub.label}</div>
      <div class="bar-track" aria-hidden="true">
        <div class="bar-fill"
          style="--w:${(sub.score / 5) * 100}%; --bar-color:${cat.color}; animation-delay:${60 + idx * 50}ms">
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
}

// ─── Sheet: open ──────────────────────────────────────────────────────────────
function openSheet(id) {
  const cat    = catById(id);
  if (!cat) return;

  const wasOpen = sheetOpen;
  const sameId  = sheetCatId === id;

  if (sameId && wasOpen) return; // no-op: already showing this category

  sheetCatId = id;
  sheetOpen  = true;
  hideTooltip();

  populateSheet(cat);
  setSelected(id);

  const sheet = document.getElementById('sheet');

  if (!wasOpen) {
    // First open: save scroll position, scroll to top, slide up
    savedScrollY  = window.scrollY;
    sheetOpenedAt = Date.now();
    sheet.setAttribute('aria-hidden', 'false');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    requestAnimationFrame(() => sheet.classList.add('sheet--open'));
  } else {
    // Switching category: flash content, no re-slide
    sheet.classList.add('sheet--updating');
    setTimeout(() => sheet.classList.remove('sheet--updating'), 150);
  }
}

// ─── Sheet: close ─────────────────────────────────────────────────────────────
function closeSheet() {
  if (!sheetOpen) return;
  sheetOpen  = false;
  sheetCatId = null;

  const sheet = document.getElementById('sheet');
  sheet.classList.remove('sheet--open');
  sheet.setAttribute('aria-hidden', 'true');
  clearSelected();

  // Restore scroll after the slide-out animation finishes
  setTimeout(() => {
    window.scrollTo({ top: savedScrollY, behavior: 'smooth' });
  }, 320);
}

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  drawRadar();
  buildLegend();
});
