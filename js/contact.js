/* ============================================================
   contact.js — interactive line-drawn contact suite

   Switches between Mail (sends via FormSubmit.co AJAX with a
   clean mailto: fallback), LinkedIn profile card, GitHub profile
   card, and direct Phone card. Reads identity/links from
   window.__ACTIVE_SITE_CONFIG so customized builds stay in sync.
   ============================================================ */

(function () {
  const root = document.getElementById('ctSuite');
  if (!root) return;

  const cfg = window.__ACTIVE_SITE_CONFIG || window.__SITE_CONFIG || {};
  const email = cfg.email || 'sohinsanthosh.mec@gmail.com';
  const phone = cfg.phone || '+91 99476 83493';
  const phoneHref = 'tel:' + phone.replace(/[^\d+]/g, '');
  const linkedin = cfg.linkedin || 'https://www.linkedin.com/in/sohin-santhosh-b3a051291/';
  const github = cfg.github || 'https://github.com/sohin-2005';
  const ghUser = (github.split('/').filter(Boolean).pop() || 'sohin-2005');
  const fullName = cfg.name || 'Sohin Santhosh';
  const locationText = [cfg.location || 'Kochi, India', cfg.timezone || 'IST, UTC+5:30'].filter(Boolean).join(' · ');

  /* Populate dynamic text/links from site config */
  root.querySelectorAll('[data-ct-email]').forEach((el) => { el.textContent = email; });
  root.querySelectorAll('[data-ct-name]').forEach((el) => { el.textContent = fullName; });
  root.querySelectorAll('[data-ct-phone]').forEach((el) => { el.textContent = phone; });
  root.querySelectorAll('[data-ct-location]').forEach((el) => { el.textContent = locationText; });
  root.querySelectorAll('[data-ct-gh-user]').forEach((el) => { el.textContent = '@' + ghUser; });
  root.querySelectorAll('[data-ct-linkedin]').forEach((el) => { el.href = linkedin; });
  root.querySelectorAll('[data-ct-github]').forEach((el) => { el.href = github; });
  root.querySelectorAll('[data-ct-tel]').forEach((el) => { el.href = phoneHref; });

  /* Sync LinkedIn, GitHub & avatars when previewing another person's template */
  if (cfg.customized && fullName.toLowerCase() !== 'sohin santhosh') {
    const initials = fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'P';
    root.querySelectorAll('.ct-avatar').forEach((av) => {
      av.innerHTML =
        '<span style="display:grid;place-items:center;width:100%;height:100%;background:var(--ink);color:var(--bg);font-family:var(--serif);font-style:italic;font-size:28px;">' +
        initials + '</span>';
    });
    const meBadge = root.querySelector('.gm-me');
    if (meBadge) meBadge.textContent = initials.slice(0, 1);

    const liPanel = root.querySelector('#ctPanelLinkedin');
    if (liPanel) {
      const hl = liPanel.querySelector('.ct-headline');
      if (hl && cfg.role) hl.textContent = cfg.role;
      const sub = liPanel.querySelector('.ct-sub');
      if (sub) sub.textContent = (Array.isArray(cfg.skills) && cfg.skills.length) ? cfg.skills.slice(0, 6).join(' · ') : (cfg.aboutLead || '');
      const strip = liPanel.querySelector('.ct-meta-strip');
      if (strip) {
        const cells = [
          [cfg.college || 'Portfolio', 'Education / Org'],
          [cfg.location || 'Remote', 'Location'],
          [cfg.status || 'Open to connect', 'Status'],
        ];
        strip.innerHTML = cells.map(([a, b]) =>
          '<div class="ct-meta-cell"><strong></strong><span></span></div>'
        ).join('');
        strip.querySelectorAll('.ct-meta-cell').forEach((cell, i) => {
          cell.querySelector('strong').textContent = cells[i][0];
          cell.querySelector('span').textContent = cells[i][1];
        });
      }
    }

    const ghPanel = root.querySelector('#ctPanelGithub');
    if (ghPanel) {
      const bio = ghPanel.querySelector('.ct-headline');
      if (bio && (cfg.aboutLead || cfg.role)) bio.textContent = cfg.aboutLead || cfg.role;
      const reposBox = ghPanel.querySelector('.ct-repos');
      const order = window.__PROJECT_ORDER || [];
      const map = window.__PROJECTS || {};
      const items = order.slice(0, 3).map((slug) => ({ slug, p: map[slug] })).filter((x) => x.p);
      if (reposBox && items.length) {
        reposBox.innerHTML = '';
        items.forEach(({ slug, p }) => {
          const a = document.createElement('a');
          a.className = 'ct-repo';
          a.href = 'project.html?p=' + encodeURIComponent(slug);
          const strong = document.createElement('strong');
          strong.textContent = p.short || p.name;
          const span = document.createElement('span');
          span.textContent = p.tagline || p.cat || '';
          a.append(strong, span);
          reposBox.appendChild(a);
        });
      }
    }
  }

  /* ---------- Mode switcher ---------- */
  const tabs = [...root.querySelectorAll('.ct-mode[data-mode]')];
  const panels = [...root.querySelectorAll('.ct-win[data-panel]')];

  function showMode(mode) {
    tabs.forEach((tab) => {
      const on = tab.dataset.mode === mode;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
      tab.setAttribute('tabindex', on ? '0' : '-1');
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== mode;
    });
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => showMode(tab.dataset.mode));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = tabs[(idx + step + tabs.length) % tabs.length];
      next.focus();
      showMode(next.dataset.mode);
    });
  });

  /* ---------- Copy buttons ---------- */
  function wireCopy(selector, valueFn, idleLabel) {
    root.querySelectorAll(selector).forEach((btn) => {
      let timer = 0;
      btn.addEventListener('click', () => {
        const val = valueFn();
        const done = () => {
          btn.textContent = 'Copied ✓';
          clearTimeout(timer);
          timer = setTimeout(() => { btn.textContent = idleLabel; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(done).catch(done);
        } else {
          done();
        }
      });
    });
  }
  wireCopy('[data-copy-email]', () => email, 'Copy');
  wireCopy('[data-copy-phone]', () => phone, 'Copy number');
  wireCopy('[data-copy-linkedin]', () => linkedin, 'Copy link');

  /* ---------- Decorative GitHub activity grid ---------- */
  const contrib = root.querySelector('#ctContrib');
  if (contrib) {
    const pattern = [
      0, 1, 2, 1, 3, 2, 0, 1, 2, 3, 2, 1, 0, 2, 1, 3, 2, 0, 1, 3, 2, 1, 2, 3,
      1, 0, 1, 3, 2, 1, 2, 0, 1, 2, 3, 2, 1, 1, 2, 2, 3, 1, 0, 2, 3, 2, 1, 2,
      2, 1, 0, 2, 3, 3, 1, 2, 0, 3, 1, 2, 2, 0, 1, 3, 1, 2, 3, 1, 2, 3, 2, 1,
    ];
    const frag = document.createDocumentFragment();
    pattern.forEach((lvl) => {
      const cell = document.createElement('i');
      if (lvl) cell.className = 'l' + lvl;
      frag.appendChild(cell);
    });
    contrib.appendChild(frag);
  }

  /* ---------- Real email sending (Web3Forms + mailto fallback) ---------- */
  const web3formsKey = (cfg.web3formsKey || '').trim();
  const form = root.querySelector('#ctMailForm');
  const accessKeyIn = root.querySelector('#ctAccessKey');
  if (accessKeyIn) accessKeyIn.value = web3formsKey;
  const statusEl = root.querySelector('#ctMailStatus');
  const sendBtn = root.querySelector('#ctMailSend');
  const fallbackLink = root.querySelector('#ctMailFallback');
  const composeView = root.querySelector('#gmComposeView');
  const sentView = root.querySelector('#gmSentView');
  const sentList = root.querySelector('#gmSentList');
  const sentCount = root.querySelector('#gmSentCount');
  const composeBtn = root.querySelector('#gmComposeBtn');
  const discardBtn = root.querySelector('#gmDiscard');
  const navItems = [...root.querySelectorAll('.gm-nav-item[data-gm-view]')];
  const sentMessages = [];

  function setMailView(view) {
    const showSent = view === 'sent';
    if (composeView) composeView.hidden = showSent;
    if (sentView) sentView.hidden = !showSent;
    navItems.forEach((item) => {
      item.classList.toggle('is-active', item.dataset.gmView === view && (view !== 'compose' || item.textContent.includes('Inbox')));
    });
  }

  navItems.forEach((item) => {
    item.addEventListener('click', () => setMailView(item.dataset.gmView));
  });
  if (composeBtn) {
    composeBtn.addEventListener('click', () => {
      setMailView('compose');
      const msg = root.querySelector('#ctMessage');
      if (msg) msg.focus();
    });
  }

  function renderSent() {
    if (!sentList || !sentCount) return;
    sentCount.textContent = String(sentMessages.length);
    sentCount.hidden = sentMessages.length === 0;
    if (!sentMessages.length) return;
    sentList.innerHTML = '';
    sentMessages.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'gm-sent-item';
      const who = document.createElement('strong');
      who.textContent = item.subject;
      const snippet = document.createElement('span');
      snippet.textContent = 'To ' + email + ' — ' + item.message;
      const time = document.createElement('time');
      time.textContent = item.time;
      row.append(who, snippet, time);
      sentList.appendChild(row);
    });
  }

  function buildMailto(name, sender, subject, message) {
    const body = message + (name || sender ? '\n\n— ' + [name, sender].filter(Boolean).join(' · ') : '');
    return 'mailto:' + encodeURIComponent(email) +
      '?subject=' + encodeURIComponent(subject || 'Hello from your portfolio') +
      '&body=' + encodeURIComponent(body);
  }

  if (form) {
    const nameIn = form.querySelector('#ctName');
    const fromIn = form.querySelector('#ctFrom');
    const subjIn = form.querySelector('#ctSubject');
    const msgIn = form.querySelector('#ctMessage');

    const updateFallback = () => {
      if (fallbackLink) {
        fallbackLink.href = buildMailto(
          nameIn.value.trim(),
          fromIn.value.trim(),
          subjIn.value.trim(),
          msgIn.value.trim()
        );
      }
    };
    [nameIn, fromIn, subjIn, msgIn].forEach((el) => el.addEventListener('input', updateFallback));
    updateFallback();

    if (discardBtn) {
      discardBtn.addEventListener('click', () => {
        form.reset();
        updateFallback();
        statusEl.className = 'ct-status';
        statusEl.textContent = 'Draft cleared.';
      });
    }

    if (!web3formsKey) {
      statusEl.textContent = 'Add web3formsKey in js/site-config.js to enable direct send.';
      if (fallbackLink) fallbackLink.hidden = false;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameIn.value.trim();
      const sender = fromIn.value.trim();
      const subject = subjIn.value.trim() || 'Hello from your portfolio';
      const message = msgIn.value.trim();

      if (!sender || !message) {
        statusEl.className = 'ct-status is-err';
        statusEl.textContent = 'Please add your email and a short message.';
        return;
      }

      if (!web3formsKey) {
        updateFallback();
        statusEl.className = 'ct-status is-err';
        statusEl.textContent = 'Paste your Web3Forms key into js/site-config.js (or use Mail app ↗).';
        if (fallbackLink) fallbackLink.hidden = false;
        return;
      }

      updateFallback();
      sendBtn.disabled = true;
      sendBtn.textContent = 'Sending…';
      statusEl.className = 'ct-status';
      statusEl.textContent = 'Sending to ' + email + '…';

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: web3formsKey,
          name: name || 'Portfolio visitor',
          email: sender,
          replyto: sender,
          subject: subject,
          from_name: 'Portfolio Mail',
          message: message,
        }),
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.success) {
            throw new Error(data.message || ('Send failed (' + res.status + ')'));
          }
          sentMessages.unshift({
            subject: subject,
            message: message,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });
          renderSent();
          statusEl.className = 'ct-status is-ok';
          statusEl.textContent = 'Sent ✓ Added to Sent folder.';
          form.reset();
          updateFallback();
        })
        .catch((err) => {
          const msg = String((err && err.message) || '');
          statusEl.className = 'ct-status is-err';
          statusEl.textContent = msg || 'Direct send failed — use "Mail app ↗".';
          if (fallbackLink) fallbackLink.hidden = false;
        })
        .finally(() => {
          sendBtn.disabled = false;
          sendBtn.textContent = 'Send';
        });
    });
  }
})();
