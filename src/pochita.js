/**
 * Authentic Anime-Styled Chibi Pochita Mascot (modeled after official Chainsaw Man art):
 * - Smooth plump earless tangerine-orange puppy loaf silhouette with crisp dark ink outlines
 * - Wide rounded-paddle metallic chainsaw blade wrapped in dark segmented chain track + sharp teeth
 * - Thick angular matte-black rear chainsaw handlebar
 * - Iconic large white-ringed eyes (dark pupils track cursor & blink!)
 * - Plump 'w'-shaped puppy cheeks/muzzle, sitting paws, and triangular starter pull-cord tail
 * - Live animated expressions: cursor tracking, blinking, hover smile, tail wag, and > < wince + sweat drop!
 */

export function createPochitaMarkup() {
  return `
    <!-- Soft contact shadow on the foil pack -->
    <svg class="pochita-shade" viewBox="0 0 260 260" aria-hidden="true">
      <ellipse cx="130" cy="204" rx="76" ry="22" fill="#000"/>
    </svg>

    <!-- Main Anime-Cel + Soft Studio Shaded Pochita -->
    <svg class="pochita-body" viewBox="0 0 260 260" aria-hidden="true">
      <defs>
        <radialGradient id="po-fur" cx="42%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ff9342"/>
          <stop offset="42%" stop-color="#f26422"/>
          <stop offset="85%" stop-color="#d94412"/>
          <stop offset="100%" stop-color="#b8300a"/>
        </radialGradient>
        <radialGradient id="po-belly-hi" cx="45%" cy="22%" r="48%">
          <stop offset="0%" stop-color="#ffd5a6" stop-opacity="0.58"/>
          <stop offset="55%" stop-color="#ff994d" stop-opacity="0.12"/>
          <stop offset="100%" stop-color="#f26422" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="po-steel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e8eff7"/>
          <stop offset="38%" stop-color="#c3cedc"/>
          <stop offset="68%" stop-color="#9aa7b8"/>
          <stop offset="100%" stop-color="#d7e1ed"/>
        </linearGradient>
        <linearGradient id="po-handle" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#4e5461"/>
          <stop offset="48%" stop-color="#292d36"/>
          <stop offset="100%" stop-color="#17191f"/>
        </linearGradient>
        <radialGradient id="po-blush" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ff3d5e" stop-opacity="0.48"/>
          <stop offset="100%" stop-color="#ff3d5e" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- Triangular Starter Pull-Cord Tail (right side, wags on hover!) -->
      <g class="po-tail">
        <path d="M196 184 C216 182, 229 169, 232 150"
              fill="none" stroke="#1c1514" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M232 149 L221 134 C220 132, 222 130, 225 130 L244 132 C247 132, 248 135, 246 137 L232 149 Z"
              fill="none" stroke="#1c1514" stroke-width="4.8" stroke-linejoin="round"/>
        <path d="M225 134 L242 135.5" fill="none" stroke="#7d8799" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/>
      </g>

      <!-- Thick Angular Matte-Black Chainsaw Rear Handlebar (iconic silhouette!) -->
      <g>
        <path d="M134 78 L194 86 C203 87, 207 95, 202 103 L178 134"
              fill="none" stroke="#1a1413" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M134 78 L194 86 C203 87, 207 95, 202 103 L178 134"
              fill="none" stroke="url(#po-handle)" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M142 76 L193 83.5" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2.2" stroke-linecap="round"/>
      </g>

      <!-- Wide Rounded-Paddle Chainsaw Blade emerging from upper-center forehead (jaunty slight tilt!) -->
      <g transform="rotate(-11 124 94)">
        <!-- Sharp saw teeth around perimeter -->
        <path d="M101 86 L92 78 L100 72 L91 63 L99 57 L91 47 L100 42 L95 31 L106 29 L105 18 L116 20 L124 11 L132 20 L143 18 L142 29 L153 31 L148 42 L157 47 L149 57 L157 63 L148 72 L156 78 L147 86 Z"
              fill="#3d434f" stroke="#1a1413" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- Dark segmented outer chain track -->
        <path d="M100 92 L100 44 C100 26, 110 18, 124 18 C138 18, 148 26, 148 44 L148 92 Z"
              fill="#4b5362" stroke="#1a1413" stroke-width="3.6" stroke-linejoin="round"/>
        <!-- Inner gleaming wide steel bar -->
        <path d="M107 92 L107 46 C107 32, 114 25, 124 25 C134 25, 141 32, 141 46 L141 92 Z"
              fill="url(#po-steel)" stroke="#1a1413" stroke-width="2.4"/>
        <!-- Diagonal metallic specular sheen on blade -->
        <path d="M112 72 L134 38 L139 45 L117 79 Z" fill="#fff" opacity="0.46"/>
        <circle cx="124" cy="36" r="2.6" fill="#5e6878"/>
      </g>

      <!-- Left & Right Rear Sitting Legs (cute kicked-out puppy haunches!) -->
      <path d="M56 172 C42 162, 36 174, 48 188 C58 200, 74 204, 84 198"
            fill="url(#po-fur)" stroke="#1c1514" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M204 172 C218 162, 224 174, 212 188 C202 200, 186 204, 176 198"
            fill="url(#po-fur)" stroke="#1c1514" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Main Smooth Plump Earless Pochita Loaf Body -->
      <path d="M56 150 C56 98, 86 76, 130 76 C174 76, 204 98, 204 150 C204 192, 176 212, 130 212 C84 212, 56 192, 56 150 Z"
            fill="url(#po-fur)" stroke="#1c1514" stroke-width="4.4" stroke-linejoin="round"/>

      <!-- Soft painterly top highlight & subtle warm belly bounce -->
      <path d="M68 130 C72 96, 96 82, 130 82 C164 82, 188 96, 192 130 C178 112, 156 105, 130 105 C104 105, 82 112, 68 130 Z"
            fill="url(#po-belly-hi)"/>
      <path d="M74 178 C86 200, 108 206, 130 206 C152 206, 174 200, 186 178"
            fill="none" stroke="rgba(255,220,180,0.34)" stroke-width="3.6" stroke-linecap="round"/>

      <!-- Cute Front Sitting Paws with tiny anime toe notches -->
      <g stroke="#1c1514" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="url(#po-fur)">
        <path d="M78 188 C75 202, 82 214, 96 214 C108 214, 113 206, 111 194"/>
        <path d="M182 188 C185 202, 178 214, 164 214 C152 214, 147 206, 149 194"/>
      </g>
      <path d="M90 213 L91 206 M100 213 L100 207 M160 213 L160 207 M170 213 L169 206"
            stroke="#1c1514" stroke-width="2.6" stroke-linecap="round"/>

      <!-- Soft rosy cheeks -->
      <ellipse cx="78" cy="146" rx="14" ry="8.5" fill="url(#po-blush)"/>
      <ellipse cx="182" cy="146" rx="14" ry="8.5" fill="url(#po-blush)"/>
    </svg>

    <!-- Iconic Large White-Ringed Pochita Eyes (crisp white sclera + mouse-tracking dark pupils!) -->
    <i class="eye po-eye" style="left:28.5%;top:43.5%;width:16.5%;aspect-ratio:1;">
      <svg class="sclera" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" fill="#ffffff" stroke="#1c1514" stroke-width="3.2"/>
      </svg>
      <svg class="pupil" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="13.8" fill="#171318"/>
        <circle cx="17.5" cy="16.5" r="4.2" fill="#fff"/>
        <circle cx="26.5" cy="26.5" r="2.0" fill="#fff" opacity="0.82"/>
      </svg>
    </i>
    <i class="eye po-eye" style="left:55%;top:43.5%;width:16.5%;aspect-ratio:1;">
      <svg class="sclera" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" fill="#ffffff" stroke="#1c1514" stroke-width="3.2"/>
      </svg>
      <svg class="pupil" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="13.8" fill="#171318"/>
        <circle cx="17.5" cy="16.5" r="4.2" fill="#fff"/>
        <circle cx="26.5" cy="26.5" r="2.0" fill="#fff" opacity="0.82"/>
      </svg>
    </i>

    <!-- Iconic Plump Rounded ':3' Muzzle Cheeks + Happy Puppy Tongue -->
    <svg class="smile" style="left:38.5%;top:55.5%;width:23%;" viewBox="0 0 64 34" aria-hidden="true">
      <path d="M10 11 C10 23, 27 23, 32 13 C37 23, 54 23, 54 11"
            fill="#f77934" stroke="#1c1514" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M26 19 C26 28, 38 28, 38 19 Z" fill="#ff5b7c" stroke="#1c1514" stroke-width="2.6" stroke-linejoin="round"/>
    </svg>

    <!-- Pain / Wince Face while tearing the foil pack (> < eyes + wavy panicked mouth!) -->
    <svg class="ouch" style="left:26%;top:45%;width:48%;" viewBox="0 0 128 60" aria-hidden="true">
      <path d="M12 10 L36 22 L12 34" fill="none" stroke="#1c1514" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M116 10 L92 22 L116 34" fill="none" stroke="#1c1514" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M40 46 Q48 36 56 46 T72 46 T88 46" fill="none" stroke="#1c1514" stroke-width="4.8" stroke-linecap="round"/>
    </svg>

    <!-- Glossy Anime Sweat Drop when hurt -->
    <svg class="drip" style="left:72%;top:34%;width:11%;" viewBox="0 0 32 42" aria-hidden="true">
      <path d="M16 3 C22 15, 28 22, 28 29 C28 36, 22.5 40, 16 40 C9.5 40, 4 36, 4 29 C4 22, 10 15, 16 3 Z"
            fill="#8de8ff" stroke="#185778" stroke-width="2.2"/>
      <ellipse cx="12" cy="27" rx="3.2" ry="5.8" transform="rotate(-14 12 27)" fill="#fff" opacity="0.88"/>
    </svg>
  `;
}
