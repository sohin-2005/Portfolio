/* Project strands and the timeline monitor on the home page. */
(function () {
  const root = document.getElementById('tl');
  const projects = window.__PROJECTS;
  if (!root || !projects) return;

  const homeProjects = {
    fettle: {
      strand: 'Fettle',
      summary: 'Plans workouts around muscle recovery and shows which muscle groups are ready to train.',
      drawing: 'M11 25h5v18h-5z M18 19h6v30h-6z M24 34h42 M66 19h6v30h-6z M74 25h5v18h-5z M32 50l8-5 8 3 9-7',
    },
    bubble: {
      strand: 'Financial Bubble',
      summary: 'Combines market indicators and news sentiment to monitor bubble and crash risk in the Nifty 50.',
      drawing: 'M12 13v42h66 M15 42l12-7 10 3 11-22 11 7 7 20 12-5 M51 12h27 M51 50h11',
    },
    audixa: {
      strand: 'AUDIXA',
      summary: 'Extracts receipt details and checks expenses against company policy for approval or review.',
      drawing: 'M22 13h33v43l-6-4-5 4-6-4-5 4-6-4-5 4z M28 22h21 M28 28h16 M28 34h12 M50 42l9 8 15-20',
    },
    shipclean: {
      name: 'Shipclean',
      summary: 'Turns project ideas into structured briefs, matches clients with freelancers, and brings them into a shared workspace.',
      drawing: 'M11 17h24v34H11z M16 24h14 M16 31h9 M35 34h16 M45 29l6 5-6 5 M56 18h21v32H56z M56 25h21 M62 31h10 M62 39h10',
    },
    sentinel: {
      name: 'Sentinel',
    },
  };
  const useHomeProjects = projects === window.__DEFAULT_PROJECTS && !window.__ACTIVE_SITE_CONFIG?.customized;
  const order = useHomeProjects ? Object.keys(homeProjects) : window.__PROJECT_ORDER || Object.keys(projects);
  const entries = order.filter((slug) => projects[slug] || (useHomeProjects && homeProjects[slug])).map((slug) => ({
    slug,
    ...projects[slug],
    ...(useHomeProjects ? homeProjects[slug] : {}),
    url: projects[slug] ? 'project.html?p=' + encodeURIComponent(slug) : '',
  }));

  const plot = root.querySelector('.tl-plot');
  const monitor = root.querySelector('.tl-monitor');
  const status = monitor.querySelector('.tl-monitor-status');
  const record = monitor.querySelector('.tl-monitor-record');
  const name = monitor.querySelector('.tl-monitor-name');
  const detail = monitor.querySelector('.tl-monitor-detail');
  const drawing = monitor.querySelector('.tl-monitor-drawing');
  const link = monitor.querySelector('.tl-monitor-link');
  const clear = monitor.querySelector('.tl-monitor-close');
  const replay = root.querySelector('.tl-replay');
  let selected = -1;
  let hovered = -1;
  let focused = -1;

  const scene = window.PortfolioProjectThrone?.(plot, entries.length, () => {
    root.classList.add('tl-ready');
    status.textContent = 'Select a project strand';
  });
  const timelines = [...plot.querySelectorAll('.tl-timeline')];
  const buttons = entries.map((project, index) => {
    const button = timelines[index] || document.createElement('button');
    const label = project.strand || project.short || project.name;
    if (timelines[index]) {
      button.setAttribute('role', 'button');
      button.setAttribute('tabindex', '0');
    } else {
      button.type = 'button';
      button.className = 'tl-fallback-project';
      button.textContent = label;
      plot.appendChild(button);
    }
    button.dataset.slug = project.slug;
    button.setAttribute('aria-label', project.name);
    button.setAttribute('aria-controls', monitor.id);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch' || !root.classList.contains('tl-ready')) return;
      hovered = index;
      updateHighlight();
    });
    button.addEventListener('pointerleave', () => {
      if (hovered === index) hovered = -1;
      updateHighlight();
    });
    button.addEventListener('focus', () => {
      scene?.finish();
      hovered = -1;
      focused = index;
      updateHighlight();
    });
    button.addEventListener('blur', () => {
      if (focused === index) focused = -1;
      updateHighlight();
    });
    button.addEventListener('click', () => choose(index));
    return button;
  });

  function updateHighlight() {
    const active = hovered >= 0 ? hovered : focused >= 0 ? focused : -1;
    buttons.forEach((button, index) => {
      button.classList.toggle('is-active', active === index);
      button.classList.toggle('is-selected', selected === index);
      button.setAttribute('aria-pressed', String(selected === index));
    });
  }

  function clearSelection(returnFocus = false) {
    const previous = selected;
    selected = -1;
    link.hidden = true;
    link.removeAttribute('href');
    record.hidden = true;
    monitor.classList.remove('has-project-drawing');
    clear.hidden = true;
    status.hidden = false;
    status.textContent = root.classList.contains('tl-ready') ? 'Select a project strand' : 'Gathering strands';
    if (returnFocus && previous >= 0) buttons[previous].focus({ preventScroll: true });
    updateHighlight();
  }

  function showProject(index, reveal = true) {
    const project = entries[index];
    selected = index;
    name.textContent = project.name;
    detail.textContent = project.summary || project.tagline || 'Project details unavailable.';
    drawing.setAttribute('d', project.drawing || '');
    monitor.classList.toggle('has-project-drawing', Boolean(project.drawing));
    link.hidden = !project.url;
    if (project.url) link.href = project.url;
    else link.removeAttribute('href');
    status.hidden = true;
    record.hidden = false;
    clear.hidden = false;
    updateHighlight();

    if (reveal) {
      const bounds = monitor.getBoundingClientRect();
      if (bounds.top < 16 || bounds.bottom > window.innerHeight) {
        monitor.scrollIntoView({
          block: 'nearest',
          behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }
    }
  }

  function choose(index) {
    scene?.finish();
    if (index === selected) clearSelection();
    else showProject(index);
  }

  clear.addEventListener('click', () => clearSelection(true));
  replay.hidden = !scene;
  replay.addEventListener('click', () => {
    root.classList.remove('tl-ready');
    hovered = -1;
    clearSelection();
    scene.replay();
  });

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selected >= 0) {
      event.preventDefault();
      clearSelection(true);
      return;
    }
    const index = buttons.indexOf(event.target);
    if (index < 0) return;
    if ((event.key === 'Enter' || event.key === ' ') && timelines[index]) {
      event.preventDefault();
      choose(index);
      return;
    }
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + buttons.length) % buttons.length;
    buttons[next].focus();
    if (selected >= 0) showProject(next, false);
  });
})();
