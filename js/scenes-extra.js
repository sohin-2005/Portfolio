/* ============================================================
   scenes-extra.js — 5 additional full-bodied scenes +
   Scene settings and home-page side illustrations
   ============================================================ */

(function () {
  const host = document.querySelector('.illus[data-scene="desk"]');
  if (!host) return;

  const STORAGE_KEY = 'sohin-home-scene-v1';
  const AUTO_KEY = 'sohin-home-scene-auto-v1';
  const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  const INK = '#111';
  const W1 = 2.6, W2 = 2, W3 = 1.5;

  const S = (d, w, cls) =>
    '<path ' + (cls ? 'class="' + cls + '" ' : '') + 'd="' + d + '" fill="none" stroke="' + INK +
    '" stroke-width="' + (w || W1) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const C = (cx, cy, r, w, cls) =>
    '<circle ' + (cls ? 'class="' + cls + '" ' : '') + 'cx="' + cx + '" cy="' + cy + '" r="' + r +
    '" fill="none" stroke="' + INK + '" stroke-width="' + (w || W1) + '"/>';
  const Dot = (cx, cy, r, cls) =>
    '<circle ' + (cls ? 'class="' + cls + '" ' : '') + 'cx="' + cx + '" cy="' + cy + '" r="' + r +
    '" fill="' + INK + '"/>';
  const R = (x, y, w, h, rx, sw, cls) =>
    '<rect ' + (cls ? 'class="' + cls + '" ' : '') + 'x="' + x + '" y="' + y + '" width="' + w +
    '" height="' + h + '" rx="' + (rx || 0) + '" fill="none" stroke="' + INK +
    '" stroke-width="' + (sw || W1) + '" stroke-linejoin="round"/>';
  const floor = (x1, x2, y) =>
    '<line class="floor" x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y +
    '" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>';

  function headphonesAt(cx, cy) {
    return S('M' + (cx - 17) + ' ' + (cy - 2) + ' A17 17 0 0 1 ' + (cx + 17) + ' ' + (cy - 2), W2) +
      R(cx - 20, cy - 6, 5, 11, 2, W2) + R(cx + 15, cy - 6, 5, 11, 2, W2);
  }

  function head(cx, cy, glasses) {
    return (
      '<g class="headG">' +
        C(cx, cy, 16, W1) +
        S('M' + (cx - 13) + ' ' + (cy - 10) + ' Q' + cx + ' ' + (cy - 20) + ' ' + (cx + 13) + ' ' + (cy - 10), W2) +
        (glasses
          ? C(cx - 6, cy - 1, 5, W3) + C(cx + 6.5, cy - 1, 5, W3) + S('M' + (cx - 1) + ' ' + (cy - 1) + ' h2.5', W3)
          : '') +
        '<g class="eyes">' + Dot(cx - 6, cy - 1, 1.5) + Dot(cx + 6.5, cy - 1, 1.5) + '</g>' +
      '</g>'
    );
  }

  function vibeOperator() {
    return (
      S('M339 177 Q349 204 334 234 H296 M318 234 V280 M301 283 H336', W2) +
      '<g class="scx-vibe-operator scx-room-actor">' +
        // The thighs angle toward the desk, with one foot free to tap.
        S('M316 230 Q303 231 288 241 L289 279 Q283 280 279 283 H290', W2) +
        S('M302 229 Q286 233 275 238 L271 279', W1) +
        S('M271 279 Q266 281 258 281 Q256 283 260 284 H272', W2, 'scx-foot') +
        S('M302 179 Q292 190 282 194 L273 197 Q269 196 266 199 L274 200', W2) +
        S('M302 173 Q312 169 321 176 Q329 182 327 197 L324 228 Q309 233 295 227 L296 200', W1) +
        S('M317 181 Q310 193 296 198', W2) +
        '<g class="scx-type scx-console-hand scx-vibe-hand">' +
          S('M296 198 Q288 199 280 201 Q275 200 272 203 Q273 205 278 204 H282', W2) +
        '</g>' +
        S('M300 164 L302 173 M313 162 L315 173', W2) +
        '<g class="scx-vibe-head">' + deskFaceAt(305, 148) + headphonesAt(305, 148) + '</g>' +
      '</g>'
    );
  }

  function vibeSpeaker(x) {
    return R(x, 168, 23, 39, 4, W2) +
      C(x + 11.5, 177, 2.6, 1.1) +
      C(x + 11.5, 190, 7, W3) + C(x + 11.5, 190, 2.4, 1.05) +
      S('M' + (x + 7) + ' 201 h7', 1.05) + Dot(x + 17, 201, 0.9);
  }

  function vibeWorkstation() {
    return (
      S('M69 209 H294 M89 210 V282 M231 210 V282', W1) +
      vibeSpeaker(79) + vibeSpeaker(222) +
      // The widescreen pairs a code editor with a waveform and live levels.
      '<g class="scx-vibe-screen">' +
        R(110, 127, 106, 62, 5, W2) +
        R(115, 132, 96, 49, 2, 1.05) +
        S('M115 140 h96 M165 140 v41 M123 146 v27', 1.05) +
        Dot(121, 136, 0.95) + Dot(125, 136, 0.95) + Dot(129, 136, 0.95) +
        S('M128 147 h19 m-16 5 h26 m-22 5 h15 m-19 5 h24 m-18 5 h12 m-21 5 h22', 1.15) +
        S('M171 151 h5 l3 -4 l4 9 l5 -12 l4 12 l4 -7 l3 2 h6 M171 175 h34', 1.2) +
        S('M173 173 v-8', 1.5, 'scx-eq') + S('M180 173 v-13', 1.5, 'scx-eq scx-eq2') +
        S('M187 173 v-10', 1.5, 'scx-eq scx-eq3') + S('M194 173 v-14', 1.5, 'scx-eq scx-eq4') +
        S('M201 173 v-8', 1.5, 'scx-eq scx-eq2') +
        S('M162 189 V195 M149 195 h26', W3) +
      '</g>' +
      // Desktop audio interface and the laptop under the operator's hands.
      R(126, 197, 74, 10, 2, 1.3) +
      C(136, 202, 2.45, 1.05) + C(147, 202, 2.45, 1.05) +
      Dot(156, 202, 0.95) + Dot(160, 202, 0.95) + S('M169 201 h17 m-17 3 h10', 1.05) +
      '<g class="scx-vibe-laptop">' +
        S('M254 198 L248 169 Q248 167 251 167 H279 Q281 167 282 170 L288 198 Z', W2) +
        S('M257 194 L252 172 H278 L283 194 Z M256 179 l4 2 l-2 2 M263 183 h10 M258 188 h16', 1.05) +
        S('M254 198 H288 L296 207 H248 Z M252 204 h31', W3) +
      '</g>'
    );
  }

  const deskHead = host.querySelector('.sc-desk .fig-sit .headG');
  const deskOutline = deskHead?.querySelector('circle');
  function deskFaceAt(x, y) {
    // Reuse the desk face at its original size, with only a position change.
    return deskOutline
      ? '<g transform="translate(' + (x - Number(deskOutline.getAttribute('cx'))) + ' ' +
        (y - Number(deskOutline.getAttribute('cy'))) + ')">' + deskHead.outerHTML + '</g>'
      : head(x, y, true);
  }
  window.PortfolioSceneArt = { deskFaceAt };

  function missionOperator() {
    return (
      S('M270 181 Q278 204 264 233 H235 M251 234 V279 M234 282 H268', W2) +
      '<g class="scx-operator scx-room-actor">' +
        S('M243 231 Q235 235 226 242 L228 280 M227 279 Q219 281 217 283 H229', W2) +
        S('M232 230 Q221 233 212 239 L210 279 M210 279 Q204 281 197 281 Q194 284 198 284 H211', W1) +
        // The near forearm pivots at the elbow. Both hands reach the keyboard.
        S('M233 178 Q229 187 219 191 L205 196 Q200 194 196 198 L204 199', W2) +
        S('M233 173 Q241 169 249 174 Q258 178 258 190 L254 229 Q241 233 228 228 L230 198', W1) +
        S('M245 181 Q242 191 228 197', W2) +
        '<g class="scx-type scx-console-hand">' +
          S('M228 197 Q220 198 212 201 L207 200 Q203 200 201 203 Q203 205 208 203 L212 204', W2) +
        '</g>' +
        S('M232 164 L233 173 M246 164 L247 173', W2) +
        deskFaceAt(239, 148) +
      '</g>'
    );
  }

  function sceneWindow(id, x, y, scale = 1) {
    const clip = id + '-window-panes';
    return (
      '<g class="scx-window" transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' +
        '<clipPath id="' + clip + '"><rect width="150" height="83" rx="6"/></clipPath>' +
        '<g clip-path="url(#' + clip + ')">' +
          '<rect class="scx-sky-day" width="150" height="83"/>' +
          '<rect class="scx-sky-night" width="150" height="83"/>' +
          '<g class="scx-sun" transform="translate(-19 -4)" fill="none" stroke="#555" stroke-width="1.35" stroke-linecap="round">' +
            '<circle cx="71" cy="26" r="8"/>' +
            '<path d="M71 14 v-3 m0 27 v3 M59 26 h-3 m27 0 h3 M62 17 l-2 -2 m20 20 l2 2 M62 35 l-2 2 m20 -20 l2 -2"/>' +
          '</g>' +
          '<g class="scx-sky-stars" fill="#eee">' +
            '<circle cx="19" cy="17" r="1"/><circle cx="44" cy="39" r=".85"/>' +
            '<circle cx="63" cy="11" r=".8"/><circle cx="90" cy="29" r=".95"/>' +
            '<circle cx="123" cy="12" r="1"/><circle cx="138" cy="31" r=".8"/>' +
          '</g>' +
          '<path class="scx-moon" d="M105 11 a10 10 0 1 0 10 14 a8 8 0 0 1 -10 -14 Z" fill="none" stroke="#eee" stroke-width="1.45"/>' +
          '<path class="scx-horizon" d="M0 73 Q26 54 52 67 Q72 73 92 62 Q115 52 150 71 V83 H0 Z" stroke-width="1.2"/>' +
        '</g>' +
        R(0, 0, 150, 83, 6, W2) +
        S('M75 0 V83 M0 41 H150', W3, 'scx-window-divider') +
      '</g>'
    );
  }

  function cafeBulb(x, y) {
    return (
      '<g class="scx-cafe-bulb" transform="translate(' + x + ' ' + y + ')">' +
        '<g class="scx-bulb-light">' +
          '<circle cy="3" r="26" fill="url(#scx-cafe-glow)"/>' +
          S('M-15 4 h-5 M15 4 h5 M0 18 v5 M-11 14 l-4 4 M11 14 l4 4 M-13 -5 l-4 -3 M13 -5 l4 -3', 1.25, 'scx-bulb-rays') +
        '</g>' +
        S('M0 -45 v22', W3) +
        R(-5, -23, 10, 11, 2, W2) + S('M-4 -19 h8 M-4 -16 h8', 1.05) +
        S('M-4 -12 C-4 -8 -11 -6 -11 3 A11 11 0 0 0 11 3 C11 -6 4 -8 4 -12 Z', W2, 'scx-bulb-glass') +
        S('M-3 -11 V2 l1 2 l2 -3 l2 3 l1 -2 V-11', 1.15) +
      '</g>'
    );
  }

  function cafeFridge() {
    const bottle = (x, y) => '<g transform="translate(' + x + ' ' + y + ')">' +
      S('M-3 11 V3 L-1 0 V-4 H2 V0 L4 3 V11 Z M-3 6 h7', 1.05) + '</g>';
    return '<g class="scx-cafe-fridge">' +
      R(377, 119, 54, 162, 5, W2) + S('M381 281 v3 M427 281 v3', W2) +
      R(382, 126, 41, 119, 3, W3) + S('M386 164 h33 M386 201 h33 M427 172 v21', 1.45) +
      bottle(392, 152) + bottle(402, 152) + bottle(412, 152) +
      bottle(394, 189) + bottle(410, 189) +
      R(389, 222, 12, 12, 2, 1.1) + R(405, 217, 12, 17, 2, 1.1) +
      S('M387 257 h26 M387 262 h26 M387 267 h26', 1.15) + Dot(422, 262, 1.25) +
    '</g>';
  }

  function sipArm() {
    // The shoulder and elbow move separately, with the cup turning at the wrist.
    return '<g transform="translate(12 164)"><g class="scx-sip-shoulder">' +
      S('M0 0 Q13 10 22 16', W2) +
      '<g transform="translate(22 16)"><g class="scx-sip-elbow">' +
        S('M0 0 Q13 5 25 3', W2) +
        '<g transform="translate(25 3)"><g class="scx-sip-cup">' +
          S('M-18 2 H-3 V14 Q-3 18 -7 18 H-14 Q-18 18 -18 14 Z', W2, 'scx-mug') +
          S('M-3 6 H0 Q5 6 3 10 Q2 12 -3 12', W3) +
          C(1.5, 5, 2.5, W3, 'scx-mug') +
        '</g></g>' +
      '</g></g>' +
    '</g></g>';
  }

  function cafeGuest(x, mirror) {
    return '<g class="scx-cafe-guest' + (mirror ? ' scx-sip-later' : '') +
      '" transform="translate(' + x + ' 0) scale(' + (mirror ? -1 : 1) + ' 1)">' +
      S('M-22 214 h42 M-1 214 V282 M-16 284 h30', W1) +
      '<g' + (mirror ? ' class="scx-room-actor"' : '') + '>' +
      S('M0 210 L26 220 L30 282 M22 284 h16', W1) +
      S('M-18 154 Q-22 182 -18 208 h34 Q20 182 16 154 Q-1 147 -18 154 Z', W1) +
      S('M-1 145 V152', W2) + (mirror ? deskFaceAt(0, 129) : head(0, 129, false)) + sipArm() +
    '</g></g>';
  }

  function thinker() {
    return floor(14, 130, 177) +
      S('M63 118 Q62 141 60 171 M77 119 L78 170 M59 171 q-4 3 -11 3 h12 M77 171 q7 3 13 3 H77', W1) +
      S('M57 84 Q69 77 81 81 Q88 82 90 91 L83 118 Q71 122 58 118 Z', W1) +
      S('M57 86 Q48 101 47 115 L50 137 M68 71 V80 M77 71 L78 80', W2) + C(50, 138, 3, W3) +
      deskFaceAt(72, 55) +
      S('M84 86 Q94 86 103 76', W2) +
      '<g class="scx-ponder-arm">' +
        S('M103 76 Q101 63 96 58 Q96 54 92 51 L87 48 Q85 47 85 50 L91 56 Q93 61 97 62', W2) +
      '</g>' +
      '<g class="scx-ponder-dots">' + C(98, 36, 2, W3) + C(105, 28, 2.7, W3) + C(116, 22, 3.5, W3) + '</g>';
  }

  const orbitFigure = document.querySelector('[data-side-scene="think"]');
  if (orbitFigure) {
    orbitFigure.innerHTML = '<svg class="scene" viewBox="0 0 146 188" aria-hidden="true" focusable="false">' +
      thinker() + '</svg>';
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        orbitFigure.classList.toggle('scene-in-view', entry.isIntersecting);
      }, { threshold: 0.1 }).observe(orbitFigure);
    } else {
      orbitFigure.classList.add('scene-in-view');
    }
  }

  function officeWalker() {
    return (
      '<g class="scx-office-actor scx-room-actor"><g class="scx-walk-figure" transform="scale(1 .93)">' +
        '<g class="scx-walk-legL">' + S('M-6 -104 L-10 -6', W1) + S('M-16 -4 h15', W1) + '</g>' +
        '<g class="scx-walk-legR">' + S('M6 -104 L10 -6', W1) + S('M2 -4 h15', W1) + '</g>' +
        S('M-15 -164 Q-18 -134 -15 -106 Q0 -100 15 -106 Q18 -134 15 -164 Q0 -171 -15 -164 Z', W1, 'scx-tour-shirt') +
        S('M0 -174 V-167', W2) +
        S('M-14 -158 Q-20 -139 -21 -126 L-15 -100', W2, 'scx-walk-arm-back') +
        S('M14 -158 Q21 -141 20 -128 L31 -108', W2, 'scx-walk-arm-front') +
        deskFaceAt(0, -190) +
      '</g></g>'
    );
  }

  function studioDesk(x, y, stagger) {
    return '<g class="scx-studio-desk' + (stagger ? ' scx-studio-late' : '') + '" transform="translate(' + x + ' ' + y + ')">' +
      S('M0 0 h96 M9 1 v46 M85 1 v46 M61 17 h30 M77 17 v30', W2) +
      R(8, -34, 34, 27, 3, W3) + S('M25 -7 v6 M16 -24 h13 M16 -18 h19', 1.05) +
      S('M43 -2 h16 M65 16 L55 23 L52 45 M49 46 h9', W3) +
      S('M65 -32 q-6 12 -3 31 h21 q4 -16 0 -31 q-9 -5 -18 0 Z', W2) +
      S('M73 -39 v6', W3) +
      '<g class="scx-col-head">' + C(72, -51, 11, W2) + S('M64 -57 q7 -6 15 -2', 1.2) + Dot(68, -51, 1.1) + '</g>' +
      S('M67 -27 Q62 -16 57 -13', W3) +
      '<g transform="translate(57 -13)"><g class="scx-studio-type">' + S('M0 0 L-9 11 h-6', W3) + '</g></g>' +
      '</g>';
  }

  function studioBoard() {
    return R(39, 43, 150, 85, 5, W2) +
      S('M39 63 h150 M89 64 v63 M139 64 v63', 1.2) +
      '<g class="scx-tech-label"><text x="52" y="57">TO DO</text><text x="101" y="57">DOING</text><text x="153" y="57">DONE</text></g>' +
      R(52, 73, 21, 16, 2, W3) + S('M56 79 h12 M56 83 h7', .9) +
      R(54, 99, 19, 15, 2, W3) + R(105, 95, 20, 15, 2, W3) +
      '<g class="scx-studio-card">' + R(101, 73, 20, 15, 2, W3, 'scx-tour-shirt') + S('M105 78 h10 m-10 4 h6', 1) + '</g>' +
      R(154, 93, 20, 15, 2, W3) + S('M159 100 l3 3 l6 -6', 1.15) +
      '<g class="scx-studio-planner">' +
        S('M144 181 L142 216 M157 181 l3 35 M136 217 h10 M158 217 h9', W3) +
        S('M140 139 Q152 134 163 141 L161 181 Q151 185 140 181 Z', W2, 'scx-tour-shirt') +
        S('M151 133 v5', W3) + C(151, 122, 11, W2, 'scx-tour-shirt') + Dot(156, 121, 1) +
        '<g transform="translate(161 144)"><g class="scx-studio-point">' +
          S('M0 0 L14 -11 L13 -44', W3) + C(13, -45, 2.5, W3) +
        '</g></g>' +
      '</g>';
  }

  function serverRack(x, phase) {
    const bays = Array.from({ length: 5 }, (_, i) => {
      const y = 78 + i * 25;
      const led = 'scx-led scx-led' + (1 + (i + phase) % 3);
      return R(x + 6, y, 44, 19, 2, W3) +
        S('M' + (x + 11) + ' ' + (y + 6) + ' h17 m-17 5 h13', 1) +
        Dot(x + 37, y + 9, 1.7, led) + Dot(x + 44, y + 9, 1.2, 'scx-led scx-led' + (1 + (i + phase + 1) % 3));
    }).join('');
    const cx = x + 28;
    return R(x, 62, 56, 222, 4, W1) + bays +
      '<g transform="translate(' + cx + ' 236)">' +
        C(0, 0, 14, W2) +
        '<g class="scx-rack-fan" style="--scx-fan-cycle:' + [1.8, 2.2, 1.6][phase] + 's">' +
          S('M0 -3 Q-10 -14 -10 -5 Q-9 0 -3 0 M3 0 Q14 -10 5 -10 Q0 -9 0 -3 M0 3 Q10 14 10 5 Q9 0 3 0 M-3 0 Q-14 10 -5 10 Q0 9 0 3', W3) +
        '</g>' + C(0, 0, 2.7, W3) +
      '</g>' +
      S('M' + (x + 14) + ' 261 h28 m-28 6 h28 M' + (x + 7) + ' 284 v3 M' + (x + 49) + ' 284 v3', 1.1);
  }

  function serverConsole() {
    return '<g class="scx-server-console">' +
      R(31, 58, 115, 82, 5, W2) + S('M31 77 h115 M42 126 h91', 1.1) +
      '<g class="scx-tech-label"><text x="41" y="71">LOG STREAM</text><text x="44" y="135">SYSTEM READY</text></g>' +
      Dot(135, 68, 2.4, 'scx-led') +
      S('M43 87 h64 M43 95 h42 M43 103 h58 M43 111 h35 M43 119 h69', 1.3, 'scx-server-loglines') +
      S('M114 111 l5 -5 l5 2 l6 -11 l5 3', W3) +
      S('M148 90 H214 Q224 90 224 100 V113 H246 M224 113 V52 H340 V61', 1.25, 'scx-server-cable') +
      S('M148 90 H214 Q224 90 224 100 V113 H246 M224 113 V52 H340 V61', 1.35, 'scx-server-data') +
    '</g>';
  }

  function serverOperator() {
    return '<g class="scx-room-actor scx-server-operator">' +
      S('M174 184 L172 236 L171 280 M164 282 h11 M188 185 L191 235 L193 280 M192 282 h12', W2) +
      S('M166 145 Q176 139 192 145 Q198 156 195 181 Q184 190 167 185 Z', W1, 'scx-tour-shirt') +
      S('M173 135 v8', W2) +
      '<g class="scx-server-head">' + deskFaceAt(176, 118) + '</g>' +
      S('M185 151 Q175 164 161 168 L149 165 M169 149 Q159 154 151 161', W2) +
      '<g transform="translate(147 158) rotate(-16)">' +
        R(-12, -12, 23, 27, 3, W2, 'scx-tour-shirt') +
        S('M-7 -5 h13 m-13 5 h9 m-9 5 h13', 1.05, 'scx-server-tablet-lines') + Dot(0, 11, .9) +
      '</g>' +
    '</g>';
  }

  const EXTRA_SCENES = {
    deploy: {
      name: 'Mission Control',
      desc: 'A developer deploys code as the sky outside changes from day to night.',
      svg:
        floor(20, 440, 284) +
        sceneWindow('mission', 36, 34) +
        S('M218 106 Q274 66 333 46', 1.35, 'scx-launch-arc') +
        '<g class="scx-rocket" transform="translate(218 106) rotate(-35)">' +
          S('M-12 -4 Q5 -11 18 0 Q5 11 -12 4 Z M-8 -6 L-12 -10 L-16 -10 L-12 -4 M-8 6 L-12 10 L-16 10 L-12 4', W2) +
          C(5, 0, 3.1, W3) +
          S('M-15 0 h-11 M-15 -4 l-6 -1 M-15 4 l-6 1', W3, 'scx-exhaust') +
        '</g>' +
        // Server rack on the right
        '<g class="servers">' +
          R(356, 78, 70, 206, 5, W1) +
          R(365, 92, 52, 22, 3, W3) + R(365, 122, 52, 22, 3, W3) + R(365, 152, 52, 22, 3, W3) +
          Dot(375, 103, 2, 'scx-led') + Dot(384, 103, 2, 'scx-led scx-led2') +
          Dot(375, 133, 2, 'scx-led scx-led2') + Dot(384, 133, 2, 'scx-led scx-led3') +
          Dot(375, 163, 2, 'scx-led scx-led3') + Dot(384, 163, 2, 'scx-led') +
          C(391, 224, 16, W2, 'scx-fan') + S('M391 208 V240 M375 224 H407', W3, 'scx-fan') +
        '</g>' +
        // Foreground engineering bench + dual monitors + full seated dev
        S('M48 207 H222 M63 208 V282 M190 208 V282', W1) +
        R(71, 148, 60, 45, 4, W2) + S('M101 193 V205 M88 205 h26', W3) +
        R(141, 129, 67, 52, 4, W2) + S('M174 181 V194 M160 194 h28', W3) +
        S('M80 160 h30 M80 170 h40 M150 139 h32 M150 146 h42', W3) +
        R(150, 153, 48, 5, 2, 1.05) + S('M152 155.5 h44', 1.6, 'scx-deploy-progress') +
        '<text class="scx-deploy-label scx-deploy-working" x="150" y="171" aria-hidden="true">DEPLOYING</text>' +
        '<text class="scx-deploy-label scx-deploy-done" x="150" y="171" aria-hidden="true">DEPLOYED</text>' +
        S('M167 205 L173 199 H211 L218 205 Z M173 203 h23', W3) +
        missionOperator(),
    },

    music: {
      name: 'Vibe Coding',
      desc: 'Coding with headphones, two screens, and a live audio mixer.',
      svg:
        floor(20, 440, 284) +
        // Background: framed poster + vinyl shelf
        '<g class="scx-bg">' +
          R(48, 40, 69, 73, 4, W2) + C(82, 76, 24, W3) + C(82, 76, 5, W3) +
          S('M166 84 h96', W2) + R(174, 56, 24, 28, 2, W3) + R(204, 52, 24, 32, 2, W3) +
        '</g>' +
        vibeWorkstation() +
        // Floating music notes
        '<g class="scx-note">' + C(302, 108, 4, W3) + S('M306 108 V86 l14 -4 v18', W3) + C(316, 104, 4, W3) + '</g>' +
        '<g class="scx-note scx-n2">' + C(342, 92, 4, W3) + S('M346 92 V74 l8 3', W3) + '</g>' +
        vibeOperator(),
    },

    office: {
      name: 'Studio Sprint',
      desc: 'Walk through a shared studio with typing teammates and a moving sprint board.',
      svg:
        floor(20, 440, 284) +
        '<g class="scx-studio-background">' +
          studioBoard() + studioDesk(192, 193, false) + studioDesk(302, 193, true) +
          S('M227 92 h153 M235 94 v11 M371 94 v11 M260 38 v25 m-15 13 h30 l-7 -13 h-16 Z', W3) +
          R(314, 69, 21, 23, 2, 1.2) + R(340, 66, 18, 26, 2, 1.2) +
          S('M369 90 q-9 -13 -2 -24 q9 7 3 24 M369 90 q13 -10 14 -16 q4 14 -14 16', 1.1) +
          S('M47 237 h358', 1.1, 'scx-studio-depth') +
        '</g>' +
        officeWalker(),
    },

    cafe: {
      name: 'Coffee & Friends',
      desc: 'Two friends sip coffee under hanging bulbs that light up at night.',
      svg:
        floor(20, 440, 284) +
        '<defs><radialGradient id="scx-cafe-glow">' +
          '<stop offset="0" stop-color="#ffdb89" stop-opacity=".65"/>' +
          '<stop offset="1" stop-color="#ffdb89" stop-opacity="0"/>' +
        '</radialGradient></defs>' +
        sceneWindow('cafe', 146, 22, 1.12) +
        cafeBulb(111, 65) + cafeBulb(349, 65) + cafeFridge() +
        // Café table and conversation.
        S('M168 202 h124', W1) +
        S('M230 202 V282 M200 284 h60', W1) +
        '<g class="scx-cafe-rest-cup">' +
          S('M274 185 h15 v12 q0 4 -4 4 h-7 q-4 0 -4 -4 Z M274 189 h-3 q-4 0 -2 4 l5 2', W3) +
        '</g>' +
        S('M216 137 q14 -10 28 0', W3, 'scx-wave') +
        S('M220 125 q10 -8 20 0', W3, 'scx-wave scx-w2') +
        cafeGuest(130, false) + cafeGuest(330, true),
    },

    servers: {
      name: 'Server Room',
      desc: 'The developer reads live logs beside spinning racks and moving network signals.',
      svg:
        floor(20, 440, 284) +
        serverConsole() + serverRack(246, 0) + serverRack(312, 1) + serverRack(378, 2) +
        serverOperator(),
    },
  };

  const ALL_KEYS = ['desk', 'deploy', 'music', 'office', 'cafe', 'servers'];

  const originalDesk = host.querySelector('svg.scene');
  const stage = document.createElement('div');
  stage.className = 'scx-room-stage';
  host.prepend(stage);
  if (originalDesk) stage.appendChild(originalDesk);
  let activeRoom = originalDesk;
  let currentKey = 'desk';
  let autoRotate = false;
  let rotateTimer = 0;
  let transition;
  let visible = !('IntersectionObserver' in window);
  let introReady = document.documentElement.classList.contains('intro-done');

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    autoRotate = localStorage.getItem(AUTO_KEY) === '1';
    if (!autoRotate && ALL_KEYS.includes(saved)) currentKey = saved;
  } catch (e) { /* ignore */ }

  const settingsWrap = document.createElement('div');
  settingsWrap.className = 'scene-settings-wrap';
  const settingsBtn = document.createElement('button');
  settingsBtn.type = 'button';
  settingsBtn.className = 'scene-settings-btn';
  settingsBtn.setAttribute('aria-label', 'Scene settings');
  settingsBtn.setAttribute('aria-haspopup', 'dialog');
  settingsBtn.setAttribute('aria-expanded', 'false');
  settingsBtn.setAttribute('aria-controls', 'sceneSettings');
  settingsBtn.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">' +
      '<path d="M10 3h4l.7 2.7 2 .9 2.4-1.3 2 3.5-1.9 1.9v2.6l1.9 1.9-2 3.5-2.4-1.3-2 .9L14 21h-4l-.7-2.7-2-.9-2.4 1.3-2-3.5 1.9-1.9v-2.6L2.9 8.8l2-3.5 2.4 1.3 2-.9 Z"/>' +
      '<circle cx="12" cy="12" r="3.1"/>' +
    '</svg>';
  settingsWrap.appendChild(settingsBtn);
  host.appendChild(settingsWrap);

  function buildRoom(key) {
    if (key === 'desk') {
      originalDesk?.dispatchEvent(new Event('scene:hold'));
      return originalDesk;
    }
    const scene = EXTRA_SCENES[key];
    const room = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    room.setAttribute('class', 'scene sc-' + key);
    room.setAttribute('viewBox', '0 0 460 320');
    room.setAttribute('fill', 'none');
    room.setAttribute('role', 'img');
    room.setAttribute('aria-label', scene.desc);
    room.innerHTML = scene.svg;
    return room;
  }

  function rememberRoom(key, room) {
    activeRoom = room;
    currentKey = key;
    try { localStorage.setItem(STORAGE_KEY, key); } catch (e) { /* ignore */ }
    syncModal();
  }

  function renderScene(key) {
    const room = buildRoom(key);
    if (!room) return;
    if (activeRoom === originalDesk && room !== originalDesk) {
      originalDesk.dispatchEvent(new Event('scene:hold'));
    }
    stage.replaceChildren(room);
    rememberRoom(key, room);
    if (key === 'desk' && !autoRotate) room.dispatchEvent(new Event('scene:release'));
  }

  /* ---------- Popup Modal ---------- */
  const modal = document.createElement('div');
  modal.className = 'scene-modal';
  modal.id = 'sceneSettings';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'sceneSettingsTitle');
  modal.innerHTML =
    '<div class="scene-modal-card">' +
      '<div class="scene-modal-head">' +
        '<h3 class="scene-modal-title" id="sceneSettingsTitle">Choose a scene</h3>' +
        '<button type="button" class="scene-modal-close">Close</button>' +
      '</div>' +
      '<div class="scene-modal-preview" aria-hidden="true" inert></div>' +
      '<div class="scene-modal-grid">' +
        ALL_KEYS.map((k) => (
          '<button type="button" class="scene-opt" data-scene-key="' + k + '">' +
            (k === 'desk' ? 'Original Desk' : EXTRA_SCENES[k].name) +
          '</button>'
        )).join('') +
      '</div>' +
      '<div class="scene-modal-foot">' +
        '<label class="scene-auto-toggle"><input type="checkbox" id="sceneAutoChk"> Auto-rotate · 8 seconds in each room</label>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);

  const autoChk = modal.querySelector('#sceneAutoChk');
  const closeBtn = modal.querySelector('.scene-modal-close');
  const preview = modal.querySelector('.scene-modal-preview');

  function syncModal() {
    modal.querySelectorAll('.scene-opt').forEach((btn) => {
      const selected = btn.dataset.sceneKey === currentKey;
      btn.classList.toggle('on', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    if (autoChk) autoChk.checked = autoRotate;
  }

  function showPreview() {
    if (!activeRoom) return;
    const art = activeRoom.cloneNode(true);
    if (currentKey === 'desk') art.setAttribute('class', 'scene sc-desk act-code still');
    // The preview and the main scene can share the page without sharing their SVG IDs.
    preview.innerHTML = art.outerHTML
      .replace(/\bid="([^"]+)"/g, 'id="scene-preview-$1"')
      .replace(/url\(#([^)]+)\)/g, 'url(#scene-preview-$1)');
  }

  function openModal() {
    stopAuto();
    syncModal();
    modal.hidden = false;
    modal.classList.add('open');
    showPreview();
    settingsBtn.setAttribute('aria-expanded', 'true');
    modal.querySelector('.scene-opt.on')?.focus();
  }
  function closeModal() {
    modal.classList.remove('open');
    modal.hidden = true;
    preview.replaceChildren();
    settingsBtn.setAttribute('aria-expanded', 'false');
    settingsBtn.focus();
    startAuto();
  }

  settingsBtn.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab') {
      const last = autoChk;
      if (e.shiftKey && document.activeElement === closeBtn) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        closeBtn.focus();
      }
    }
  });

  modal.querySelectorAll('.scene-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.sceneKey === currentKey) return;
      renderScene(btn.dataset.sceneKey);
      showPreview();
    });
  });

  function stopAuto() {
    clearTimeout(rotateTimer);
    transition?.cancel();
    transition = null;
    stage.classList.remove('scx-transitioning');
  }

  function startAuto() {
    clearTimeout(rotateTimer);
    const tour = window.PortfolioSceneTour;
    if (!tour || !autoRotate || !introReady || !visible || document.hidden ||
        motionPreference?.matches || !modal.hidden || transition || !activeRoom) return;
    if (currentKey === 'desk') activeRoom.dispatchEvent(new Event('scene:hold'));
    rotateTimer = setTimeout(() => {
      const key = ALL_KEYS[(ALL_KEYS.indexOf(currentKey) + 1) % ALL_KEYS.length];
      const target = buildRoom(key);
      if (!target) { startAuto(); return; }
      stage.classList.add('scx-transitioning');
      transition = tour.play({
        stage, source: activeRoom, target, from: currentKey, to: key,
        face: deskFaceAt, headphones: headphonesAt,
        complete(room) {
          transition = null;
          stage.classList.remove('scx-transitioning');
          rememberRoom(key, room);
          startAuto();
        },
      });
    }, 8000);
  }

  function syncAuto() {
    stage.classList.toggle('scx-stage-paused', !visible || document.hidden);
    if (visible && !document.hidden && !motionPreference?.matches) startAuto();
    else stopAuto();
  }

  autoChk.addEventListener('change', () => {
    autoRotate = autoChk.checked;
    try { localStorage.setItem(AUTO_KEY, autoRotate ? '1' : '0'); } catch (e) { /* ignore */ }
    if (autoRotate && currentKey !== 'desk') {
      renderScene('desk');
      showPreview();
    }
    if (!autoRotate && currentKey === 'desk') activeRoom?.dispatchEvent(new Event('scene:release'));
    syncAuto();
  });

  if (currentKey !== 'desk') renderScene(currentKey);
  else if (autoRotate) originalDesk?.dispatchEvent(new Event('scene:hold'));
  if (!introReady) {
    const intro = new MutationObserver(() => {
      if (!document.documentElement.classList.contains('intro-done')) return;
      introReady = true;
      intro.disconnect();
      syncAuto();
    });
    intro.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncAuto();
    }, { threshold: 0.15 }).observe(stage);
  }
  document.addEventListener('visibilitychange', syncAuto);
  motionPreference?.addEventListener?.('change', syncAuto);
  window.addEventListener('pagehide', stopAuto);
  window.addEventListener('pageshow', syncAuto);
  syncAuto();
})();
