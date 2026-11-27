/**
 * High-Gloss 3D-Shaded Layered SVG Pochita Mascot for the Booster Pack Front.
 * Uses separated live DOM layers (.eye, .pupil, .smile, .ouch, .drip, .tail)
 * so the pack physics loop drives smooth cursor-tracking pupils, blinking,
 * hover smile, tug stretch, and painful > < wince + sweat drop while tearing!
 */

export function createPochitaMarkup() {
  return `
    <!-- Soft contact drop shadow behind Pochita on the foil pouch -->
    <svg class="pochita-shade" viewBox="0 0 240 240" aria-hidden="true">
      <ellipse cx="120" cy="146" rx="72" ry="64" fill="#000"/>
    </svg>

    <!-- Main 3D-shaded glossy vinyl Pochita body -->
    <svg class="pochita-body" viewBox="0 0 240 240" aria-hidden="true">
      <defs>
        <!-- Glossy 3D tangerine vinyl body gradient -->
        <radialGradient id="po-body" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ffb15c"/>
          <stop offset="32%" stop-color="#ff7426"/>
          <stop offset="72%" stop-color="#e5440e"/>
          <stop offset="100%" stop-color="#9c1c05"/>
        </radialGradient>
        <!-- Soft top specular dome highlight -->
        <radialGradient id="po-spec" cx="42%" cy="22%" r="48%">
          <stop offset="0%" stop-color="#fff8ec" stop-opacity="0.72"/>
          <stop offset="45%" stop-color="#ffd5a6" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#ff7a29" stop-opacity="0"/>
        </radialGradient>
        <!-- Warm rosy blush -->
        <radialGradient id="po-blush" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ff385c" stop-opacity="0.58"/>
          <stop offset="100%" stop-color="#ff385c" stop-opacity="0"/>
        </radialGradient>
        <!-- Brushed steel chainsaw blade -->
        <linearGradient id="po-blade" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#a5b2c2"/>
          <stop offset="28%" stop-color="#f7fbff"/>
          <stop offset="56%" stop-color="#cfd8e4"/>
          <stop offset="85%" stop-color="#7c8a9c"/>
          <stop offset="100%" stop-color="#dfe7f2"/>
        </linearGradient>
        <!-- Dark metallic handlebar -->
        <linearGradient id="po-handle" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#4e5563"/>
          <stop offset="50%" stop-color="#22252e"/>
          <stop offset="100%" stop-color="#111218"/>
        </linearGradient>
        <!-- Cute paw shading -->
        <radialGradient id="po-paw" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#ff9947"/>
          <stop offset="65%" stop-color="#e04610"/>
          <stop offset="100%" stop-color="#8f1c05"/>
        </radialGradient>
      </defs>

      <!-- Starter Pull-Cord Ring Tail (curling out right side) -->
      <g class="po-tail">
        <path d="M180 154 C198 152, 206 138, 205 124" fill="none" stroke="#181a22" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M205 122 C217 116, 224 103, 217 94 C211 86, 198 92, 199 104 C200 112, 204 118, 205 122 Z"
              fill="none" stroke="#1d2029" stroke-width="6" stroke-linejoin="round"/>
        <path d="M205 122 C217 116, 224 103, 217 94 C211 86, 198 92, 199 104"
              fill="none" stroke="#6b7485" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/>
      </g>

      <!-- Chainsaw Top Handlebar behind head -->
      <path d="M84 82 C84 56, 100 48, 120 48 C140 48, 156 56, 156 82"
            fill="none" stroke="url(#po-handle)" stroke-width="12" stroke-linecap="round"/>
      <path d="M89 77 C90 58, 103 52, 120 52 C137 52, 150 58, 151 77"
            fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2" stroke-linecap="round"/>

      <!-- Rear stubby legs -->
      <ellipse cx="76" cy="192" rx="19" ry="15" fill="url(#po-paw)"/>
      <ellipse cx="164" cy="192" rx="19" ry="15" fill="url(#po-paw)"/>

      <!-- Plump rounded Pochita torso/head -->
      <path d="M52 142 C52 94, 78 68, 120 68 C162 68, 188 94, 188 142 C188 182, 162 204, 120 204 C78 204, 52 182, 52 142 Z"
            fill="url(#po-body)"/>
      <!-- Glossy 3D top dome reflection -->
      <path d="M62 126 C64 90, 86 73, 120 73 C154 73, 176 90, 178 126 C166 108, 146 102, 120 102 C94 102, 74 108, 62 126 Z"
            fill="url(#po-spec)"/>
      <!-- Rim sheen along bottom-right curve -->
      <path d="M66 168 C78 194, 102 200, 120 200 C150 200, 174 184, 182 156"
            fill="none" stroke="rgba(255,210,160,0.34)" stroke-width="4" stroke-linecap="round"/>

      <!-- Cute chubby ears -->
      <ellipse cx="74" cy="90" rx="14" ry="11" transform="rotate(-34 74 90)" fill="url(#po-paw)"/>
      <ellipse cx="166" cy="90" rx="14" ry="11" transform="rotate(34 166 90)" fill="url(#po-paw)"/>

      <!-- Front stubby paws -->
      <ellipse cx="90" cy="197" rx="18" ry="13" fill="url(#po-paw)"/>
      <ellipse cx="150" cy="197" rx="18" ry="13" fill="url(#po-paw)"/>
      <ellipse cx="86" cy="193" rx="6" ry="3.5" fill="rgba(255,240,220,0.35)"/>
      <ellipse cx="146" cy="193" rx="6" ry="3.5" fill="rgba(255,240,220,0.35)"/>

      <!-- Metallic Chainsaw Blade emerging from forehead -->
      <g>
        <!-- Saw teeth along left & right edges -->
        <path d="M107 82 L101 76 L108 71 L102 64 L109 59 L103 52 L110 47 L105 40 L112 35 L110 27 L117 25 L120 17 L123 25 L130 27 L128 35 L135 40 L130 47 L137 52 L131 59 L138 64 L132 71 L139 76 L133 82 Z"
              fill="#3c4350"/>
        <!-- Main gleaming steel bar -->
        <path d="M109 86 L109 36 C109 27, 114 22, 120 22 C126 22, 131 27, 131 36 L131 86 Z"
              fill="url(#po-blade)" stroke="#2c313b" stroke-width="2.2"/>
        <!-- Center machined slot -->
        <rect x="117.5" y="34" width="5" height="40" rx="2.5" fill="#4f5866" opacity="0.72"/>
        <!-- Rivet collar where blade mounts into Pochita's forehead -->
        <rect x="104" y="80" width="32" height="10" rx="5" fill="#2a2e38"/>
        <rect x="107" y="82" width="26" height="3" rx="1.5" fill="rgba(255,255,255,0.32)"/>
      </g>

      <!-- Soft rosy cheeks -->
      <ellipse cx="77" cy="150" rx="16" ry="10" fill="url(#po-blush)"/>
      <ellipse cx="163" cy="150" rx="16" ry="10" fill="url(#po-blush)"/>
    </svg>

    <!-- Live animated Left & Right Eyes (blink + pupils follow pointer!) -->
    <i class="eye" style="left:31.5%;top:51.5%;width:12.5%;aspect-ratio:1;">
      <svg class="pupil" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="14" fill="#17141a"/>
        <circle cx="13" cy="12" r="4.6" fill="#fff"/>
        <circle cx="22.5" cy="22" r="2.2" fill="#fff" opacity="0.82"/>
      </svg>
    </i>
    <i class="eye" style="left:56%;top:51.5%;width:12.5%;aspect-ratio:1;">
      <svg class="pupil" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="14" fill="#17141a"/>
        <circle cx="13" cy="12" r="4.6" fill="#fff"/>
        <circle cx="22.5" cy="22" r="2.2" fill="#fff" opacity="0.82"/>
      </svg>
    </i>

    <!-- Adorable Pochita ':3' puppy mouth -->
    <svg class="smile" style="left:41.5%;top:62.5%;width:17%;" viewBox="0 0 48 28" aria-hidden="true">
      <path d="M8 10 C8 19, 20 19, 24 12 C28 19, 40 19, 40 10"
            fill="none" stroke="#1b1418" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Tiny cute pink tongue peek -->
      <path d="M20 15.5 C20 22, 28 22, 28 15.5 Z" fill="#ff5a79"/>
    </svg>

    <!-- Pain / Wince face while tearing the foil pack (> < and wavy mouth!) -->
    <svg class="ouch" style="left:28%;top:51%;width:44%;" viewBox="0 0 120 56" aria-hidden="true">
      <path d="M12 10 L32 20 L12 30" fill="none" stroke="#1b1418" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M108 10 L88 20 L108 30" fill="none" stroke="#1b1418" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M40 42 Q47 34 54 42 T68 42 T80 42" fill="none" stroke="#1b1418" stroke-width="4.6" stroke-linecap="round"/>
    </svg>

    <!-- Glossy anime sweat drop when hurt -->
    <svg class="drip" style="left:69%;top:37%;width:11%;" viewBox="0 0 32 42" aria-hidden="true">
      <path d="M16 3 C22 15, 28 22, 28 29 C28 36, 22.5 40, 16 40 C9.5 40, 4 36, 4 29 C4 22, 10 15, 16 3 Z"
            fill="#8de4ff" stroke="#1c5a7a" stroke-width="2"/>
      <ellipse cx="12" cy="27" rx="3" ry="5.5" transform="rotate(-14 12 27)" fill="#fff" opacity="0.82"/>
    </svg>
  `;
}
