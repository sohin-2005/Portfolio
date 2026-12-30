/* ============================================================
   wordmark.js — the name, and how it gets written

   The wordmark is real Sogea, and a font cannot be written:
   live text is filled outlines with no notion of a pen, so
   there is nothing to draw along. Each letter in the markup is
   therefore its own outline used as a clip, with a fat monoline
   brush swept along the letter's medial axis underneath it.
   Unrolling the brush paints the true letterform, terminals and
   overshoots included.

   Two places need that: the opening sequence writes the name,
   and the hero writes it for anyone the sequence does not play
   for. Rather than keep two copies of the geometry and two
   copies of the timing, the markup lives once in index.html
   (where it also serves visitors with no JavaScript) and this
   file lends it out.

     clone()   a deep copy with its clip ids renamed, because
               two wordmarks on one page with the same clipPath
               ids means the second one silently borrows the
               first one's clips.

     write()   the pen. Each stroke is measured with
               getTotalLength, hidden by pushing its own length
               into stroke-dashoffset, then unrolled. One tween
               drives all eight off a single clock, and each
               stroke is given time in proportion to how long it
               actually is — which is what makes the pen read as
               moving at a constant speed rather than spending
               the same beat on the "i" as on the "o". Between
               strokes the clock runs on with nothing to draw:
               that gap is the pen lifting. The nib rides the
               tip through getPointAtLength, so it sits on the
               ink rather than near it.

   Nothing here hides anything it cannot guarantee to bring
   back. arm() is only ever called when a write is definitely
   going to follow, so the name is complete with JavaScript off
   and under reduced motion.
   ============================================================ */

(function () {
  const M = window.__motion;
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- Custom geometric monoline wordmark generator ----------
     Generates real stroke-by-stroke SVG paths (.hero-ink .hs),
     optional falling tittle (.hero-dot), and .hero-nib for any
     name entered in Template Studio, so both intro.js and hero.js
     animate custom names with the same handwriting sequence as
     the built-in "Sohin" mark.
  -------------------------------------------------------------------- */
  const CUSTOM_GAP = 62;
  const CUSTOM_DOT_R = 34.5;

  const GLYPHS = {
    ' ': { w: 230, s: [] },
    '-': { w: 240, s: ['M 36 -266 L 204 -266'] },
    '_': { w: 290, s: ['M 24 -34 L 266 -34'] },
    '.': { w: 76,  s: [], subdot: { cx: 38, cy: -42, r: 36 } },
    ',': { w: 96,  s: ['M 54 -62 C 54 6 42 54 14 92'], d: true },
    '\'': { w: 76, s: ['M 38 -666 L 38 -536'] },
    '/': { w: 240, s: ['M 202 -666 L 38 -34'] },
    '+': { w: 300, s: ['M 150 -416 L 150 -116', 'M 36 -266 L 264 -266'] },
    '&': { w: 460, s: [
      'M 412 -46 C 310 -150 108 -344 108 -516 C 108 -606 168 -666 244 -666 C 316 -666 368 -612 368 -538 C 368 -432 232 -374 144 -300 C 74 -240 42 -184 42 -136 C 42 -68 106 -34 190 -34 C 296 -34 366 -110 416 -246',
    ]},

    '0': { w: 430, s: ['M 215 -666 C 104 -666 40 -540 40 -350 C 40 -160 104 -34 215 -34 C 326 -34 390 -160 390 -350 C 390 -540 326 -666 215 -666'] },
    '1': { w: 220, s: ['M 44 -560 L 144 -666 L 144 -34'] },
    '2': { w: 410, s: ['M 54 -536 C 68 -624 134 -666 216 -666 C 310 -666 372 -604 372 -504 C 372 -384 228 -254 44 -34 L 376 -34'] },
    '3': { w: 410, s: ['M 60 -582 C 98 -640 156 -666 218 -666 C 312 -666 368 -606 368 -520 C 368 -424 302 -368 192 -368', 'M 192 -368 C 312 -368 378 -304 378 -204 C 378 -98 308 -34 210 -34 C 134 -34 74 -68 42 -128'] },
    '4': { w: 430, s: ['M 314 -34 L 314 -666 L 40 -224 L 396 -224'] },
    '5': { w: 410, s: ['M 366 -666 L 96 -666 L 68 -396 C 110 -428 164 -444 218 -444 C 320 -444 380 -366 380 -244 C 380 -116 310 -34 202 -34 C 128 -34 72 -68 40 -128'] },
    '6': { w: 420, s: ['M 332 -626 C 296 -654 256 -666 214 -666 C 102 -666 40 -528 40 -318 C 40 -132 108 -34 218 -34 C 316 -34 384 -116 384 -226 C 384 -334 316 -410 218 -410 C 134 -410 74 -358 46 -286'] },
    '7': { w: 390, s: ['M 38 -666 L 352 -666 L 128 -34'] },
    '8': { w: 420, s: ['M 210 -372 C 122 -372 64 -434 64 -522 C 64 -610 126 -666 210 -666 C 294 -666 356 -610 356 -522 C 356 -434 298 -372 210 -372 C 106 -372 40 -300 40 -202 C 40 -96 112 -34 210 -34 C 308 -34 380 -96 380 -202 C 380 -300 314 -372 210 -372'] },
    '9': { w: 420, s: ['M 374 -414 C 346 -342 286 -290 202 -290 C 104 -290 36 -366 36 -474 C 36 -584 104 -666 202 -666 C 312 -666 380 -568 380 -382 C 380 -172 318 -34 206 -34 C 164 -34 124 -46 88 -74'] },

    'A': { w: 500, s: ['M 40 -34 L 250 -666 L 460 -34', 'M 118 -244 L 382 -244'] },
    'B': { w: 462, s: [
      'M 42 -666 L 42 -34',
      'M 42 -666 L 238 -666 C 360 -666 408 -602 408 -516 C 408 -428 352 -368 238 -368 L 42 -368',
      'M 42 -368 L 258 -368 C 378 -368 424 -300 424 -202 C 424 -102 368 -34 252 -34 L 42 -34',
    ]},
    'C': { w: 468, s: ['M 432 -548 C 390 -632 324 -666 244 -666 C 110 -666 38 -538 38 -350 C 38 -162 110 -34 244 -34 C 324 -34 390 -68 432 -152'] },
    'D': { w: 484, s: ['M 42 -666 L 42 -34', 'M 42 -666 L 194 -666 C 366 -666 446 -540 446 -350 C 446 -160 366 -34 194 -34 L 42 -34'] },
    'E': { w: 410, s: ['M 368 -666 L 42 -666 L 42 -34 L 372 -34', 'M 42 -360 L 314 -360'] },
    'F': { w: 392, s: ['M 362 -666 L 42 -666 L 42 -34', 'M 42 -356 L 308 -356'] },
    'G': { w: 500, s: ['M 438 -548 C 394 -632 326 -666 246 -666 C 112 -666 38 -538 38 -350 C 38 -162 112 -34 248 -34 C 364 -34 452 -106 452 -236 L 452 -316 L 268 -316'] },
    'H': { w: 484, s: ['M 42 -666 L 42 -34', 'M 442 -666 L 442 -34', 'M 42 -358 L 442 -358'] },
    'I': { w: 84,  s: ['M 42 -666 L 42 -34'] },
    'J': { w: 356, s: ['M 314 -666 L 314 -208 C 314 -92 254 -34 166 -34 C 102 -34 62 -60 40 -106'] },
    'K': { w: 458, s: ['M 42 -666 L 42 -34', 'M 408 -666 L 56 -324', 'M 178 -436 L 418 -34'] },
    'L': { w: 392, s: ['M 42 -666 L 42 -34 L 358 -34'] },
    'M': { w: 576, s: ['M 42 -34 L 42 -666 L 288 -230 L 534 -666 L 534 -34'] },
    'N': { w: 482, s: ['M 42 -34 L 42 -666 L 440 -34 L 440 -666'] },
    'O': { w: 528, s: ['M 264 -666 A 226 316 0 0 1 264 -34 A 226 316 0 0 1 264 -666'] },
    'P': { w: 448, s: ['M 42 -34 L 42 -666 L 246 -666 C 362 -666 410 -594 410 -488 C 410 -382 362 -310 246 -310 L 42 -310'] },
    'Q': { w: 536, s: ['M 264 -666 A 226 316 0 0 1 264 -34 A 226 316 0 0 1 264 -666', 'M 332 -152 L 492 20'] },
    'R': { w: 468, s: ['M 42 -34 L 42 -666 L 246 -666 C 362 -666 410 -596 410 -494 C 410 -392 358 -324 246 -324 L 42 -324', 'M 254 -324 L 424 -34'] },
    'S': { w: 468, s: ['M 402 -574 C 362 -642 292 -666 226 -666 C 116 -666 48 -606 48 -518 C 48 -422 120 -382 238 -352 C 356 -322 430 -280 430 -184 C 430 -88 352 -34 234 -34 C 154 -34 86 -68 42 -134'] },
    'T': { w: 464, s: ['M 34 -666 L 430 -666', 'M 232 -666 L 232 -34'] },
    'U': { w: 480, s: ['M 42 -666 L 42 -260 C 42 -112 122 -34 240 -34 C 358 -34 438 -112 438 -260 L 438 -666'] },
    'V': { w: 472, s: ['M 38 -666 L 236 -34 L 434 -666'] },
    'W': { w: 632, s: ['M 36 -666 L 174 -34 L 316 -496 L 458 -34 L 596 -666'] },
    'X': { w: 452, s: ['M 42 -666 L 410 -34', 'M 410 -666 L 42 -34'] },
    'Y': { w: 464, s: ['M 38 -666 L 232 -316 L 426 -666', 'M 232 -316 L 232 -34'] },
    'Z': { w: 444, s: ['M 44 -666 L 404 -666 L 40 -34 L 408 -34'] },

    'a': { w: 422, s: ['M 380 -374 C 344 -442 280 -466 212 -466 C 102 -466 38 -374 38 -250 C 38 -126 102 -34 212 -34 C 282 -34 344 -66 380 -132', 'M 380 -466 L 380 -34'] },
    'b': { w: 422, s: ['M 42 -666 L 42 -34', 'M 42 -370 C 78 -438 140 -466 210 -466 C 320 -466 384 -374 384 -250 C 384 -126 320 -34 210 -34 C 140 -34 78 -66 42 -134'] },
    'c': { w: 374, s: ['M 340 -378 C 306 -440 256 -466 196 -466 C 98 -466 38 -376 38 -250 C 38 -124 98 -34 196 -34 C 258 -34 308 -62 342 -124'] },
    'd': { w: 422, s: ['M 380 -374 C 344 -442 280 -466 212 -466 C 102 -466 38 -374 38 -250 C 38 -126 102 -34 212 -34 C 282 -34 344 -66 380 -132', 'M 380 -666 L 380 -34'] },
    'e': { w: 422, s: ['M 42 -254 L 384 -254 C 384 -392 312 -466 214 -466 C 104 -466 38 -374 38 -250 C 38 -122 108 -34 222 -34 C 292 -34 346 -62 378 -114'] },
    'f': { w: 274, s: ['M 244 -654 C 166 -678 106 -626 106 -528 L 106 -34', 'M 34 -462 L 222 -462'] },
    'g': { w: 422, d: true, s: ['M 380 -374 C 344 -442 280 -466 212 -466 C 102 -466 38 -374 38 -250 C 38 -126 102 -34 212 -34 C 282 -34 344 -66 380 -132', 'M 380 -466 L 380 28 C 380 132 308 176 210 176 C 138 176 86 146 56 104'] },
    'h': { w: 422, s: ['M 42 -666 L 42 -34', 'M 42 -296 C 42 -406 116 -466 212 -466 C 314 -466 380 -398 380 -284 L 380 -34'] },
    'i': { w: 80,  s: ['M 40 -466 L 40 -34'], dot: { cx: 40, cy: -598, r: CUSTOM_DOT_R } },
    'j': { w: 184, d: true, s: ['M 144 -466 L 144 36 C 144 134 94 176 20 176'], dot: { cx: 144, cy: -598, r: CUSTOM_DOT_R } },
    'k': { w: 392, s: ['M 42 -666 L 42 -34', 'M 346 -466 L 62 -208', 'M 170 -304 L 356 -34'] },
    'l': { w: 84,  s: ['M 42 -666 L 42 -34'] },
    'm': { w: 660, s: [
      'M 42 -466 L 42 -34',
      'M 42 -300 C 42 -408 106 -466 192 -466 C 276 -466 330 -402 330 -296 L 330 -34',
      'M 330 -300 C 330 -408 394 -466 480 -466 C 564 -466 618 -402 618 -296 L 618 -34',
    ]},
    'n': { w: 422, s: ['M 42 -466 L 42 -34', 'M 42 -296 C 42 -406 116 -466 212 -466 C 314 -466 380 -398 380 -284 L 380 -34'] },
    'o': { w: 446, s: ['M 223 -466 A 185 216 0 0 1 223 -34 A 185 216 0 0 1 223 -466'] },
    'p': { w: 422, d: true, s: ['M 42 -466 L 42 176', 'M 42 -370 C 78 -438 140 -466 210 -466 C 320 -466 384 -374 384 -250 C 384 -126 320 -34 210 -34 C 140 -34 78 -66 42 -134'] },
    'q': { w: 422, d: true, s: ['M 380 -374 C 344 -442 280 -466 212 -466 C 102 -466 38 -374 38 -250 C 38 -126 102 -34 212 -34 C 282 -34 344 -66 380 -132', 'M 380 -466 L 380 176'] },
    'r': { w: 288, s: ['M 42 -466 L 42 -34', 'M 42 -292 C 42 -404 110 -466 216 -466 C 236 -466 254 -462 268 -456'] },
    's': { w: 392, s: ['M 344 -396 C 310 -448 252 -466 192 -466 C 106 -466 46 -420 46 -352 C 46 -282 114 -258 204 -238 C 296 -218 358 -190 358 -120 C 358 -60 296 -34 206 -34 C 136 -34 76 -62 40 -118'] },
    't': { w: 274, s: ['M 122 -612 L 122 -140 C 122 -64 162 -34 226 -34 C 236 -34 246 -36 254 -40', 'M 36 -462 L 244 -462'] },
    'u': { w: 422, s: ['M 42 -466 L 42 -214 C 42 -100 108 -34 210 -34 C 306 -34 380 -96 380 -214', 'M 380 -466 L 380 -34'] },
    'v': { w: 400, s: ['M 38 -466 L 200 -34 L 362 -466'] },
    'w': { w: 584, s: ['M 36 -466 L 154 -34 L 292 -390 L 430 -34 L 548 -466'] },
    'x': { w: 392, s: ['M 42 -466 L 350 -34', 'M 350 -466 L 42 -34'] },
    'y': { w: 406, d: true, s: ['M 38 -466 L 200 -44', 'M 368 -466 L 138 112 C 114 162 78 176 38 176'] },
    'z': { w: 382, s: ['M 42 -466 L 340 -466 L 40 -34 L 346 -34'] },
  };

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeChar(ch) {
    if (GLYPHS[ch]) return ch;
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (GLYPHS[base]) return base;
    return null;
  }

  function buildTextFallbackSvg(text) {
    const label = (text || 'Portfolio').trim();
    const len = Math.max(label.length, 3);
    const viewW = Math.max(900, len * 155 + 120);
    const viewH = 320;
    const fontSize = label.length > 10 ? 150 : label.length > 6 ? 185 : 220;
    const clipId = 'cwTextClip';

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'hero-mark hero-mark-custom hero-mark-text');
    svg.setAttribute('id', 'heroName');
    svg.setAttribute('data-custom-wordmark', label);
    svg.setAttribute('viewBox', '0 0 ' + viewW + ' ' + viewH);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.style.aspectRatio = viewW + ' / ' + viewH;
    svg.innerHTML =
      '<defs><clipPath id="' + clipId + '">' +
        '<rect class="cw-sweep" x="0" y="0" width="' + viewW + '" height="' + viewH + '"/>' +
      '</clipPath></defs>' +
      '<g clip-path="url(#' + clipId + ')">' +
        '<text x="50%" y="225" text-anchor="middle" ' +
        'font-family="\'Playfair Display\', Georgia, serif" font-style="italic" font-weight="500" ' +
        'font-size="' + fontSize + '" letter-spacing="-4" fill="currentColor">' +
        escapeXml(label) +
        '</text>' +
      '</g>';
    return svg;
  }

  function buildCustomSvg(text) {
    const label = String(text || '').trim().replace(/\s+/g, ' ');
    if (!label) return null;

    const chars = Array.from(label);
    const mapped = chars.map(normalizeChar);
    if (mapped.some(function (c) { return c === null; })) {
      return buildTextFallbackSvg(label);
    }

    let x = 0;
    let hasDesc = false;
    const dots = [];
    const inkPaths = [];

    mapped.forEach(function (ch, idx) {
      const g = GLYPHS[ch];
      const ox = x;
      g.s.forEach(function (d) {
        inkPaths.push('<g data-ox="' + ox + '" transform="translate(' + ox + ',0)"><path class="hs" d="' + d + '"/></g>');
      });
      if (g.dot) {
        dots.push({ cx: ox + g.dot.cx, cy: g.dot.cy, r: g.dot.r, kind: 'tittle' });
      }
      if (g.subdot) {
        inkPaths.push('<g data-ox="' + ox + '" transform="translate(' + ox + ',0)"><path class="hs hs-dot" d="M ' + g.subdot.cx + ' ' + g.subdot.cy + ' L ' + (g.subdot.cx + 0.5) + ' ' + g.subdot.cy + '"/></g>');
      }
      if (g.d) hasDesc = true;
      x += g.w + (idx < mapped.length - 1 ? CUSTOM_GAP : 0);
    });

    const totalW = Math.max(240, x);
    const minY = -740;
    const bottomY = hasDesc ? 225 : 45;
    const viewH = bottomY - minY;
    const padX = 36;
    const viewW = totalW + padX * 2;

    /* Dramatic sky-drop tittle goes on the LAST i/j; any earlier
       i/j dots are written inline during the stroke sequence. */
    const heroDot = dots.length ? dots.pop() : null;
    dots.forEach(function (d) {
      inkPaths.push(
        '<path class="hs hs-dot" d="M ' + d.cx + ' ' + d.cy + ' L ' + (d.cx + 0.5) + ' ' + d.cy + '"/>'
      );
    });

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'hero-mark hero-mark-custom');
    svg.setAttribute('id', 'heroName');
    svg.setAttribute('data-custom-wordmark', label);
    svg.setAttribute('viewBox', (-padX) + ' ' + minY + ' ' + viewW + ' ' + viewH);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.style.aspectRatio = viewW + ' / ' + viewH;

    svg.innerHTML =
      '<g class="hero-ink">' + inkPaths.join('') + '</g>' +
      (heroDot
        ? '<circle class="hero-dot" cx="' + heroDot.cx + '" cy="' + heroDot.cy + '" r="' + heroDot.r + '"/>'
        : '') +
      '<circle class="hero-nib" cx="0" cy="0" r="36" transform="translate(-9999 -9999)"/>';

    return svg;
  }

  function applyCustom() {
    const cfg = window.__ACTIVE_SITE_CONFIG || window.__SITE_CONFIG || {};
    if (!cfg.customized) return false;
    const wordmarkText = String(cfg.wordmark || cfg.name || '').trim();
    if (!wordmarkText || wordmarkText.toLowerCase() === 'sohin') return false;
    const current = document.getElementById('heroName');
    if (!current || !current.parentNode) return false;
    if (current.getAttribute('data-custom-wordmark') === wordmarkText) return true;
    const built = buildCustomSvg(wordmarkText);
    if (!built) return false;
    current.parentNode.replaceChild(built, current);
    return true;
  }

  /* Run synchronously right before intro.js and hero.js so both
     always see the customized handwriting wordmark on frame 0. */
  applyCustom();

  /* ---------- Defaults ----------
     ms per user unit of path. Units are the font's own, 1000 to
     the em, and the eight strokes come to roughly 6500 of them,
     so SPEED is the dial that sets how fast the hand moves —
     6500 x SPEED, plus a lift between each pair of strokes, is
     the whole duration. Erring slow on purpose: this is the one
     piece of the page that rewards being watched. */
  const SPEED = 0.38;
  const LIFT = 45;      // the pen off the paper, between strokes
  const MIN = 110;      // the n's stem is 240 units; do not snap it

  /* One ease, across the whole word.

     This used to sit on each stroke instead, and that is what made
     the writing feel stuttery: an ease-in-out per stroke means the
     pen decelerates to a dead stop at the end of every one of the
     eight and accelerates from nothing into the next. Eight
     stop-starts in two and a half seconds reads as hesitation, not
     as handwriting.

     Moved up to the whole word, it does what a hand does — gets
     going once, holds a steady rate through the middle, and
     settles once at the end. Strokes now run at whatever rate that
     clock is passing through them, which is to say linearly, and
     the only pauses left are the real ones where the pen is off
     the paper between strokes. */
  function easeWord(p) { return 0.5 - Math.cos(Math.PI * p) / 2; }

  function strokesOf(svg) {
    return [].slice.call(svg.querySelectorAll('.hero-ink .hs'));
  }

  /* ---------- clone ----------
     Clip ids are document-global. A second wordmark carrying the
     same ids does not error, it just quietly clips itself with
     the first one's paths, which puts every letter through the
     wrong stencil. */
  function clone(src, prefix) {
    const out = src.cloneNode(true);
    out.removeAttribute('id');
    [].slice.call(out.querySelectorAll('clipPath[id]')).forEach(function (cp) {
      const from = cp.getAttribute('id');
      const to = prefix + from;
      cp.setAttribute('id', to);
      [].slice.call(out.querySelectorAll('[clip-path="url(#' + from + ')"]'))
        .forEach(function (el) { el.setAttribute('clip-path', 'url(#' + to + ')'); });
    });
    /* a copy taken after the original was armed would inherit its
       half-unrolled dashes */
    strokesOf(out).forEach(function (el) {
      el.style.strokeDasharray = '';
      el.style.strokeDashoffset = '';
      el.style.opacity = '';
    });
    out.classList.remove('is-armed', 'is-writing', 'is-dotted');
    return out;
  }

  /* ---------- arm ----------
     Take the word apart. Returns the stroke plan, or null if the
     paths cannot be measured, in which case the caller must
     leave the name exactly as it was drawn. */
  function arm(svg, opts) {
    opts = opts || {};

    /* Text fallback (non-Latin / unsupported characters): sweep clip */
    const sweep = svg.querySelector('.cw-sweep');
    if (sweep) {
      const vb = svg.viewBox && svg.viewBox.baseVal;
      const fullW = (vb && vb.width) ? vb.width : 1000;
      sweep.setAttribute('width', '0');
      svg.classList.add('is-armed');
      return { sweep: sweep, fullW: fullW, total: opts.textDuration || 1250 };
    }

    const paths = strokesOf(svg);
    if (!paths.length) return null;

    const isCustom = svg.classList.contains('hero-mark-custom');
    const speed = opts.speed || SPEED;
    const lift = opts.lift == null ? LIFT : opts.lift;
    const min = opts.min == null ? MIN : opts.min;

    let segs;
    try {
      segs = paths.map(function (el) {
        const len = el.getTotalLength();
        const parent = el.parentNode;
        const ox = (parent && parent.getAttribute) ? (parseFloat(parent.getAttribute('data-ox')) || 0) : 0;
        el.style.strokeDasharray = len + ' ' + len;
        el.style.strokeDashoffset = len;
        /* Prevent round-linecap speck at offset=len on custom strokes & dots */
        if (isCustom) el.style.opacity = '0';
        return { el: el, len: len, ox: ox, at: 0, dur: 0, done: false };
      });
    } catch (e) {
      return null;               // no path measurement here
    }

    let t = 0;
    segs.forEach(function (s, i) {
      s.at = t;
      s.dur = Math.max(min, s.len * speed);
      t += s.dur + (i < segs.length - 1 ? lift : 0);
    });

    /* Keep very long custom names brisk & watchable (~3.2s max) */
    const cap = opts.maxTotal || (isCustom ? 3200 : 0);
    if (cap && t > cap) {
      const k = cap / t;
      segs.forEach(function (s) { s.at *= k; s.dur *= k; });
      t = cap;
    }

    svg.classList.add('is-armed');
    return { segs: segs, total: t, isCustom: isCustom };
  }

  /* ---------- write ----------
     Unrolls a plan from arm(). `dot` says whether the tittle
     drops in at the end: the hero dots its own i, the opening
     sequence drops the dot out of the sky instead and wants it
     left alone. */
  function write(svg, plan, opts) {
    opts = opts || {};

    /* Fallback left-to-right sweep reveal for non-Latin text */
    if (plan.sweep) {
      const run = M.tween({
        duration: plan.total,
        ease: easeWord,
        onUpdate: function (eased) {
          plan.sweep.setAttribute('width', (plan.fullW * eased).toFixed(2));
        },
        onComplete: function () {
          plan.sweep.setAttribute('width', String(plan.fullW));
          svg.classList.add('is-dotted');
          if (opts.onComplete) opts.onComplete();
        },
      });
      return {
        duration: plan.total,
        cancel: function () { run.cancel(); },
        finish: function () {
          run.cancel();
          plan.sweep.setAttribute('width', String(plan.fullW));
          svg.classList.add('is-dotted');
          if (opts.onComplete) opts.onComplete();
        },
      };
    }

    const segs = plan.segs;
    const total = plan.total;
    const isCustom = !!plan.isCustom;
    const nib = svg.querySelector('.hero-nib');

    function paint(p) {
      const now = p * total;
      let inking = false;

      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const local = (now - s.at) / s.dur;

        if (local <= 0) continue;                 // not started
        if (isCustom && s.el.style.opacity === '0') s.el.style.opacity = '';
        if (local >= 1) {                         // finished
          if (!s.done) { s.el.style.strokeDashoffset = '0'; s.done = true; }
          continue;
        }

        const e = local;              // the ease lives on the word, not here
        s.el.style.strokeDashoffset = (s.len * (1 - e)).toFixed(2);
        if (nib) {
          const pt = s.el.getPointAtLength(s.len * e);
          const ox = s.ox || 0;
          nib.setAttribute('transform',
            'translate(' + (pt.x + ox).toFixed(2) + ',' + pt.y.toFixed(2) + ')');
        }
        inking = true;
      }
      svg.classList.toggle('is-writing', inking);
    }

    function land() {
      segs.forEach(function (s) {
        s.el.style.strokeDashoffset = '0';
        if (isCustom) s.el.style.opacity = '';
      });
      svg.classList.remove('is-writing');
      if (opts.dot !== false) {
        /* the pen lifts, then comes back for the tittle */
        setTimeout(function () { svg.classList.add('is-dotted'); }, 130);
      }
      if (opts.onComplete) opts.onComplete();
    }

    const run = M.tween({
      duration: total,
      ease: easeWord,
      /* motion.js calls onUpdate(eased, raw). The eased one is the
         whole point here; an earlier version took the raw second
         argument and quietly threw the easing away. */
      onUpdate: function (eased) { paint(eased); },
      onComplete: land,
    });

    return {
      duration: total,
      cancel: function () { run.cancel(); },
      /* snap to written, wherever it had got to */
      finish: function () { run.cancel(); land(); },
    };
  }

  /* ---------- reveal ----------
     Put an armed wordmark back together without animating it. */
  function reveal(svg) {
    const sweep = svg.querySelector('.cw-sweep');
    if (sweep) {
      const vb = svg.viewBox && svg.viewBox.baseVal;
      sweep.setAttribute('width', String((vb && vb.width) ? vb.width : 1000));
    }
    strokesOf(svg).forEach(function (el) {
      el.style.strokeDashoffset = '0';
      el.style.opacity = '';
    });
    svg.classList.remove('is-writing');
    svg.classList.add('is-dotted');
  }

  window.__wordmark = {
    clone: clone,
    arm: arm,
    write: write,
    reveal: reveal,
    buildCustomSvg: buildCustomSvg,
    applyCustom: applyCustom,
    SPEED: SPEED,
  };
})();
