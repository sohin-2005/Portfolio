/* ============================================================
   projects.js — Center Stage projects showcase

   Displays one project in the spotlight at a time with flanking
   prev/next arrows, keyboard arrow navigation, touch swipe, and
   a numbered selector dock below.
   ============================================================ */

(function () {
  const host = document.getElementById('projRail');
  if (!host) return;

  const ORDER = window.__PROJECT_ORDER || [];
  const DATA = window.__PROJECTS || {};
  const list = ORDER.map((slug) => ({ slug: slug, data: DATA[slug] })).filter((item) => item.data);
  if (!list.length) return;

  const stage = host.querySelector('.pr-cs-stage');
  const dock = host.querySelector('.pr-cs-dock');
  const prevBtn = host.querySelector('.pr-nav-prev');
  const nextBtn = host.querySelector('.pr-nav-next');
  if (!stage || !dock) return;

  let active = 0;

  if (list.length <= 1) {
    host.classList.add('is-single');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function renderDock() {
    dock.innerHTML = list.map((item, i) => {
      const name = item.data.short || item.data.name;
      const num = String(i + 1).padStart(2, '0');
      const on = i === active;
      return (
        '<button type="button" class="pr-cs-tab' + (on ? ' is-active' : '') + '"' +
        ' data-index="' + i + '" role="tab" aria-selected="' + on + '">' +
          '<b>' + num + '</b><span>' + esc(name) + '</span>' +
        '</button>'
      );
    }).join('');

    dock.querySelectorAll('.pr-cs-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextIdx = Number(btn.dataset.index);
        if (nextIdx === active) return;
        select(nextIdx, nextIdx > active ? 1 : -1);
      });
    });
  }

  function renderStage(dir) {
    const item = list[active];
    const p = item.data;
    const slug = item.slug;
    const name = p.short || p.name;
    const num = String(active + 1).padStart(2, '0');
    const total = String(list.length).padStart(2, '0');
    const when = p.when || p.year || '';
    const chips = (p.chips || []).slice(0, 6)
      .map((c) => '<li>' + esc(c) + '</li>').join('');

    const actions = [
      '<a class="pr-cs-btn pr-cs-btn-primary" href="project.html?p=' + esc(slug) + '">Case study <span aria-hidden="true">→</span></a>',
    ];
    if (p.links && p.links.live) {
      actions.push('<a class="pr-cs-btn" href="' + esc(p.links.live) + '" target="_blank" rel="noopener noreferrer">Live site <span aria-hidden="true">↗</span></a>');
    }
    if (p.links && p.links.repo) {
      actions.push('<a class="pr-cs-btn" href="' + esc(p.links.repo) + '" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>');
    }

    const slideX = dir < 0 ? '-14px' : '14px';
    const mediaHtml = p.liveEmbed
      ? (
        '<div class="pr-cs-shot is-embed">' +
          '<div class="pr-cs-embed-bar">' +
            '<span class="pr-cs-live-dot" aria-hidden="true"></span>' +
            '<span class="pr-cs-embed-url">' + esc((p.links && p.links.live) || p.liveEmbed) + '</span>' +
            '<a class="pr-cs-embed-open" href="' + esc((p.links && p.links.live) || p.liveEmbed) + '" target="_blank" rel="noopener noreferrer">Open ↗</a>' +
          '</div>' +
          '<iframe src="' + esc(p.liveEmbed) + '" title="' + esc(name) + ' live app" loading="lazy" allow="clipboard-read; clipboard-write" allowfullscreen></iframe>' +
        '</div>'
      )
      : (
        '<a class="pr-cs-shot" href="project.html?p=' + esc(slug) + '" aria-label="' + esc(name) + ': read the full case study">' +
          '<img src="assets/projects/web/' + esc(slug) + '-poster.jpg" alt="' + esc(name) + ' preview" decoding="async">' +
          '<div class="pr-cs-fallback" aria-hidden="true"><span>' + esc(name) + '</span></div>' +
          '<span class="pr-cs-hover"><span>Read case study ↗</span></span>' +
        '</a>'
      );

    stage.innerHTML =
      '<article class="pr-cs-card" style="--slide-x:' + slideX + '">' +
        mediaHtml +
        '<div class="pr-cs-info">' +
          '<div class="pr-cs-meta">' +
            '<span class="pr-cs-count">' + num + ' / ' + total + '</span>' +
            '<span>' + esc(when) + '</span>' +
          '</div>' +
          '<h3 class="pr-cs-name">' + esc(name) + '</h3>' +
          '<p class="pr-cs-cat">' + esc(p.cat) + '</p>' +
          (p.tagline ? '<p class="pr-cs-line">' + esc(p.tagline) + '</p>' : '') +
          (chips ? '<ul class="pr-cs-chips">' + chips + '</ul>' : '') +
          '<div class="pr-cs-actions">' + actions.join('') + '</div>' +
        '</div>' +
      '</article>';

    const img = stage.querySelector('img');
    if (img) {
      img.addEventListener('error', () => {
        const shot = img.closest('.pr-cs-shot');
        if (shot) shot.classList.add('is-bare');
      }, { once: true });
    }
  }

  function select(idx, dir) {
    active = (idx + list.length) % list.length;
    renderStage(dir);
    dock.querySelectorAll('.pr-cs-tab').forEach((btn, i) => {
      const on = i === active;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
  }

  if (prevBtn) prevBtn.addEventListener('click', () => select(active - 1, -1));
  if (nextBtn) nextBtn.addEventListener('click', () => select(active + 1, 1));

  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowLeft') select(active - 1, -1);
    if (e.key === 'ArrowRight') select(active + 1, 1);
  });

  // Touch / pointer swipe on stage
  let startX = null;
  stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) < 50) return;
    select(dx < 0 ? active + 1 : active - 1, dx < 0 ? 1 : -1);
  });

  renderDock();
  renderStage(1);
})();
