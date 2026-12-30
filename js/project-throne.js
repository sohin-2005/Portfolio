/* The home Projects scene. Each loose strand tracks its owner's fist after contact. */
(function () {
  const WALK = 3460;
  const REACH = 550;
  const CONTACT = 325;
  const SIT = 920;
  const STANCE = {
    head: [480, 168], tilt: 0,
    shoulders: [[460, 194], [500, 194]],
    hips: [[469, 251], [491, 251]],
    knees: [[467, 301], [495, 301]],
    feet: [[465, 352], [498, 352]],
    elbows: [[449, 225], [512, 225]],
    hands: [[451, 250], [510, 250]],
  };
  const SEATED = {
    head: [480, 192], tilt: 0,
    shoulders: [[458, 219], [502, 219]],
    hips: [[469, 274], [491, 274]],
    knees: [[449, 286], [511, 286]],
    feet: [[439, 352], [521, 352]],
    elbows: [[423, 251], [537, 251]],
    hands: [[400, 240], [560, 240]],
  };

  // Each project follows one continuous curve to its own hand contact.
  const GUIDES = [
    [[47, -187, 171, -163, 98, 30, 225, 45, 285, 52, 323, 138, 395, 178],
     [913, -187, 793, -167, 864, 32, 735, 45, 666, 52, 625, 143, 564, 183]],
    [[-27, 92, 77, 65, 106, 165, 235, 157, 294, 155, 350, 181, 402, 207],
     [992, 118, 889, 91, 848, 198, 726, 208, 652, 214, 610, 189, 557, 217]],
    [[-23, 322, 118, 354, 116, 273, 225, 276, 296, 278, 333, 241, 387, 235],
     [989, 346, 869, 356, 833, 295, 735, 296, 663, 299, 621, 253, 572, 240]],
  ];
  const clamp = (p) => Math.max(0, Math.min(1, p));
  const ease = (p) => p * p * (3 - 2 * p);
  const mix = (a, b, p) => a + (b - a) * p;
  const point = (a, b, p) => [mix(a[0], b[0], p), mix(a[1], b[1], p)];
  const shift = ([x, y], dx, dy = 0) => [x + dx, y + dy];
  const midpoint = (a, b) => point(a, b, .5);

  const VIEW_WIDTH = 960;
  const SEGMENT_STEPS = 9;
  const FIBER_OFFSETS = [-1.37, -1.16, -1, -.89, -.76, -.62, -.51, -.4, -.3, -.19, -.1,
    .03, .14, .23, .33, .45, .55, .68, .8, .92, 1.03, 1.2, 1.42];

  function buildFiberOffsets(extCount) {
    const startOffset = extCount * SEGMENT_STEPS;
    const totalSamples = (extCount + 2) * SEGMENT_STEPS + 1;
    return FIBER_OFFSETS.map((offset, index) => Array.from({ length: totalSamples }, (_, sample) => {
      const t = (sample - startOffset) / (2 * SEGMENT_STEPS);
      const taper = 1 - ease(clamp((t - .58) / .42));
      const twist = Math.cos(t * 7.8 + offset * .48);
      const fray = Math.sin(t * 19 + index * 1.7) * (2 + Math.abs(offset));
      return taper * (offset * (9 + 20 * twist) + fray);
    }));
  }

  const FIBER_KINDS = FIBER_OFFSETS.map((_, index) =>
    index % 4 === 1 ? 'tl-fiber-light' : index % 4 === 3 ? 'tl-fiber-dark' : '');

  function makeStrands(projectCount) {
    const rows = Math.ceil(projectCount / 2);
    return Array.from({ length: projectCount }, (_, index) => {
      const row = Math.floor(index / 2);
      const side = index % 2;
      const position = rows > 1 ? row * (GUIDES.length - 1) / (rows - 1) : 1;
      const segment = Math.min(Math.floor(position), GUIDES.length - 2);
      const path = GUIDES[segment][side].map((value, coordinate) =>
        mix(value, GUIDES[segment + 1][side][coordinate], position - segment));
      return { side, tip: path.slice(-2), path, extSegments: [], fiberOffsets: buildFiberOffsets(0) };
    });
  }

  function extendSideStrand(strand, leftBound, rightBound) {
    const [x0, y0, ax, ay] = strand.path;
    // Keep top-edge strands untouched; extend side strands smoothly off-screen.
    if (y0 <= -100) {
      strand.extSegments = [];
      strand.fiberOffsets = buildFiberOffsets(0);
      return;
    }
    const dir = strand.side === 0 ? -1 : 1;
    const targetX = dir < 0 ? Math.min(x0, leftBound - 80) : Math.max(x0, rightBound + 80);
    const dist = Math.abs(targetX - x0);
    if (dist <= 1) {
      strand.extSegments = [];
      strand.fiberOffsets = buildFiberOffsets(0);
      return;
    }

    const count = Math.ceil(dist / 240);
    const segLen = dist / count;
    const clampY = (y) => Math.max(-120, Math.min(345, y));
    const baseY = Math.max(-85, Math.min(322, y0));
    const phase = strand.side * 1.4 + y0 * 0.015;
    const waveAmp = y0 > 260 ? 20 : 26;

    const ux = x0 - ax;
    const uy = y0 - ay;
    const initScale = (segLen * 0.36) / (Math.abs(ux) || 1);
    let curr = [x0, y0];
    let outX = segLen * 0.36;
    let outY = Math.max(-45, Math.min(45, uy * initScale));
    const segs = [];

    for (let k = 1; k <= count; k++) {
      const px = x0 + dir * k * segLen;
      const py = clampY(mix(y0, baseY, 0.55) + Math.sin(k * 1.65 + phase) * waveAmp);
      const prev = [px, py];
      const slope = Math.cos(k * 1.65 + phase) * 14;
      const inX = segLen * 0.36;
      const inY = -slope;
      const c1 = [px - dir * inX, py - inY];
      const c2 = [curr[0] + dir * outX, curr[1] + outY];
      segs.unshift([prev, c1, c2, curr]);
      curr = prev;
      outX = inX;
      outY = inY;
    }

    strand.extSegments = segs;
    strand.fiberOffsets = buildFiberOffsets(segs.length);
  }

  function strandPath(strand, end) {
    const [x, y, ax, ay, bx, by, mx, my, cx, cy, dx, dy] = strand.path;
    if (!strand.extSegments.length) {
      return `M${x} ${y} C${ax} ${ay} ${bx} ${by} ${mx} ${my} C${cx} ${cy} ${dx} ${dy} ${end.join(' ')}`;
    }
    const [sx, sy] = strand.extSegments[0][0];
    let path = `M${sx.toFixed(1)} ${sy.toFixed(1)}`;
    for (const [, c1, c2, finish] of strand.extSegments) {
      path += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${finish[0].toFixed(1)} ${finish[1].toFixed(1)}`;
    }
    return `${path} C${ax} ${ay} ${bx} ${by} ${mx} ${my} C${cx} ${cy} ${dx} ${dy} ${end.join(' ')}`;
  }

  function strandSamples(strand, end) {
    const [x, y, ax, ay, bx, by, mx, my, cx, cy, dx, dy] = strand.path;
    const segments = [
      ...strand.extSegments,
      [[x, y], [ax, ay], [bx, by], [mx, my]],
      [[mx, my], [cx, cy], [dx, dy], end],
    ];
    // Sample the curve and its normal so the fibers wrap around it even as the hand moves.
    return segments.flatMap(([start, controlA, controlB, finish], segment) => {
      const first = segment ? 1 : 0;
      return Array.from({ length: SEGMENT_STEPS + 1 - first }, (_, i) => {
        const t = (i + first) / SEGMENT_STEPS;
        const a = point(start, controlA, t);
        const b = point(controlA, controlB, t);
        const c = point(controlB, finish, t);
        const before = point(a, b, t);
        const after = point(b, c, t);
        const [px, py] = point(before, after, t);
        const tx = after[0] - before[0];
        const ty = after[1] - before[1];
        const length = Math.hypot(tx, ty) || 1;
        return [px, py, -ty / length, tx / length];
      });
    });
  }

  function fiberPath(samples, offsets) {
    const points = samples.map(([x, y, nx, ny], i) => [x + nx * offsets[i], y + ny * offsets[i]]);
    const coords = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    let path = `M${coords(points[0])}`;
    for (let i = 1; i < points.length - 2; i++) {
      path += ` Q${coords(points[i])} ${coords(midpoint(points[i], points[i + 1]))}`;
    }
    return `${path} Q${coords(points.at(-2))} ${coords(points.at(-1))}`;
  }

  function walkPose(time, travel = 524) {
    const progress = time / WALK;
    const x = travel * (progress - 1);
    const gait = progress * 6.25 * (travel / 524);
    const stride = 524 / 6.25;
    const weight = 1 - ease(clamp((progress - .89) / .11));
    const swing = Math.sin(gait * Math.PI * 2) * weight;
    const bob = -Math.abs(swing) * 3;
    const move = (points) => points.map((joint) => shift(joint, x, bob));
    const feet = STANCE.feet.map((foot, side) => {
      const phase = (gait + side * .5) % 1;
      const swingPhase = clamp((phase - .5) * 2);
      const strideX = phase < .5 ? .25 - phase : mix(-.25, .25, ease(swingPhase));
      const lift = Math.sin(swingPhase * Math.PI) * 12;
      return shift(foot, x + strideX * stride * weight, -lift * weight);
    });
    return {
      head: shift(STANCE.head, x + 3 * weight, bob),
      tilt: 4 * weight + swing * 2,
      shoulders: move(STANCE.shoulders),
      hips: move(STANCE.hips),
      knees: feet.map((foot, side) => [
        midpoint(shift(STANCE.hips[side], x), foot)[0] + 6 * weight,
        foot[1] - 49,
      ]),
      feet,
      elbows: STANCE.elbows.map((elbow, side) => shift(elbow, x + (side ? swing : -swing) * 10, bob)),
      hands: STANCE.hands.map((hand, side) => shift(hand, x + (side ? swing : -swing) * 21, bob - Math.abs(swing) * 4)),
    };
  }

  function gatheringPose(stage, strands) {
    const index = Math.min(Math.floor(stage), strands.length - 1);
    const strand = strands[index];
    const localTime = Math.min((stage - index) * REACH, REACH);
    const reaching = localTime < CONTACT;
    const reach = reaching ? ease(localTime / CONTACT) : ease((REACH - localTime) / (REACH - CONTACT));
    const direction = strand.side === 0 ? -1 : 1;
    const holding = [[414, 228], [546, 228]];
    const hands = STANCE.hands.map((hand, side) => index > side ? holding[side] : hand);
    const from = hands[strand.side];
    hands[strand.side] = point(reaching ? from : holding[strand.side], strand.tip, reach);
    return {
      ...STANCE,
      head: shift(STANCE.head, reach * direction * 8, -reach * 2),
      tilt: reach * direction * 9,
      shoulders: STANCE.shoulders.map((joint) => shift(joint, reach * direction * 5)),
      hands,
      elbows: hands.map((hand, side) => [
        mix(STANCE.shoulders[side][0], hand[0], .58) + (side === 0 ? -6 : 6),
        mix(STANCE.shoulders[side][1] + 25, hand[1] + 17, .45),
      ]),
    };
  }

  function sitPose(progress, gathered) {
    const easeIn = ease(progress);
    const dip = Math.sin(Math.PI * progress);
    const leg = (side) => ease(clamp((progress - side * .17) / .68));
    return {
      head: shift(point(gathered.head, SEATED.head, easeIn), 0, -dip * 7),
      tilt: -dip * 5,
      shoulders: gathered.shoulders.map((joint, side) => point(joint, SEATED.shoulders[side], easeIn)),
      hips: gathered.hips.map((joint, side) => point(joint, SEATED.hips[side], easeIn)),
      knees: gathered.knees.map((joint, side) => point(joint, SEATED.knees[side], leg(side))),
      feet: gathered.feet.map((joint, side) => shift(
        point(joint, SEATED.feet[side], leg(side)), 0, -Math.sin(Math.PI * leg(side)) * 5,
      )),
      elbows: gathered.elbows.map((joint, side) => point(joint, SEATED.elbows[side], easeIn)),
      hands: gathered.hands.map((joint, side) => shift(point(joint, SEATED.hands[side], easeIn), 0, dip * 5)),
    };
  }

  const throne = `
    <path class="tl-floor" d="M58 360H902"/>
    <g class="tl-throne">
      <path class="tl-throne-outline" d="M425 254V187L410 160V111L439 91L480 47L521 91L550 111V160L535 187V254Z"/>
      <path class="tl-throne-detail" d="M438 244V183L423 157V117L449 99L480 66L511 99L537 117V157L522 183V244"/>
      <path class="tl-upholstery" d="M452 247V162L442 149V128L462 111L480 90L498 111L518 128V149L508 162V247Z"/>
      <path class="tl-throne-detail" d="M480 105L488 116L480 128L472 116Z M433 124V149 M527 124V149"/>
      <path class="tl-throne-outline" d="M419 280H541V303H419Z M435 303V333H525V303"/>
      <path class="tl-upholstery" d="M427 280L438 269H522L533 280L529 289H431Z"/>
      <path class="tl-throne-outline" d="M419 330H541L552 345H408Z M405 345H555V357H405Z"/>
      <path class="tl-throne-detail" d="M445 307V327 M515 307V327 M434 337H526 M419 351H541"/>
      <path class="tl-throne-outline" d="M403 253H434L440 263L430 277H414L408 312H397L401 267L392 263Z M557 253H526L520 263L530 277H546L552 312H563L559 267L568 263Z"/>
      <path class="tl-throne-detail" d="M400 262H429 M531 262H560 M419 290H541"/>
    </g>`;

  function strandsMarkup(strands) {
    const paths = strands.map((_, index) => {
      const spine = `#tl-strand-${index}`;
      return `<g class="tl-timeline tl-strand" data-project-index="${index}" style="--tl-phase:${-index * .72}s;--tl-duration:${5.1 + index % 3 * 1.2}s">
        <use class="tl-strand-halo" href="${spine}"/>
        <use class="tl-strand-line" href="${spine}"/>
        ${FIBER_KINDS.map((kind) => `<path class="tl-fiber ${kind}"/>`).join('')}
        <use class="tl-strand-core" href="${spine}"/>
        <use class="tl-strand-pulse" href="${spine}"/>
        <use class="tl-strand-sparks" href="${spine}"/>
        <use class="tl-strand-hit" href="${spine}"/>
      </g>`;
    });
    return `<defs>${strands.map((_, index) => `<path id="tl-strand-${index}" pathLength="1"/>`).join('')}</defs>${paths.join('')}`;
  }

  const lighting = `
    <defs>
      <linearGradient id="tl-gold" x1="12%" y1="0%" x2="90%" y2="85%">
        <stop stop-color="#936017"/><stop offset=".33" stop-color="#f9d174"/>
        <stop offset=".53" stop-color="#fff0af"/><stop offset=".81" stop-color="#dba33f"/>
        <stop offset="1" stop-color="#9a5e15"/>
      </linearGradient>
      <linearGradient id="tl-cape-ink" x1="0%" y1="28%" x2="94%" y2="58%">
        <stop stop-color="#0d3425"/><stop offset=".48" stop-color="#247148"/><stop offset="1" stop-color="#114532"/>
      </linearGradient>
      <linearGradient id="tl-throne-frame" x1="0%" y1="20%" x2="100%" y2="88%">
        <stop stop-color="#263c30"/><stop offset=".54" stop-color="#192a23"/><stop offset="1" stop-color="#101e1a"/>
      </linearGradient>
      <radialGradient id="tl-throne-light">
        <stop stop-color="#7ce839" stop-opacity=".5"/><stop offset=".52" stop-color="#45cf53" stop-opacity=".23"/>
        <stop offset="1" stop-color="#29ce65" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse class="tl-aura" cx="480" cy="163" rx="298" ry="224" fill="url(#tl-throne-light)"/>`;

  function figureMarkup(face) {
    const fist = `<g class="tl-grip"><circle r="5.6" class="tl-paper"/>
      <path class="tl-fingers" d="M-2-3Q0-4 2-2 M-2 0Q0-1 2 1 M-2 3Q0 2 2 4"/></g>`;
    return `<g class="tl-figure" aria-hidden="true">
      <path class="tl-cape"/><path class="tl-cape-folds"/>
      <defs><path id="tl-leg-left"/><path id="tl-leg-right"/></defs>
      <use class="tl-leg-clear" href="#tl-leg-left"/><use class="tl-leg-clear" href="#tl-leg-right"/>
      <use href="#tl-leg-left"/><use href="#tl-leg-right"/>
      <path class="tl-neck"/><path class="tl-torso"/>
      <path class="tl-arm"/><path class="tl-arm"/>
      <g class="tl-armor">
        <path class="tl-pauldron" d="M-22 7Q-19-2-13-2L-8 4L-13 12L-23 13Z M22 7Q19-2 13-2L8 4L13 12L23 13Z"/>
        <path class="tl-armor-panel" d="M-13 4L0 10L13 4L11 26L0 34L-11 26Z"/>
        <path class="tl-armor-inlay" d="M-11 9L0 16L11 9 M-8 21L0 27L8 21 M-9 37L0 42L9 37 M-8 47H8"/>
      </g>
      ${fist}${fist}
      <g class="tl-head">
        <circle class="tl-head-paper" r="16.8"/>
        ${face(0, 0)}
        <path class="tl-crown" d="M-11-13
          C-20-18-29-37-25-53 C-24-57-22-60-20-61
          C-23-43-15-31-9-24 L-4-21 L0-24 L4-21 L9-24
          C15-31 23-43 20-61 C22-60 24-57 25-53
          C29-37 20-18 11-13 L4-14 L0-11 L-4-14Z"/>
        <path class="tl-crown-detail" d="M-21-49Q-22-33-11-20 M21-49Q22-33 11-20 M-4-18L0-15L4-18"/>
      </g>
    </g>`;
  }

  window.PortfolioProjectThrone = function mount(plot, projectCount, onSeated) {
    const face = window.PortfolioSceneArt?.deskFaceAt;
    if (!face || !projectCount) {
      onSeated();
      return null;
    }
    const routes = makeStrands(projectCount);
    const beat = Math.min(REACH, REACH * 6 / routes.length);
    const settle = WALK + routes.length * beat;
    const endTime = settle + SIT;
    const gathered = gatheringPose(routes.length, routes);
    plot.innerHTML = `<svg class="tl-scene" viewBox="0 -178 960 552" focusable="false">
      <g aria-hidden="true">${lighting}${throne}</g>${strandsMarkup(routes)}${figureMarkup(face)}
    </svg>`;

    const scene = plot.querySelector('.tl-scene');
    const lines = routes.map((_, i) => plot.querySelector(`#tl-strand-${i}`));
    const strands = [...plot.querySelectorAll('.tl-strand')];
    const fibers = strands.map((strand) => strand.querySelectorAll('.tl-fiber'));
    const lastTips = routes.map(() => []);
    const pulses = strands.map((strand) => strand.querySelector('.tl-strand-pulse'));
    const legs = [plot.querySelector('#tl-leg-left'), plot.querySelector('#tl-leg-right')];
    const arms = [...plot.querySelectorAll('.tl-arm')];
    const grips = [...plot.querySelectorAll('.tl-grip')];
    const head = plot.querySelector('.tl-head');
    const neck = plot.querySelector('.tl-neck');
    const torso = plot.querySelector('.tl-torso');
    const cape = plot.querySelector('.tl-cape');
    const folds = plot.querySelector('.tl-cape-folds');
    const armor = plot.querySelector('.tl-armor');

    let leftBound = 0;
    let rightBound = VIEW_WIDTH;
    let walkTravel = 524;
    let lastBoundsKey = '';

    function updateBounds() {
      const rect = scene.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 0;
      if (!rect.width || !vw) return false;
      const scale = VIEW_WIDTH / rect.width;
      const nextLeft = -rect.left * scale;
      const nextRight = (vw - rect.left) * scale;
      const key = `${Math.floor(nextLeft / 40)}:${Math.ceil(nextRight / 40)}`;
      if (key === lastBoundsKey) return false;
      lastBoundsKey = key;
      leftBound = nextLeft;
      rightBound = nextRight;
      walkTravel = Math.max(524, 480 - leftBound + 60);
      routes.forEach((strand, i) => {
        extendSideStrand(strand, leftBound, rightBound);
        lastTips[i] = [];
      });
      return true;
    }

    function draw(time) {
      const sitting = clamp((time - settle) / SIT);
      const pose = time < WALK ? walkPose(time, walkTravel) : time < settle
        ? gatheringPose((time - WALK) / beat, routes) : sitPose(sitting, gathered);
      const [leftShoulder, rightShoulder] = pose.shoulders;
      const [leftHip, rightHip] = pose.hips;
      const shoulder = midpoint(leftShoulder, rightShoulder);
      const heldHands = [false, false];

      routes.forEach((strand, i) => {
        const { side, tip } = strand;
        const age = time - (WALK + (i + CONTACT / REACH) * beat);
        const held = age >= 0;
        // Loose tails stop drifting before the character reaches them.
        const float = held ? 0 : Math.sin(time / 330 + i) * 3 * (1 - clamp(time / WALK));
        const end = held ? pose.hands[side] : shift(tip, 0, float);
        const [lastX, lastY] = lastTips[i];
        if (end[0] !== lastX || end[1] !== lastY) {
          lastTips[i] = end;
          lines[i].setAttribute('d', strandPath(strand, end));
          const samples = strandSamples(strand, end);
          fibers[i].forEach((fiber, fiberIndex) => {
            fiber.setAttribute('d', fiberPath(samples, strand.fiberOffsets[fiberIndex]));
          });
        }
        strands[i].classList.toggle('is-held', held);
        const pulse = held ? clamp(age / 700) : 1;
        pulses[i].style.strokeDashoffset = String(-.92 + pulse * 1.14);
        pulses[i].style.opacity = String((1 - pulse) * .9);
        heldHands[side] ||= held;
      });

      head.setAttribute('transform', `translate(${pose.head.join(' ')}) rotate(${pose.tilt})`);
      neck.setAttribute('d', `M${shift(pose.head, 0, 14).join(' ')} L${shoulder.join(' ')}`);
      armor.setAttribute('transform', `translate(${shoulder.join(' ')})`);
      const drag = time < WALK ? (20 + Math.sin(time / 145) * 6) * (1 - ease(clamp((time / WALK - .84) / .16))) : 0;
      const hem = 346 - Math.sin(Math.PI * sitting) * 8;
      const leftHem = shoulder[0] - 37 - drag - ease(sitting) * 24;
      const rightHem = shoulder[0] + 35 - drag + ease(sitting) * 28;
      const centerHem = mix(hem - 3, 277, ease(sitting));
      cape.setAttribute('d', `M${leftShoulder.join(' ')} Q${leftShoulder[0] - 9 - drag} ${shoulder[1] + 67} ${leftHem} ${hem}
        Q${leftHem + 22} ${hem + 8} ${shoulder[0] - drag} ${centerHem}
        Q${rightHem - 18} ${hem + 8} ${rightHem} ${hem - 1}
        Q${rightShoulder[0] + 12 - drag} ${shoulder[1] + 56} ${rightShoulder.join(' ')}Z`);
      folds.setAttribute('d', `M${leftShoulder[0] + 4} ${leftShoulder[1] + 8}
        Q${leftShoulder[0] - drag} ${shoulder[1] + 61} ${leftHem + 11} ${hem - 4}
        M${rightShoulder[0] - 4} ${rightShoulder[1] + 8}
        Q${rightShoulder[0] - drag} ${shoulder[1] + 88} ${rightHem - 10} ${hem - 4}`);
      torso.setAttribute('d', `M${leftShoulder.join(' ')} Q${shoulder[0]} ${shoulder[1] - 9} ${rightShoulder.join(' ')}
        Q${rightShoulder[0] + 2} ${(rightShoulder[1] + rightHip[1]) / 2} ${rightHip.join(' ')}
        Q${shoulder[0]} ${(leftHip[1] + rightHip[1]) / 2 + 5} ${leftHip.join(' ')}
        Q${leftShoulder[0] - 2} ${(leftShoulder[1] + leftHip[1]) / 2} ${leftShoulder.join(' ')}Z`);

      pose.feet.forEach(([x, y], side) => {
        const [kx, ky] = pose.knees[side];
        const toe = side === 0 ? 1 - 2 * ease(clamp((time - WALK) / 220)) : 1;
        legs[side].setAttribute('d', `M${pose.hips[side].join(' ')} Q${kx} ${ky - 3} ${kx} ${ky}
          L${x} ${y} q${toe * 9} 3 ${toe * 12} 7 h${-toe * 15}`);
        arms[side].setAttribute('d', `M${pose.shoulders[side].join(' ')} L${pose.elbows[side].join(' ')}
          L${pose.hands[side].join(' ')}`);
        grips[side].setAttribute('transform', `translate(${pose.hands[side].join(' ')})`);
        grips[side].classList.toggle('is-holding', heldHands[side]);
      });
    }

    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let elapsed = 0;
    let lastFrame = null;
    let frame = null;
    let observer;
    let visible = !('IntersectionObserver' in window);
    let finished = false;

    function pause() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      lastFrame = null;
    }

    function finish() {
      if (finished) return;
      finished = true;
      pause();
      draw(endTime);
      scene.classList.add('tl-seated');
      onSeated();
      sync();
    }

    function replay() {
      pause();
      elapsed = 0;
      finished = false;
      scene.classList.remove('tl-seated');
      if (motion?.matches) finish();
      else {
        draw(0);
        sync();
      }
    }

    function tick(now) {
      if (lastFrame !== null) elapsed += now - lastFrame;
      lastFrame = now;
      if (elapsed >= endTime) {
        finish();
      } else {
        draw(elapsed);
        frame = requestAnimationFrame(tick);
      }
    }

    function sync() {
      const live = visible && !document.hidden && !motion?.matches;
      scene.classList.toggle('tl-scene-live', live);
      if (finished) return;
      if (motion?.matches) finish();
      else if (!live) pause();
      else if (frame === null) frame = requestAnimationFrame(tick);
    }

    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= .35;
        sync();
      }, { threshold: .35 });
      observer.observe(plot);
    }
    const handleResize = () => {
      if (updateBounds()) draw(finished ? endTime : elapsed);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    updateBounds();
    document.addEventListener('visibilitychange', sync);
    motion?.addEventListener?.('change', sync);
    if (motion?.matches || !observer) finish();
    else draw(0);
    return { finish, replay };
  };
})();
