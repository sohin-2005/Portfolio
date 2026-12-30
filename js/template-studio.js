/* ============================================================
   template-studio.js — simplified portfolio customizer with:
   1. Local resume upload & parsing (.pdf via pdf.js, .txt/.md)
   2. One-click GitHub profile & repository import
   3. Simple home caption editing + live preview & .zip export
   ============================================================ */

(function () {
  const PREVIEW_KEY = 'sohin-template-preview-v1';
  const PROJECTS_KEY = 'sohin-template-projects-v1';

  const baseCfg = window.__ACTIVE_SITE_CONFIG || window.__SITE_CONFIG || {};
  const defaultOrder = window.__PROJECT_ORDER || window.__DEFAULT_PROJECT_ORDER || [];
  const defaultMap = window.__PROJECTS || window.__DEFAULT_PROJECTS || {};

  const FIELDS = [
    'name', 'wordmark', 'role', 'location', 'timezone',
    'blurbLeft', 'blurbRight', 'caption',
    'aboutLead', 'aboutBio1', 'college', 'status',
    'email', 'phone', 'github', 'linkedin', 'website',
  ];

  let state = {
    name: baseCfg.name || '',
    wordmark: baseCfg.wordmark || '',
    role: baseCfg.role || '',
    location: baseCfg.location || '',
    timezone: baseCfg.timezone || '',
    blurbLeft: baseCfg.blurbLeft || '',
    blurbRight: baseCfg.blurbRight || '',
    caption: baseCfg.caption || '',
    aboutLead: baseCfg.aboutLead || '',
    aboutBio1: baseCfg.aboutBio1 || '',
    aboutBio2: '',
    college: baseCfg.college || '',
    status: baseCfg.status || '',
    email: baseCfg.email || '',
    phone: baseCfg.phone || '',
    github: baseCfg.github || '',
    linkedin: baseCfg.linkedin || '',
    website: baseCfg.website || '',
    openTo: baseCfg.openTo || '',
    bestFor: baseCfg.bestFor || '',
    replies: baseCfg.replies || '',
    defaultTheme: baseCfg.defaultTheme || 'linen',
    defaultScenery: baseCfg.defaultScenery || 'eco',
  };

  let projects = defaultOrder.map((slug) => {
    const p = defaultMap[slug] || {};
    return {
      slug: slug,
      name: p.name || '',
      cat: p.cat || '',
      year: p.year || '',
      when: p.when || '',
      role: p.role || '',
      tagline: p.tagline || '',
      chips: Array.isArray(p.chips) ? p.chips.join(', ') : '',
      overview: Array.isArray(p.overview) ? p.overview.join('\n\n') : (p.overview || ''),
      challenge: p.challenge || '',
      solution: p.solution || '',
      live: (p.links && p.links.live) || '',
      repo: (p.links && p.links.repo) || '',
      type: p.type || 'finance',
      stats: Array.isArray(p.stats) ? p.stats : [],
      shots: Array.isArray(p.shots) ? p.shots : ['Overview', 'Interface', 'Details'],
    };
  });

  function slugify(str) {
    return String(str || 'project')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project';
  }

  function setStatus(msg) {
    const el = document.getElementById('tplStatus');
    if (el) el.textContent = msg || '';
  }

  function setNote(id, msg, kind) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'tpl-inline-note' + (kind ? ' is-' + kind : '');
  }

  function setField(key, val) {
    if (val === undefined || val === null) return;
    state[key] = String(val);
    const el = document.getElementById('f_' + key);
    if (el) el.value = state[key];
  }

  function syncAllFields() {
    FIELDS.forEach((key) => {
      const el = document.getElementById('f_' + key);
      if (el) el.value = state[key] || '';
    });
    const meta = document.getElementById('tplSummaryMeta');
    if (meta) meta.textContent = projects.length + ' projects';
  }

  /* ---------- Bind basic fields ---------- */
  FIELDS.forEach((key) => {
    const el = document.getElementById('f_' + key);
    if (!el) return;
    el.value = state[key] || '';
    el.addEventListener('input', () => {
      state[key] = el.value;
    });
  });

  /* ---------- 01. Resume Upload & Local Parsing ---------- */
  const dropZone = document.getElementById('tplDrop');
  const resumeInput = document.getElementById('tplResumeFile');
  const dropTitle = document.getElementById('tplDropTitle');
  const dropSub = document.getElementById('tplDropSub');

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('PDF parser failed to initialize'));
        }
      };
      script.onerror = () => reject(new Error('Could not load PDF parser (check connection)'));
      document.head.appendChild(script);
    });
  }

  async function extractResumeText(file) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) return file.text();
    const pdfjs = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: buf }).promise;
    const pages = [];
    for (let i = 1; i <= Math.min(doc.numPages, 4); i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      let lastY = null;
      let line = '';
      const lines = [];
      content.items.forEach((item) => {
        const y = Math.round(item.transform[5]);
        if (lastY !== null && Math.abs(y - lastY) > 6) {
          if (line.trim()) lines.push(line.trim());
          line = '';
        }
        line += (line ? ' ' : '') + item.str;
        lastY = y;
      });
      if (line.trim()) lines.push(line.trim());
      pages.push(lines.join('\n'));
    }
    return pages.join('\n');
  }

  function extractSections(lines) {
    const headers = [
      { key: 'summary', re: /^(?:professional\s+)?(?:summary|about|objective|profile)\b/i },
      { key: 'skills', re: /^(?:technical\s+)?skills(?:\s*[&and]+\s*interests)?\b/i },
      { key: 'experience', re: /^(?:work\s+|professional\s+)?experience\b/i },
      { key: 'projects', re: /^(?:selected\s+|key\s+|personal\s+|academic\s+)?projects\b/i },
      { key: 'education', re: /^education\b/i },
      { key: 'certs', re: /^(?:courses\s*[&and]+\s*)?certifications?\b/i },
      { key: 'achievements', re: /^(?:achievements|awards|honors)(?:\s*[&and]+\s*activities)?\b/i },
      { key: 'references', re: /^references\b/i },
    ];
    const map = {};
    let current = null;
    for (const rawLine of lines) {
      const clean = rawLine.replace(/^[-•·*\s]+/, '').trim();
      const hit = clean.length <= 42 && headers.find((h) => h.re.test(clean));
      if (hit) {
        current = hit.key;
        if (!map[current]) map[current] = [];
        continue;
      }
      if (current) map[current].push(rawLine);
    }
    return map;
  }

  function parseSkills(sectionLines) {
    const out = [];
    const seen = new Set();
    for (const line of sectionLines || []) {
      const stripped = line.replace(/^[-•·*\s]+/, '').replace(/^[A-Za-z &/]+:\s*/, '');
      if (/^(communication|teamwork|adaptability|time management|attention to detail|soft skills)/i.test(line)) continue;
      stripped.split(/[,|·;]/).forEach((tok) => {
        const s = tok.trim();
        const k = s.toLowerCase();
        if (s && s.length <= 28 && !seen.has(k) && !/^(hobbies|badminton|fitness)/i.test(s)) {
          seen.add(k);
          out.push(s);
        }
      });
    }
    return out.slice(0, 14);
  }

  function parseResumeProjects(sectionLines) {
    if (!sectionLines || !sectionLines.length) return [];
    const items = [];
    let cur = null;

    const flush = () => {
      if (!cur || !cur.name) return;
      const desc = cur.desc.join(' ').trim();
      const chips = cur.chips.length ? cur.chips : [];
      items.push({
        slug: slugify(cur.name),
        name: cur.name,
        cat: chips[0] ? chips[0] + ' Project' : 'Project',
        year: cur.when || '',
        when: cur.when || String(new Date().getFullYear()),
        role: cur.role || 'Developer',
        tagline: desc ? desc.split(/(?<=[.!?])\s+/)[0].slice(0, 140) : 'Built from resume.',
        chips: chips.join(', '),
        overview: desc || 'Project details imported from uploaded resume.',
        challenge: '',
        solution: '',
        live: cur.live || '',
        repo: cur.repo || '',
        cover: false,
        poster: false,
        liveEmbed: '',
        type: 'finance',
        stats: chips.length ? [{ n: String(chips.length), l: 'technologies' }] : [],
        shots: [],
      });
      cur = null;
    };

    for (const raw of sectionLines) {
      const line = raw.replace(/\s+/g, ' ').trim();
      if (!line) continue;

      const techMatch = line.match(/^(?:[-•·*]\s*)?(?:technologies(?:\s+used)?|tech(?:\s+stack)?|stack|built with|tools)\s*:\s*(.+)$/i);
      if (techMatch && cur) {
        techMatch[1].split(/[,|·/]/).forEach((t) => {
          const s = t.trim();
          if (s && s.length <= 28 && !cur.chips.includes(s)) cur.chips.push(s);
        });
        continue;
      }

      const urlMatch = line.match(/https?:\/\/\S+/);
      if (urlMatch && cur) {
        if (/github\.com/i.test(urlMatch[0])) cur.repo = urlMatch[0].replace(/[.,;)]+$/, '');
        else cur.live = urlMatch[0].replace(/[.,;)]+$/, '');
      }

      // Bullet or short header line starting a new project
      const isBullet = /^[•▪◦\-*]\s*/.test(raw);
      const stripped = line.replace(/^[•▪◦\-*]\s*/, '').replace(/\s+Team Size:.*$/i, '').trim();
      const looksLikeRoleOnly = /^(full[\s-]?stack|ml|ai|backend|frontend|software|mobile|data|lead|ui\/ux)\s*(developer|engineer|designer|intern)\b/i.test(stripped) ||
        /^\d+\s*(months?|weeks?|years?|days?)$/i.test(stripped) ||
        /^ongoing$/i.test(stripped);

      if (looksLikeRoleOnly && cur) {
        if (/developer|engineer|designer|intern/i.test(stripped)) cur.role = stripped.replace(/\s+\d+\s*(months?|weeks?).*$/i, '').trim();
        else cur.when = stripped;
        continue;
      }

      const looksLikeTitle = (isBullet || (!cur && stripped.length <= 72)) &&
        stripped.length >= 2 && stripped.length <= 72 &&
        !/[.!?]$/.test(stripped) &&
        !/^(developed|built|created|implemented|designed|executed|worked|trained|managed|led)\b/i.test(stripped);

      if (looksLikeTitle) {
        flush();
        const parts = stripped.split(/\s+[|—–]\s+/);
        cur = { name: parts[0].trim(), role: '', when: '', chips: [], desc: [], live: '', repo: '' };
        if (parts[1] && parts[1].length <= 40) cur.when = parts[1].trim();
      } else if (cur) {
        cur.desc.push(stripped);
      }
    }
    flush();
    return items.slice(0, 8);
  }

  function parseSimpleList(sectionLines, max) {
    const out = [];
    let cur = null;
    for (const raw of sectionLines || []) {
      const line = raw.replace(/\s+/g, ' ').trim();
      if (!line || /^hobbies\b/i.test(line)) continue;
      const isBullet = /^[•▪◦\-*]\s*/.test(raw);
      const clean = line.replace(/^[•▪◦\-*]\s*/, '').trim();
      if (isBullet || !cur) {
        if (cur) out.push(cur);
        const parts = clean.split(/\s+(?:\||—|–)\s+/);
        cur = { title: parts[0].trim(), meta: parts.slice(1).join(' · ').trim(), desc: '' };
      } else if (!cur.desc) {
        cur.desc = clean;
      } else if (cur.desc.length < 180) {
        cur.desc += ' ' + clean;
      }
    }
    if (cur) out.push(cur);
    return out.slice(0, max || 6);
  }

  function parseResumeText(raw) {
    const text = String(raw || '').replace(/\r/g, '\n');
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const sections = extractSections(lines);
    const found = [];

    // Name: first short alphabetic line that isn't a section header
    const first = lines.find((l) =>
      l.length >= 3 && l.length <= 42 &&
      /^[A-Za-z][A-Za-z\s.'-]+$/.test(l) &&
      !/^(resume|cv|curriculum|contact|summary|education|skills|experience|projects)/i.test(l)
    );
    if (first) {
      const pretty = first === first.toUpperCase()
        ? first.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
        : first;
      setField('name', pretty);
      setField('wordmark', pretty.split(/\s+/)[0]);
      found.push('name');
    }

    const emailMatch = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    if (emailMatch) {
      setField('email', emailMatch[0]);
      found.push('email');
    }

    const phoneMatch = text.match(/(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,6}/);
    if (phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 10) {
      setField('phone', phoneMatch[0].trim());
      found.push('phone');
    }

    const ghMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]+)/i);
    const detectedGhUser = ghMatch ? ghMatch[1] : '';
    if (detectedGhUser) {
      setField('github', 'https://github.com/' + detectedGhUser);
      found.push('GitHub');
    }

    const liMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([A-Za-z0-9%-]+)/i);
    if (liMatch) {
      setField('linkedin', 'https://www.linkedin.com/in/' + liMatch[1] + '/');
      found.push('LinkedIn');
    }

    const roleLine = lines.find((l) =>
      l.length >= 6 && l.length <= 72 &&
      /(engineer|developer|designer|student|undergraduate|scientist|architect|intern)/i.test(l) &&
      !/^•|@/.test(l)
    );
    if (roleLine) {
      setField('role', roleLine.replace(/^[-•·]\s*/, ''));
      setField('aboutLead', roleLine.replace(/^[-•·]\s*/, '') + ' building thoughtful software.');
      found.push('role');
    }

    const eduLine = lines.find((l) =>
      /(university|college|institute of technology|school of)/i.test(l) && l.length <= 90
    );
    if (eduLine) {
      setField('college', eduLine.replace(/^[-•·]\s*/, '').replace(/\s+\d\.\d+.*$/, '').trim());
      found.push('education');
    }

    if (sections.summary && sections.summary.length) {
      const bio = sections.summary.slice(0, 3).join(' ').slice(0, 260);
      if (bio.length > 20) {
        setField('aboutBio1', bio);
        found.push('bio');
      }
    }

    const parsedSkills = parseSkills(sections.skills);
    if (parsedSkills.length) {
      state.skills = parsedSkills;
      found.push(parsedSkills.length + ' skills');
    }

    const parsedProjects = parseResumeProjects(sections.projects);
    if (parsedProjects.length) {
      projects = parsedProjects;
      renderProjects();
      found.push(parsedProjects.length + ' projects');
    }

    const parsedExp = parseSimpleList(sections.experience, 5);
    if (parsedExp.length) {
      state.experience = parsedExp;
      found.push('experience');
    }

    const parsedEdu = parseSimpleList(sections.education, 4);
    if (parsedEdu.length) state.education = parsedEdu;

    const parsedCerts = parseSimpleList(sections.certs, 6);
    if (parsedCerts.length) state.certifications = parsedCerts;

    const parsedAch = parseSimpleList(sections.achievements, 4);
    if (parsedAch.length) state.achievements = parsedAch;

    syncAllFields();
    return { found: found, ghUser: detectedGhUser, hasResumeProjects: parsedProjects.length > 0 };
  }

  async function importGithubInBackground(user, mergeWithExisting) {
    if (!user) return 0;
    try {
      const [profileRes, reposRes] = await Promise.all([
        fetch('https://api.github.com/users/' + encodeURIComponent(user)),
        fetch('https://api.github.com/users/' + encodeURIComponent(user) + '/repos?sort=updated&per_page=12'),
      ]);
      if (!profileRes.ok) return 0;
      const profile = await profileRes.json();
      const repos = reposRes.ok ? await reposRes.json() : [];

      setField('github', profile.html_url || ('https://github.com/' + user));
      if (profile.name && (!state.name || state.name === baseCfg.name)) {
        setField('name', profile.name);
        setField('wordmark', profile.name.split(/\s+/)[0]);
      }
      if (profile.location && (!state.location || state.location === baseCfg.location)) {
        setField('location', profile.location);
      }
      if (profile.blog && !state.website) {
        setField('website', /^https?:\/\//i.test(profile.blog) ? profile.blog : 'https://' + profile.blog);
      }
      if (profile.bio && (!state.aboutLead || state.aboutLead === baseCfg.aboutLead)) {
        setField('aboutLead', profile.bio);
      }

      const picked = Array.isArray(repos)
        ? repos
            .filter((r) => !r.fork && !r.archived)
            .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
            .slice(0, 6)
        : [];

      if (picked.length) {
        const ghProjects = picked.map((r) => {
          const chips = [];
          if (r.language) chips.push(r.language);
          if (Array.isArray(r.topics)) chips.push(...r.topics.slice(0, 3));
          const yr = r.pushed_at ? String(new Date(r.pushed_at).getFullYear()) : String(new Date().getFullYear());
          return {
            slug: slugify(r.name),
            name: r.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            cat: r.language || 'Repository',
            year: (r.stargazers_count ? r.stargazers_count + ' stars' : 'GitHub'),
            when: yr,
            role: 'Creator',
            tagline: r.description || ('Built with ' + (r.language || 'code') + '.'),
            chips: chips.join(', '),
            overview: r.description || ('Open-source repository on GitHub (@' + user + ').'),
            challenge: '',
            solution: '',
            live: r.homepage || '',
            repo: r.html_url || '',
            cover: false,
            poster: false,
            liveEmbed: '',
            type: 'finance',
            stats: [
              { n: String(r.stargazers_count || 0), l: 'stars' },
              { n: String(r.forks_count || 0), l: 'forks' },
            ],
            shots: [],
          };
        });

        if (mergeWithExisting && projects.length) {
          const existingSlugs = new Set(projects.map((p) => slugify(p.name)));
          ghProjects.forEach((gp) => {
            if (!existingSlugs.has(slugify(gp.name)) && projects.length < 8) {
              projects.push(gp);
            }
          });
        } else {
          projects = ghProjects;
        }
        renderProjects();
      }
      syncAllFields();
      return picked.length;
    } catch (e) {
      return 0;
    }
  }

  async function handleResumeFile(file) {
    if (!file) return;
    setNote('tplResumeStatus', 'Reading ' + file.name + '…');
    try {
      const text = await extractResumeText(file);
      const result = parseResumeText(text);
      const found = result.found;
      if (dropZone) dropZone.classList.add('is-done');
      if (dropTitle) dropTitle.textContent = file.name;
      if (dropSub) dropSub.textContent = 'Parsed locally — click or drop another file to replace.';

      if (result.ghUser) {
        setNote('tplResumeStatus', 'Found ' + found.join(', ') + ' — syncing GitHub @' + result.ghUser + '…');
        const ghCount = await importGithubInBackground(result.ghUser, result.hasResumeProjects);
        setNote(
          'tplResumeStatus',
          'All set ✓ Pulled ' + found.join(', ') + (ghCount ? (' + ' + ghCount + ' GitHub repos') : '') + '. Click Preview Live Portfolio →',
          'ok'
        );
      } else if (found.length) {
        setNote('tplResumeStatus', 'All set ✓ Pulled ' + found.join(', ') + '. Click Preview Live Portfolio →', 'ok');
      } else {
        setNote('tplResumeStatus', 'Read file, but could not detect standard fields. Open "Review or edit details" below.', 'err');
      }
    } catch (err) {
      setNote('tplResumeStatus', (err && err.message) || 'Could not read that file.', 'err');
    }
  }

  if (resumeInput) {
    resumeInput.addEventListener('change', () => {
      const file = resumeInput.files && resumeInput.files[0];
      handleResumeFile(file);
      resumeInput.value = '';
    });
  }
  if (dropZone) {
    ['dragenter', 'dragover'].forEach((ev) => {
      dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add('is-drag'); });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.remove('is-drag'); });
    });
    dropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handleResumeFile(file);
    });
  }

  /* ---------- 02. Connect GitHub (live public API) ---------- */
  const ghInput = document.getElementById('tplGhInput');
  const ghBtn = document.getElementById('tplGhBtn');

  function extractGhUsername(raw) {
    const val = String(raw || '').trim();
    const urlMatch = val.match(/github\.com\/([A-Za-z0-9-]+)/i);
    if (urlMatch) return urlMatch[1];
    return val.replace(/^@/, '').replace(/[^A-Za-z0-9-]/g, '');
  }

  if (ghBtn && ghInput) {
    const connectGh = async () => {
      const user = extractGhUsername(ghInput.value);
      if (!user) {
        setNote('tplGhStatus', 'Enter a GitHub username or profile URL.', 'err');
        return;
      }
      ghBtn.disabled = true;
      ghBtn.textContent = 'Connecting…';
      setNote('tplGhStatus', 'Fetching @' + user + ' from GitHub…');
      try {
        const [profileRes, reposRes] = await Promise.all([
          fetch('https://api.github.com/users/' + encodeURIComponent(user)),
          fetch('https://api.github.com/users/' + encodeURIComponent(user) + '/repos?sort=updated&per_page=12'),
        ]);
        if (!profileRes.ok) throw new Error('GitHub user "@' + user + '" not found.');
        const profile = await profileRes.json();
        const repos = reposRes.ok ? await reposRes.json() : [];

        setField('github', profile.html_url || ('https://github.com/' + user));
        if (profile.name && (!state.name || state.name === baseCfg.name)) {
          setField('name', profile.name);
          setField('wordmark', profile.name.split(/\s+/)[0]);
        }
        if (profile.location) setField('location', profile.location);
        if (profile.blog) {
          const site = /^https?:\/\//i.test(profile.blog) ? profile.blog : 'https://' + profile.blog;
          setField('website', site);
        }
        if (profile.bio) {
          setField('aboutLead', profile.bio);
          if (!state.role || state.role === baseCfg.role) setField('role', profile.bio.slice(0, 64));
        }

        const picked = Array.isArray(repos)
          ? repos
              .filter((r) => !r.fork && !r.archived)
              .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
              .slice(0, 6)
          : [];

        if (picked.length) {
          projects = picked.map((r) => {
            const chips = [];
            if (r.language) chips.push(r.language);
            if (Array.isArray(r.topics)) chips.push(...r.topics.slice(0, 3));
            const yr = r.pushed_at ? String(new Date(r.pushed_at).getFullYear()) : String(new Date().getFullYear());
            return {
              slug: slugify(r.name),
              name: r.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
              cat: r.language || 'Repository',
              year: (r.stargazers_count ? r.stargazers_count + ' stars' : 'GitHub'),
              when: yr,
              role: 'Creator',
              tagline: r.description || ('Built with ' + (r.language || 'code') + '.'),
              chips: chips.join(', '),
              overview: r.description || ('Open-source repository on GitHub (@' + user + ').'),
              challenge: '',
              solution: '',
              live: r.homepage || '',
              repo: r.html_url || '',
              cover: false,
              poster: false,
              liveEmbed: '',
              type: 'finance',
              stats: [
                { n: String(r.stargazers_count || 0), l: 'stars' },
                { n: String(r.forks_count || 0), l: 'forks' },
              ],
              shots: [],
            };
          });
          renderProjects();
        }

        syncAllFields();
        setNote('tplGhStatus', 'Connected @' + user + ' ✓ Imported profile & ' + picked.length + ' repositories.', 'ok');
        setStatus('Ready to preview — click Preview Live Portfolio →');
      } catch (err) {
        setNote('tplGhStatus', (err && err.message) || 'Could not reach GitHub API.', 'err');
      } finally {
        ghBtn.disabled = false;
        ghBtn.textContent = 'Connect ↗';
      }
    };

    ghBtn.addEventListener('click', connectGh);
    ghInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); connectGh(); }
    });
  }

  /* ---------- Theme & Scenery pickers ---------- */
  const themeWrap = document.getElementById('tplThemes');
  if (themeWrap && window.__theme && window.__theme.THEMES) {
    const themes = window.__theme.THEMES;
    Object.keys(themes).forEach((key) => {
      const t = themes[key];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tpl-swatch' + (state.defaultTheme === key ? ' on' : '');
      btn.dataset.theme = key;
      btn.style.setProperty('--sw-bg', t.bg);
      btn.style.setProperty('--sw-ink', t.ink);
      btn.innerHTML = '<i></i><span>' + t.label + '</span>';
      btn.addEventListener('click', () => {
        state.defaultTheme = key;
        if (window.__theme && window.__theme.apply) window.__theme.apply(key);
        themeWrap.querySelectorAll('.tpl-swatch').forEach((b) => {
          b.classList.toggle('on', b.dataset.theme === key);
        });
      });
      themeWrap.appendChild(btn);
    });
  }

  const sceneryWrap = document.getElementById('tplScenery');
  if (sceneryWrap) {
    sceneryWrap.querySelectorAll('.tpl-swatch').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.scenery === state.defaultScenery);
      btn.addEventListener('click', () => {
        state.defaultScenery = btn.dataset.scenery;
        if (window.__ambient && window.__ambient.apply) window.__ambient.apply(state.defaultScenery);
        sceneryWrap.querySelectorAll('.tpl-swatch').forEach((b) => {
          b.classList.toggle('on', b.dataset.scenery === state.defaultScenery);
        });
      });
    });
  }

  /* ---------- Projects editor ---------- */
  const projWrap = document.getElementById('tplProjects');

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderProjects() {
    if (!projWrap) return;
    projWrap.innerHTML = projects.map((p, idx) => (
      '<div class="tpl-proj-card" data-idx="' + idx + '">' +
        '<div class="tpl-proj-bar">' +
          '<span class="tpl-proj-name">' + esc(p.name || ('Project ' + (idx + 1))) + '</span>' +
          '<button type="button" class="tpl-btn-ghost tpl-proj-del" data-idx="' + idx + '">Remove</button>' +
        '</div>' +
        '<div class="tpl-grid">' +
          '<div class="tpl-field"><label>Project Name</label><input data-k="name" value="' + esc(p.name) + '"></div>' +
          '<div class="tpl-field"><label>Category</label><input data-k="cat" value="' + esc(p.cat) + '"></div>' +
          '<div class="tpl-field"><label>Year</label><input data-k="when" value="' + esc(p.when) + '" placeholder="2026"></div>' +
          '<div class="tpl-field"><label>Tagline</label><input data-k="tagline" value="' + esc(p.tagline) + '"></div>' +
          '<div class="tpl-field full"><label>Tech Stack (comma separated)</label><input data-k="chips" value="' + esc(p.chips) + '"></div>' +
          '<div class="tpl-field"><label>Live URL</label><input data-k="live" value="' + esc(p.live) + '" placeholder="https://..."></div>' +
          '<div class="tpl-field"><label>GitHub Repo URL</label><input data-k="repo" value="' + esc(p.repo) + '" placeholder="https://github.com/..."></div>' +
        '</div>' +
      '</div>'
    )).join('');

    projWrap.querySelectorAll('.tpl-proj-card').forEach((card) => {
      const idx = Number(card.dataset.idx);
      card.querySelectorAll('input, textarea').forEach((inp) => {
        inp.addEventListener('input', () => {
          const k = inp.dataset.k;
          projects[idx][k] = inp.value;
          if (k === 'name') {
            const titleEl = card.querySelector('.tpl-proj-name');
            if (titleEl) titleEl.textContent = inp.value || ('Project ' + (idx + 1));
          }
        });
      });
    });

    projWrap.querySelectorAll('.tpl-proj-del').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        projects.splice(idx, 1);
        renderProjects();
        syncAllFields();
      });
    });

    const meta = document.getElementById('tplSummaryMeta');
    if (meta) meta.textContent = projects.length + ' projects';
  }

  const addProjBtn = document.getElementById('tplAddProject');
  if (addProjBtn) {
    addProjBtn.addEventListener('click', () => {
      projects.push({
        slug: 'project-' + (projects.length + 1),
        name: 'New Project',
        cat: 'Web Application',
        year: 'solo',
        when: String(new Date().getFullYear()),
        role: 'Creator',
        tagline: 'A short one-liner about what it does.',
        chips: 'TypeScript, React',
        overview: 'Describe what you built and how it works.',
        challenge: '',
        solution: '',
        live: '',
        repo: '',
        type: 'finance',
        stats: [],
        shots: ['Overview', 'Interface', 'Details'],
      });
      renderProjects();
    });
  }

  renderProjects();

  /* ---------- Build normalized config & projects data ---------- */
  function buildProjectsPayload() {
    const order = [];
    const map = {};
    const used = new Set();

    projects.forEach((p, idx) => {
      let slug = slugify(p.name || p.slug || ('project-' + (idx + 1)));
      while (used.has(slug)) slug += '-' + (idx + 1);
      used.add(slug);
      order.push(slug);

      const chipArr = String(p.chips || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const ovArr = String(p.overview || '')
        .split(/\n\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      map[slug] = {
        name: p.name || 'Untitled Project',
        cat: p.cat || 'Project',
        year: p.year || '',
        when: p.when || '',
        role: p.role || 'Developer',
        stack: chipArr.join(' · '),
        chips: chipArr,
        type: p.type || 'finance',
        tagline: p.tagline || '',
        overview: ovArr.length ? ovArr : [p.tagline || 'Project details coming soon.'],
        challenge: p.challenge || '',
        solution: p.solution || '',
        stats: Array.isArray(p.stats) && p.stats.length ? p.stats : [
          { n: p.when || '2026', l: 'shipped' },
          { n: String(chipArr.length || 1), l: 'technologies' },
        ],
        shots: Array.isArray(p.shots) ? p.shots : [],
        cover: p.cover === false ? false : undefined,
        poster: p.poster === false ? false : undefined,
        liveEmbed: p.liveEmbed || '',
        links: {
          live: (p.live || '').trim(),
          repo: (p.repo || '').trim(),
        },
      };
    });

    return { order: order, map: map };
  }

  function generateSiteConfigSource() {
    const payload = Object.assign({ customized: true }, state);
    return (
      '/* Generated by Portfolio Template Studio */\n' +
      'window.__SITE_CONFIG = ' + JSON.stringify(payload, null, 2) + ';\n'
    );
  }

  function generateProjectsDataSource() {
    const p = buildProjectsPayload();
    return (
      '/* Generated by Portfolio Template Studio */\n' +
      'window.__DEFAULT_PROJECT_ORDER = ' + JSON.stringify(p.order, null, 2) + ';\n' +
      'window.__DEFAULT_PROJECTS = ' + JSON.stringify(p.map, null, 2) + ';\n' +
      'if (!window.__IS_TEMPLATE_PREVIEW || !window.__PROJECT_ORDER) {\n' +
      '  window.__PROJECT_ORDER = window.__DEFAULT_PROJECT_ORDER;\n' +
      '  window.__PROJECTS = window.__DEFAULT_PROJECTS;\n' +
      '}\n'
    );
  }

  function generateReadme() {
    const owner = state.name || 'My Portfolio';
    return (
      '# ' + owner + ' — Portfolio\n\n' +
      'Built from the portfolio template by Sohin Santhosh.\n\n' +
      '## Host in 10 seconds\n' +
      '1. **Netlify Drop**: drag this folder onto https://app.netlify.com/drop\n' +
      '2. **Vercel**: run `npx vercel` inside this folder\n' +
      '3. **GitHub Pages**: push to a repo and enable Settings → Pages\n\n' +
      'Config lives in `js/site-config.js` and `js/projects-data.js`.\n'
    );
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 1000);
  }

  /* ---------- Action: Live Preview ---------- */
  const previewBtn = document.getElementById('tplPreviewBtn');
  if (previewBtn) {
    previewBtn.addEventListener('click', () => {
      try {
        localStorage.setItem(PREVIEW_KEY, JSON.stringify(Object.assign({ customized: true }, state)));
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(buildProjectsPayload()));
        if (state.defaultTheme) localStorage.setItem('sohin-theme-v1', state.defaultTheme);
        if (state.defaultScenery) localStorage.setItem('sohin-ambient-v1', state.defaultScenery);
        try {
          sessionStorage.removeItem('sohin-intro-seen');
          sessionStorage.setItem('sohin-force-intro', '1');
        } catch (e) { /* ignore */ }
      } catch (e) {
        setStatus('Could not save preview to localStorage.');
        return;
      }
      location.href = 'index.html';
    });
  }

  /* ---------- Action: Download Ready-to-Host .zip ---------- */
  // Note: intentionally omits template.html / template-studio.js / template.css / zip-builder.js
  // and strips "Use this template" links so the exported portfolio belongs purely to the user.
  const STATIC_FILES = [
    'index.html', 'about.html', 'projects.html', 'project.html',
    'contact.html', 'playground.html',
    'css/about.css', 'css/ambient.css', 'css/base.css', 'css/constellation.css',
    'css/contact.css', 'css/dash.css', 'css/flora.css', 'css/hero.css',
    'css/home.css', 'css/intro.css', 'css/pages.css', 'css/playground.css',
    'css/project.css', 'css/projects.css', 'css/route.css', 'css/scenes.css',
    'css/scenes-extra.css', 'css/timeline.css',
    'js/about.js', 'js/ambient.js', 'js/constellation.js', 'js/contact.js',
    'js/dock.js', 'js/flora.js', 'js/hero.js', 'js/intro.js', 'js/leaves.js',
    'js/lively.js', 'js/main.js', 'js/marks.js', 'js/motion.js',
    'js/playground.js', 'js/project-page.js', 'js/project-throne.js',
    'js/projects.js', 'js/router.js', 'js/scenes.js', 'js/scene-tour.js',
    'js/scenes-extra.js', 'js/tech.js', 'js/template-apply.js',
    'js/theme.js', 'js/timeline.js', 'js/wordmark.js',
    'assets/illustration.svg',
    'assets/fonts/DxAlegant-ExtraLight.otf',
    'assets/fonts/DxAlegant-ExtraLight.ttf',
    'assets/fonts/DxAlegant-ExtraLight.woff',
    'assets/fonts/DxAlegant-ExtraLight.woff2',
    'assets/img/logos/certificate.svg',
    'assets/img/logos/education.svg',
    'assets/img/logos/taxor.svg',
    'assets/img/logos/webaune.svg',
  ];

  function stripTemplateLinks(html) {
    return String(html || '')
      .replace(/<a[^>]*href=["']template\.html["'][^>]*>[\s\S]*?<\/a>\s*/gi, '');
  }

  const zipBtn = document.getElementById('tplDownloadZip');
  if (zipBtn) {
    zipBtn.addEventListener('click', async () => {
      if (!window.__zipBuilder) {
        setStatus('ZIP builder unavailable.');
        return;
      }
      if (location.protocol === 'file:') {
        setStatus('Opened via file:// — open over HTTP or your deployed site to bundle the .zip.');
        return;
      }

      zipBtn.disabled = true;
      const entries = [];
      let done = 0;

      try {
        for (let i = 0; i < STATIC_FILES.length; i++) {
          const path = STATIC_FILES[i];
          setStatus('Packaging ' + (i + 1) + ' / ' + STATIC_FILES.length + ' files…');
          try {
            const res = await fetch(path);
            if (res.ok) {
              if (/\.html$/i.test(path)) {
                entries.push({ name: path, data: stripTemplateLinks(await res.text()) });
              } else {
                const buf = await res.arrayBuffer();
                entries.push({ name: path, data: new Uint8Array(buf) });
              }
              done++;
            }
          } catch (e) { /* skip missing optional asset */ }
        }

        entries.push({ name: 'js/site-config.js', data: generateSiteConfigSource() });
        entries.push({ name: 'js/projects-data.js', data: generateProjectsDataSource() });
        entries.push({ name: 'README.md', data: generateReadme() });

        const blob = window.__zipBuilder.build(entries);
        const filename = slugify(state.name || 'my-portfolio') + '-portfolio.zip';
        triggerDownload(blob, filename);
        setStatus('Downloaded ' + filename + ' — config & projects are already inside.');
      } catch (err) {
        setStatus('Could not build zip: ' + (err && err.message ? err.message : 'unknown error'));
      } finally {
        zipBtn.disabled = false;
      }
    });
  }

  /* ---------- Individual config downloads & reset ---------- */
  const dlConfigBtn = document.getElementById('tplDownloadConfig');
  if (dlConfigBtn) {
    dlConfigBtn.addEventListener('click', () => {
      triggerDownload(new Blob([generateSiteConfigSource()], { type: 'application/javascript' }), 'site-config.js');
      setStatus('Downloaded site-config.js — replace js/site-config.js in your copy.');
    });
  }

  const dlProjBtn = document.getElementById('tplDownloadProjects');
  if (dlProjBtn) {
    dlProjBtn.addEventListener('click', () => {
      triggerDownload(new Blob([generateProjectsDataSource()], { type: 'application/javascript' }), 'projects-data.js');
      setStatus('Downloaded projects-data.js — replace js/projects-data.js in your copy.');
    });
  }

  const resetBtn = document.getElementById('tplResetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem(PREVIEW_KEY);
        localStorage.removeItem(PROJECTS_KEY);
      } catch (e) { /* ignore */ }
      location.reload();
    });
  }
})();
