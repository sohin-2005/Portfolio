/* One character crosses the moving room boundaries during the automatic tour. */
(function () {
  const width = 460;
  const floor = 283;
  const standing = (x) => ({
    hip: [x, 186], head: [x + 3, 106], knee: [x + 2, 234], shoe: [x + 3, floor],
    elbow: [x + 15, 168], hand: [x + 17, 192],
  });
  const roomPoses = {
    desk: { sitting: true, pose: { hip: [318, 207], head: [316, 126], knee: [276, 215], shoe: [272, 279], elbow: [288, 179], hand: [267, 192] } },
    deploy: { sitting: true, pose: { hip: [243, 230], head: [239, 148], knee: [211, 239], shoe: [210, 282], elbow: [228, 197], hand: [207, 202] } },
    music: { sitting: true, pose: { hip: [309, 230], head: [305, 148], knee: [275, 238], shoe: [271, 282], elbow: [296, 198], hand: [277, 203] } },
    office: { pose: standing(61) },
    cafe: { sitting: true, pose: { hip: [330, 208], head: [330, 129], knee: [305, 220], shoe: [300, 282], elbow: [296, 180], hand: [272, 183] } },
    servers: { pose: { ...standing(181), head: [176, 118], elbow: [161, 168], hand: [149, 166] } },
  };

  const range = (value) => Math.min(1, Math.max(0, value));
  const ease = (value) => value * value * (3 - 2 * value);
  const mix = (a, b, t) => a + (b - a) * t;
  const point = ([x, y], [endX, endY], t) => [mix(x, endX, t), mix(y, endY, t)];
  const tweenPose = (a, b, t) => Object.fromEntries(
    Object.keys(a).map((key) => [key, point(a[key], b[key], t)])
  );
  const shift = (pose, distance) => Object.fromEntries(
    Object.entries(pose).map(([key, [x, y]]) => [key, [x + distance, y]])
  );
  const xy = ([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1);

  function buildActor(stage, face, headphones) {
    stage.insertAdjacentHTML('beforeend',
      '<svg class="scene scx-tour-bridge" viewBox="0 0 460 320" aria-hidden="true">' +
        '<g class="scx-tour-door" fill="none" stroke="currentColor" stroke-linecap="round">' +
          '<path d="M-35 284H33 M-17 284V114 Q-17 99 0 99 Q17 99 17 114 V284"/>' +
          '<path d="M-12 282V115 Q-12 104 0 104 Q12 104 12 115 V282" opacity=".45"/>' +
        '</g>' +
        '<g class="scx-tour-actor" fill="none" stroke="#111" stroke-linecap="round" stroke-linejoin="round">' +
          '<path data-far-leg stroke-width="1.8"/><path data-leg stroke-width="2.5"/>' +
          '<path data-far-arm stroke-width="1.7"/>' +
          '<path data-body class="scx-tour-shirt" stroke-width="2.5"/>' +
          '<path data-neck stroke-width="1.8"/><path data-arm stroke-width="2"/>' +
          '<g data-head>' + face(0, 0) + '</g>' +
          '<g data-headphones opacity="0">' + headphones(0, 0) + '</g>' +
        '</g>' +
      '</svg>');
    const svg = stage.lastElementChild;
    const actor = svg.querySelector('.scx-tour-actor');
    const door = svg.querySelector('.scx-tour-door');
    const parts = {};
    ['far-leg', 'leg', 'far-arm', 'body', 'neck', 'arm', 'head', 'headphones'].forEach((key) => {
      parts[key] = svg.querySelector('[data-' + key + ']');
    });
    const path = (key, d) => parts[key].setAttribute('d', d);
    const position = (key, location) => parts[key].setAttribute('transform', 'translate(' + xy(location) + ')');

    function draw(pose, foot, walk, headset) {
      const { hip: [x, y], head, knee, shoe, elbow, hand } = pose;
      const shoulder = [head[0] + 5, head[1] + 27];
      const facing = walk ? 1 : foot;
      const farKnee = walk ? walk[0] : [knee[0] + 11, knee[1] + 4];
      const farShoe = walk ? walk[1] : [shoe[0] + 11, shoe[1]];
      const leg = (joint, ankle, offset) =>
        'M' + xy([x + offset, y]) + ' Q' + xy(point([x + offset, y], joint, .53)) + ' ' + xy(joint) +
        ' L' + xy([ankle[0], ankle[1] - 3]) + ' q' + (4 * facing) + ' 2 ' + (10 * facing) + ' 3 h' + (-10 * facing);
      path('far-leg', leg(farKnee, farShoe, 4));
      path('leg', leg(knee, shoe, -4));
      const nearShoulder = [shoulder[0] - 2, shoulder[1] + 8];
      const farHand = walk ? [2 * x - hand[0] + 13, hand[1] - 5] : [hand[0] + 7, hand[1] - 4];
      path('far-arm', 'M' + xy([shoulder[0] - 11, shoulder[1] + 4]) + ' Q' +
        xy([elbow[0] - 10, elbow[1] - 11]) + ' ' + xy(farHand));
      path('body', 'M' + xy([shoulder[0] - 22, shoulder[1]]) + ' Q' +
        xy([shoulder[0] - 10, shoulder[1] - 9]) + ' ' + xy([shoulder[0] + 7, shoulder[1] - 1]) +
        ' Q' + xy([x + 20, y - 37]) + ' ' + xy([x + 13, y - 1]) +
        ' Q' + xy([x, y + 5]) + ' ' + xy([x - 13, y - 1]) +
        ' Q' + xy([x - 17, y - 25]) + ' ' + xy([shoulder[0] - 22, shoulder[1]]) + ' Z');
      path('neck', 'M' + xy([head[0] - 4, head[1] + 17]) + ' L' + xy([shoulder[0] - 11, shoulder[1] - 3]));
      path('arm', 'M' + xy(nearShoulder) + ' Q' + xy(point(nearShoulder, elbow, .7)) + ' ' + xy(elbow) +
        ' Q' + xy(point(elbow, hand, .55)) + ' ' + xy(hand) + ' q-2 2 -4 0');
      position('head', head);
      if (headset) position('headphones', headset);
      parts.headphones.setAttribute('opacity', headset ? '1' : '0');
    }

    return { svg, actor, door, draw };
  }

  function walkPose(start, end, progress) {
    const distance = end - start;
    const x = mix(start, end, progress);
    const stride = 51;
    const step = (x - start) / stride;
    const fade = range(Math.min(step * 2, (distance / stride - step) * 2));
    function foot(phase, offset) {
      const norm = phase % 2;
      const p = norm % 1;
      const swing = norm >= 1;
      const travel = swing ? -.5 - p + 2 * ease(p) : .5 - p;
      const rise = swing ? 10 * Math.sin(p * Math.PI) : 0;
      return [x + offset + fade * stride * travel, floor - rise * fade];
    }
    const near = foot(step, 3);
    const far = foot(step + 1, -4);
    const knee = (shoe) => [mix(x, shoe[0], .55) + 4 + (floor - shoe[1]) * .36, 235 - (floor - shoe[1]) * .4];
    const pose = standing(x);
    const lift = Math.abs(Math.sin(step * Math.PI)) * 2.4 * fade;
    pose.hip[1] -= lift;
    pose.head[1] -= lift;
    pose.shoe = near;
    pose.knee = knee(near);
    pose.hand[0] += Math.cos(step * Math.PI) * 21 * fade;
    pose.hand[1] -= lift;
    return { pose, far: [knee(far), far] };
  }

  function play({ stage, source, target, from, to, face, headphones, complete }) {
    const departing = roomPoses[from];
    const arriving = roomPoses[to];
    const leavingPose = from === 'office' ? standing(397) : departing.pose;
    const risingX = departing.sitting ? leavingPose.hip[0] - 16 : leavingPose.hip[0];
    const seated = arriving.pose;
    const arrivalX = seated.hip[0] - (arriving.sitting ? 16 : 0);
    const start = standing(risingX);
    const end = standing(arrivalX);
    const standTime = departing.sitting ? 650 : 470;
    const walkTime = Math.round(950 + (width + arrivalX - risingX) * 3.45);
    const headphonesTime = to === 'music' ? 780 : 0;
    const settleTime = arriving.sitting ? 640 : 330;
    const total = standTime + walkTime + headphonesTime + settleTime;
    let raf = 0;
    let begun;
    let ended = false;

    source.classList.add('scx-room-empty');
    target.classList.add('scx-room-empty', 'scx-room-entering');
    target.setAttribute('aria-hidden', 'true');
    stage.appendChild(target);
    const traveler = buildActor(stage, face, headphones);

    function rooms(scroll) {
      source.style.transform = 'translateX(' + (-100 * scroll) + '%)';
      target.style.transform = 'translateX(' + (100 * (1 - scroll)) + '%)';
      traveler.door.setAttribute('transform', 'translate(' + (width * (1 - scroll)) + ' 0)');
      traveler.door.style.opacity = Math.min(1, scroll * 8, (1 - scroll) * 8);
    }

    function render(ms) {
      const leave = range(ms / 105);
      const arrive = range((ms - total + 115) / 115);
      source.style.setProperty('--scx-actor-opacity', 1 - leave);
      target.style.setProperty('--scx-actor-opacity', arrive);
      traveler.actor.style.opacity = Math.min(leave, 1 - arrive);
      if (ms < standTime) {
        rooms(0);
        const t = ease(range(ms / standTime));
        const p = tweenPose(leavingPose, start, t);
        p.head[0] -= 9 * Math.sin(Math.PI * t);
        let ear = null;
        if (from === 'music') {
          const reach = ease(range(ms / 220));
          const lower = ease(range((ms - 220) / (standTime - 220)));
          ear = point(p.head, [p.head[0] + 17, p.head[1] + 26], lower);
          p.hand = point(p.hand, [ear[0] + 9, ear[1]], reach);
          p.elbow = point(p.elbow, [ear[0] + 14, ear[1] + 17], reach);
        }
        traveler.draw(p, t < .55 ? -1 : 1, null, t < .93 ? ear : null);
        return;
      }
      const crossing = ms - standTime;
      if (crossing < walkTime) {
        const p = ease(range(crossing / walkTime));
        const scroll = ease(p);
        rooms(scroll);
        const walking = walkPose(risingX, arrivalX + width, p);
        traveler.draw(shift(walking.pose, -width * scroll), 1,
          walking.far.map(([x, y]) => [x - width * scroll, y]), null);
        return;
      }
      rooms(1);
      const landed = crossing - walkTime;
      if (landed < headphonesTime) {
        const up = ease(range(landed / 465));
        const down = ease(range((landed - 465) / (headphonesTime - 465)));
        const ear = point([end.head[0] + 21, end.head[1] + 28], end.head, up);
        const p = { ...end,
          hand: point([ear[0] + 11, ear[1] + 1], end.hand, down),
          elbow: point([ear[0] + 17, ear[1] + 19], end.elbow, down),
        };
        traveler.draw(p, -1, null, ear);
        return;
      }
      const settle = ease(range((landed - headphonesTime) / settleTime));
      const p = tweenPose(end, seated, settle);
      p.head[0] -= arriving.sitting ? 7 * Math.sin(Math.PI * settle) : 0;
      traveler.draw(p, arriving.sitting ? -1 : 1, null, to === 'music' ? p.head : null);
    }

    function stop(commit) {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(raf);
      traveler.svg.remove();
      source.classList.remove('scx-room-empty');
      target.classList.remove('scx-room-empty', 'scx-room-entering');
      source.style.removeProperty('--scx-actor-opacity');
      target.style.removeProperty('--scx-actor-opacity');
      target.removeAttribute('aria-hidden');
      source.style.removeProperty('transform');
      target.style.removeProperty('transform');
      if (commit) {
        source.remove();
        complete(target);
      } else {
        target.remove();
      }
    }

    function frame(now) {
      if (begun === undefined) begun = now;
      const elapsed = now - begun;
      render(elapsed);
      if (elapsed < total) raf = requestAnimationFrame(frame);
      else stop(true);
    }

    render(0);
    raf = requestAnimationFrame(frame);
    return { cancel: () => stop(false) };
  }

  window.PortfolioSceneTour = { play };
})();
