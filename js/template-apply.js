/* ============================================================
   template-apply.js — applies __SITE_CONFIG (or live preview)

   Runs synchronously/early on every page so customized identity,
   copy, contact links, and projects reflect across the whole
   portfolio — whether hosted from a downloaded bundle or
   previewed live from template.html.
   ============================================================ */

(function () {
  const PREVIEW_KEY = 'sohin-template-preview-v1';
  const PROJECTS_KEY = 'sohin-template-projects-v1';

  function readJson(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  const base = window.__SITE_CONFIG || {};
  const preview = readJson(PREVIEW_KEY);
  const isPreview = !!(preview && preview.customized);
  const cfg = isPreview ? Object.assign({}, base, preview, { customized: true }) : base;

  window.__ACTIVE_SITE_CONFIG = cfg;
  window.__IS_TEMPLATE_PREVIEW = isPreview;

  /* Apply custom projects override if present in preview mode */
  const customProjects = isPreview ? readJson(PROJECTS_KEY) : null;
  if (customProjects && Array.isArray(customProjects.order) && customProjects.map) {
    window.__PROJECT_ORDER = customProjects.order;
    window.__PROJECTS = customProjects.map;
  }

  if (!cfg.customized) return;

  function applyThemeDefaults() {
    if (!isPreview) return;
    if (cfg.defaultTheme && window.__theme && window.__theme.apply) {
      try {
        if (!localStorage.getItem('sohin-theme-v1')) {
          window.__theme.apply(cfg.defaultTheme);
        }
      } catch (e) { /* ignore */ }
    }
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildCustomWordmarkSvg(text) {
    const label = (text || cfg.name || 'Portfolio').trim();
    const len = Math.max(label.length, 3);
    const viewW = Math.max(900, len * 155 + 120);
    const fontSize = label.length > 10 ? 150 : label.length > 6 ? 185 : 220;
    return (
      '<svg class="hero-mark hero-mark-custom" id="heroName" viewBox="0 0 ' + viewW + ' 320" ' +
      'role="img" aria-label="' + escapeHtml(label) + '" xmlns="http://www.w3.org/2000/svg">' +
      '<text x="50%" y="225" text-anchor="middle" ' +
      'font-family="\'Playfair Display\', Georgia, serif" font-style="italic" font-weight="500" ' +
      'font-size="' + fontSize + '" letter-spacing="-4" fill="currentColor">' +
      escapeHtml(label) +
      '</text>' +
      '</svg>'
    );
  }

  function applyToDom() {
    const page = document.body ? document.body.getAttribute('data-page') : '';

    /* Title & meta description */
    if (cfg.name) {
      const pageLabels = {
        home: cfg.name,
        projects: 'Projects — ' + cfg.name,
        about: 'About — ' + cfg.name,
        contact: 'Contact — ' + cfg.name,
        playground: 'Playground — ' + cfg.name,
        project: 'Project — ' + cfg.name,
        template: 'Use Template — ' + cfg.name,
      };
      if (pageLabels[page]) document.title = pageLabels[page];
      const meta = document.querySelector('meta[name="description"]');
      if (meta && cfg.role) {
        meta.setAttribute('content', cfg.name + ' — ' + cfg.role + (cfg.location ? ' (' + cfg.location + ')' : '') + '.');
      }
    }

    /* Header & footer name */
    document.querySelectorAll('.home-header .header-left .label').forEach((el) => {
      if (cfg.name) el.textContent = cfg.name;
    });
    document.querySelectorAll('footer > .label').forEach((el) => {
      if (cfg.name) el.textContent = cfg.name;
    });

    /* Hide "Use this template" everywhere on customized portfolios (owner-only feature) */
    if (cfg.customized && page !== 'template') {
      document.querySelectorAll('a[href="template.html"], .footer-template, .dock-template-link').forEach((el) => {
        el.remove();
      });
      const nav = document.querySelector('nav.main-nav');
      if (nav) {
        const count = nav.querySelectorAll('.nav-item').length;
        if (count > 0 && window.innerWidth > 820) {
          nav.style.gridTemplateColumns = 'repeat(' + count + ', minmax(0, 1fr))';
        }
      }
    }

    /* Home page */
    if (page === 'home') {
      const heroSec = document.querySelector('.hero');
      if (heroSec && cfg.name) heroSec.setAttribute('aria-label', cfg.name);

      const wordmarkText = (cfg.wordmark || cfg.name || '').trim();
      const heroName = document.getElementById('heroName');
      if (heroName && wordmarkText && wordmarkText.toLowerCase() !== 'sohin') {
        if (heroName.getAttribute('data-custom-wordmark') !== wordmarkText) {
          if (window.__wordmark && window.__wordmark.applyCustom) {
            window.__wordmark.applyCustom();
          } else if (heroName.parentNode) {
            heroName.outerHTML = buildCustomWordmarkSvg(wordmarkText);
          }
        }
      }

      const blurbs = document.querySelectorAll('.bottom .blurb p');
      if (blurbs[0] && cfg.blurbLeft) blurbs[0].textContent = cfg.blurbLeft;
      if (blurbs[1] && cfg.blurbRight) blurbs[1].textContent = cfg.blurbRight;

      const cap = document.querySelector('.hero-sub');
      if (cap && cfg.caption) {
        const index = cfg.caption.search(/\bextraordinary\b/i);
        if (index === -1) {
          cap.textContent = cfg.caption;
        } else {
          const crossed = document.createElement('s');
          crossed.textContent = cfg.caption.slice(index, index + 5);
          cap.replaceChildren(cfg.caption.slice(0, index), crossed, cfg.caption.slice(index + 5));
        }
      }
    }

    /* About page */
    if (page === 'about') {
      const big = document.querySelector('.about-body .big');
      if (big && cfg.aboutLead) big.textContent = cfg.aboutLead;

      const cols = document.querySelectorAll('.about-body .cols p');
      if (cols[0] && cfg.aboutBio1) cols[0].textContent = cfg.aboutBio1;
      if (cols[1] && cfg.aboutBio2) cols[1].textContent = cfg.aboutBio2;

      const orbitPath = document.querySelector('.portrait-orbit textPath');
      if (orbitPath && cfg.name) {
        orbitPath.textContent =
          cfg.name + ' · ' + (cfg.role || 'Developer') + ' · ' + (cfg.location || '') + ' · ';
      }

      const cap = document.querySelector('.portrait-cap');
      if (cap && cfg.location) cap.textContent = cap.dataset.loc = cfg.location;

      /* Swap portrait photo to crisp initials monogram when previewing another person */
      const portraitImg = document.querySelector('.portrait-img');
      if (portraitImg && cfg.name && cfg.name.toLowerCase() !== 'sohin santhosh') {
        const initials = cfg.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
        portraitImg.innerHTML =
          '<span style="display:grid;place-items:center;width:100%;height:100%;background:var(--ink);color:var(--bg);font-family:var(--serif);font-style:italic;font-size:52px;">' +
          escapeHtml(initials || 'P') + '</span>';
      }

      /* Replace hardcoded resume blocks if the custom config / uploaded resume provided them */
      const rz = document.querySelector('.rz');
      const hasCustomRz = (Array.isArray(cfg.skills) && cfg.skills.length) ||
        (Array.isArray(cfg.experience) && cfg.experience.length) ||
        (Array.isArray(cfg.education) && cfg.education.length) ||
        (Array.isArray(cfg.certifications) && cfg.certifications.length) ||
        (Array.isArray(cfg.achievements) && cfg.achievements.length);

      if (rz && hasCustomRz) {
        const blocks = [];
        if (Array.isArray(cfg.skills) && cfg.skills.length) {
          blocks.push(
            '<section class="rz-block"><h2 class="rz-h">Skills</h2>' +
            '<div class="rz-item"><div class="chips">' +
            cfg.skills.map((s) => '<span>' + escapeHtml(s) + '</span>').join('') +
            '</div></div></section>'
          );
        }
        const renderList = (heading, items) => {
          if (!Array.isArray(items) || !items.length) return;
          blocks.push(
            '<section class="rz-block"><h2 class="rz-h">' + escapeHtml(heading) + '</h2>' +
            items.map((it) => (
              '<div class="rz-item">' +
                '<div class="rz-head">' +
                  '<span class="rz-role">' + escapeHtml(it.title || it.name || '') + '</span>' +
                  (it.meta ? '<span class="rz-when">' + escapeHtml(it.meta) + '</span>' : '') +
                '</div>' +
                (it.desc ? '<p class="rz-desc">' + escapeHtml(it.desc) + '</p>' : '') +
              '</div>'
            )).join('') +
            '</section>'
          );
        };
        renderList('Experience', cfg.experience);
        renderList('Education', cfg.education);
        renderList('Certifications', cfg.certifications);
        renderList('Achievements', cfg.achievements);
        if (blocks.length) rz.innerHTML = blocks.join('');
      }

      const facts = document.querySelector('.about-facts');
      if (facts) {
        const rows = [];
        if (cfg.name) rows.push(['Name', escapeHtml(cfg.name)]);
        if (cfg.email || cfg.phone) {
          const contactParts = [];
          if (cfg.email) {
            contactParts.push('<a href="mailto:' + escapeHtml(cfg.email) + '">' + escapeHtml(cfg.email) + '</a>');
          }
          if (cfg.phone) contactParts.push(escapeHtml(cfg.phone));
          rows.push(['Contact', contactParts.join(' · ')]);
        }
        if (cfg.location) rows.push(['Location', escapeHtml(cfg.location)]);
        if (cfg.college) rows.push(['Education', escapeHtml(cfg.college)]);
        if (cfg.status) rows.push(['Status', escapeHtml(cfg.status)]);
        if (rows.length) {
          facts.innerHTML = rows
            .map((r) => '<div class="fact-row"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>')
            .join('');
        }
      }
    }

    /* Contact page */
    if (page === 'contact') {
      const emailLink = document.querySelector('.contact-body .email-link');
      if (emailLink && cfg.email) {
        emailLink.href = 'mailto:' + cfg.email;
        emailLink.textContent = cfg.email;
      }

      const phoneEl = document.querySelector('.contact-body .contact-phone');
      if (phoneEl) {
        const parts = [cfg.phone, cfg.location].filter(Boolean);
        phoneEl.textContent = parts.join(' · ');
      }

      const socials = document.querySelector('.contact-body .socials');
      if (socials) {
        const links = [];
        if (cfg.github) links.push('<a href="' + escapeHtml(cfg.github) + '" target="_blank" rel="noopener">GitHub</a>');
        if (cfg.linkedin) links.push('<a href="' + escapeHtml(cfg.linkedin) + '" target="_blank" rel="noopener">LinkedIn</a>');
        if (cfg.website) links.push('<a href="' + escapeHtml(cfg.website) + '" target="_blank" rel="noopener">Website</a>');
        socials.innerHTML = links.join('');
      }

      const cells = document.querySelectorAll('.contact-grid .contact-cell p');
      if (cells[0] && cfg.location) {
        cells[0].textContent = cfg.location + (cfg.timezone ? ' (' + cfg.timezone + ')' : '');
      }
      if (cells[1] && cfg.openTo) cells[1].textContent = cfg.openTo;
      if (cells[2] && cfg.bestFor) cells[2].textContent = cfg.bestFor;
      if (cells[3] && cfg.replies) cells[3].textContent = cfg.replies;
    }

    /* Preview banner when using localStorage live preview */
    if (isPreview && page !== 'template' && !document.getElementById('tplPreviewBar')) {
      const bar = document.createElement('div');
      bar.id = 'tplPreviewBar';
      bar.style.cssText =
        'position:fixed;bottom:18px;left:18px;z-index:9990;display:flex;align-items:center;gap:10px;' +
        'padding:8px 14px;border-radius:999px;background:var(--ink,#171411);color:var(--bg,#f3ede2);' +
        'font:500 12px/1.2 Manrope,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.18);';
      bar.innerHTML =
        '<span>Previewing your template</span>' +
        '<a href="template.html" style="color:inherit;text-decoration:underline;text-underline-offset:3px;">Edit</a>' +
        '<button type="button" id="tplExitPreview" style="background:none;border:0;color:inherit;opacity:.72;cursor:pointer;font:inherit;padding:0 2px;">Exit</button>';
      document.body.appendChild(bar);
      const exitBtn = document.getElementById('tplExitPreview');
      if (exitBtn) {
        exitBtn.addEventListener('click', () => {
          try {
            localStorage.removeItem(PREVIEW_KEY);
            localStorage.removeItem(PROJECTS_KEY);
          } catch (e) { /* ignore */ }
          location.reload();
        });
      }
    }
  }

  applyThemeDefaults();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyToDom, { once: true });
  } else {
    applyToDom();
  }
})();
