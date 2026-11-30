/**
 * Upgraded High-Gloss 3D-Shaded Layered SVG Pochita Mascot (V2)
 * Richer vinyl specular lighting, sharper machined steel chainsaw teeth,
 * luminous rim-light, subtle nose highlight, livelier mouse-tracking eyes,
 * and animated pull-cord starter ring tail.
 */

export function createPochitaMarkup() {
  return `
    <!-- Soft studio contact shadow cast onto the foil pouch -->
    <svg class="pochita-shade" viewBox="0 0 240 240" aria-hidden="true">
      <ellipse cx="120" cy="154" rx="74" ry="60" fill="#000"/>
    </svg>

    <!-- Main 3D-shaded glossy vinyl Pochita body -->
    <svg class="pochita-body" viewBox="0 0 240 240" aria-hidden="true">
      <defs>
        <radialGradient id="po-body" cx="36%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffc270"/>
          <stop offset="28%" stop-color="#ff7a24"/>
          <stop offset="68%" stop-color="#e33e09"/>
          <stop offset="92%" stop-color="#a61d04"/>
          <stop offset="100%" stop-color="#7a1102"/>
        </radialGradient>
        <radialGradient id="po-spec" cx="40%" cy="20%" r="48%">
          <stop offset="0%" stop-color="#fffaf2" stop-opacity="0.82"/>
          <stop offset="38%" stop-color="#ffd9ae" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#ff7a29" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="po-rim" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#ffbe78" stop-opacity="0.15"/>
          <stop offset="50%" stop-color="#ffe5b8" stop-opacity="0.52"/>
          <stop offset="100%" stop-color="#fff4e0" stop-opacity="0.2"/>
        </linearGradient>
        <radialGradient id="po-blush" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ff2957" stop-opacity="0.62"/>
          <stop offset="65%" stop-color="#ff476c" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#ff385c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="po-blade" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#8b98aa"/>
          <stop offset="22%" stop-color="#eef5ff"/>
          <stop offset="46%" stop-color="#ffffff"/>
          <stop offset="64%" stop-color="#bcc8d9"/>
          <stop offset="86%" stop-color="#6c7a8e"/>
          <stop offset="100%" stop-color="#dce6f4"/>
        </linearGradient>
        <linearGradient id="po-blade-edge" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#e5edf7"/>
          <stop offset="50%" stop-color="#5a6575"/>
          <stop offset="100%" stop-color="#282d38"/>
        </linearGradient>
        <linearGradient id="po-handle" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#5f687a"/>
          <stop offset="45%" stop-color="#252933"/>
          <stop offset="100%" stop-color="#0f1117"/>
        </linearGradient>
        <radialGradient id="po-paw" cx="35%" cy="26%" r="72%">
          <stop offset="0%" stop-color="#ffa852"/>
          <stop offset="58%" stop-color="#df430d"/>
          <stop offset="100%" stop-color="#851703"/>
        </radialGradient>
      </defs>

      <!-- Animated Starter Pull-Cord Ring Tail -->
      <g class="po-tail">
        <path d="M178 154 C197 152, 206 138, 206 123" fill="none" stroke="#161820" stroke-width="6.8" stroke-linecap="round"/>
        <path d="M206 121 C219 115, 226 101, 219 91 C212 83, 198 89, 199 102 C200 111, 204 117, 206 121 Z"
              fill="none" stroke="#1b1e28" stroke-width="6.2" stroke-linejoin="round"/>
        <path d="M206 121 C219 115, 226 101, 219 91 C212 83, 198 89, 199 102"
              fill="none" stroke="#9aa6bd" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
      </g>

      <!-- Top Chainsaw Handlebar -->
      <path d="M82 84 C82 54, 99 45, 120 45 C141 45, 158 54, 158 84"
            fill="none" stroke="url(#po-handle)" stroke-width="12.5" stroke-linecap="round"/>
      <path d="M88 78 C89 56, 102 49, 120 49 C138 49, 151 56, 152 78"
            fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="2.2" stroke-linecap="round"/>

      <!-- Rear stubby paws -->
      <ellipse cx="74" cy="193" rx="19" ry="15" fill="url(#po-paw)"/>
      <ellipse cx="166" cy="193" rx="19" ry="15" fill="url(#po-paw)"/>

      <!-- Plump rounded Pochita torso/head -->
      <path d="M51 142 C51 92, 78 66, 120 66 C162 66, 189 92, 189 142 C189 183, 162 206, 120 206 C78 206, 51 183, 51 142 Z"
            fill="url(#po-body)"/>
      <!-- Crisp top-left vinyl dome highlight -->
      <path d="M62 124 C65 89, 87 72, 120 72 C153 72, 175 89, 178 124 C166 106, 146 99, 120 99 C94 99, 74 106, 62 124 Z"
            fill="url(#po-spec)"/>
      <!-- Studio bounce rim light -->
      <path d="M64 166 C76 195, 100 202, 120 202 C151 202, 175 185, 183 155"
            fill="none" stroke="url(#po-rim)" stroke-width="4.2" stroke-linecap="round"/>

      <!-- Cute ears -->
      <ellipse cx="73" cy="89" rx="14.5" ry="11.5" transform="rotate(-34 73 89)" fill="url(#po-paw)"/>
      <ellipse cx="167" cy="89" rx="14.5" ry="11.5" transform="rotate(34 167 89)" fill="url(#po-paw)"/>
      <ellipse cx="71" cy="85" rx="5.5" ry="3.2" transform="rotate(-34 71 85)" fill="rgba(255,245,230,0.34)"/>
      <ellipse cx="169" cy="85" rx="5.5" ry="3.2" transform="rotate(34 169 85)" fill="rgba(255,245,230,0.34)"/>

      <!-- Front stubby paws -->
      <ellipse cx="90" cy="198" rx="18.5" ry="13.5" fill="url(#po-paw)"/>
      <ellipse cx="150" cy="198" rx="18.5" ry="13.5" fill="url(#po-paw)"/>
      <ellipse cx="86" cy="193.5" rx="6.5" ry="3.4" fill="rgba(255,245,230,0.4)"/>
      <ellipse cx="146" cy="193.5" rx="6.5" ry="3.4" fill="rgba(255,245,230,0.4)"/>

      <!-- Machined Metallic Chainsaw Blade -->
      <g>
        <!-- Razor saw teeth -->
        <path d="M106 83 L99 76 L107 70 L100 63 L108 57 L101 50 L109 44 L103 37 L111 32 L109 23 L116 21 L120 12 L124 21 L131 23 L129 32 L137 37 L131 44 L139 50 L132 57 L140 63 L133 70 L141 76 L134 83 Z"
              fill="url(#po-blade-edge)" stroke="#1b1f28" stroke-width="1.2" stroke-linejoin="round"/>
        <!-- Gleaming steel guide bar -->
        <path d="M108.5 87 L108.5 34 C108.5 24, 113.5 19, 120 19 C126.5 19, 131.5 24, 131.5 34 L131.5 87 Z"
              fill="url(#po-blade)" stroke="#232833" stroke-width="2.1"/>
        <!-- Center machined groove + rivet -->
        <rect x="117.5" y="31" width="5" height="44" rx="2.5" fill="#465061" opacity="0.78"/>
        <circle cx="120" cy="28" r="2.2" fill="#fff" opacity="0.85"/>
        <!-- Specular streak along left edge of blade -->
        <path d="M112 79 L112 34 C112 28, 115 24, 118 23" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.82"/>
        <!-- Forehead mounting collar -->
        <rect x="102" y="80" width="36" height="11" rx="5.5" fill="#222631" stroke="#0d0f14" stroke-width="1.2"/>
        <rect x="106" y="82.5" width="28" height="3.2" rx="1.6" fill="rgba(255,255,255,0.38)"/>
      </g>

      <!-- Rosy vinyl cheeks -->
      <ellipse cx="76" cy="151" rx="17" ry="10.5" fill="url(#po-blush)"/>
      <ellipse cx="164" cy="151" rx="17" ry="10.5" fill="url(#po-blush)"/>
      <!-- Subtle snout bump highlight -->
      <ellipse cx="120" cy="144" rx="8" ry="4.5" fill="rgba(255,236,210,0.22)"/>
    </svg>

    <!-- Live animated Left & Right Eyes (blink + pupils follow pointer!) -->
    <i class="eye" style="left:31%;top:51%;width:13%;aspect-ratio:1;">
      <svg class="pupil" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="14.5" fill="#141118"/>
        <circle cx="18" cy="21" r="10.5" fill="#2c2233" opacity="0.45"/>
        <circle cx="12.5" cy="11.5" r="4.8" fill="#fff"/>
        <circle cx="22.8" cy="22.5" r="2.3" fill="#fff" opacity="0.88"/>
      </svg>
    </i>
    <i class="eye" style="left:56%;top:51%;width:13%;aspect-ratio:1;">
      <svg class="pupil" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="14.5" fill="#141118"/>
        <circle cx="18" cy="21" r="10.5" fill="#2c2233" opacity="0.45"/>
        <circle cx="12.5" cy="11.5" r="4.8" fill="#fff"/>
        <circle cx="22.8" cy="22.5" r="2.3" fill="#fff" opacity="0.88"/>
      </svg>
    </i>

    <!-- Adorable Pochita ':3' puppy mouth -->
    <svg class="smile" style="left:41%;top:62.5%;width:18%;" viewBox="0 0 48 28" aria-hidden="true">
      <path d="M8 10 C8 19, 20 19, 24 12 C28 19, 40 19, 40 10"
            fill="none" stroke="#181216" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M19.5 15.5 C19.5 22.5, 28.5 22.5, 28.5 15.5 Z" fill="#ff5476"/>
      <ellipse cx="23" cy="18.2" rx="2.4" ry="1.2" fill="rgba(255,220,230,0.6)"/>
    </svg>

    <!-- Pain / Wince face while tearing the foil pack (> < and panicked wavy mouth) -->
    <svg class="ouch" style="left:27%;top:50.5%;width:46%;" viewBox="0 0 120 56" aria-hidden="true">
      <path d="M12 10 L33 20 L12 30" fill="none" stroke="#181216" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M108 10 L87 20 L108 30" fill="none" stroke="#181216" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M39 42 Q46.5 33 54 42 T68 42 T81 42" fill="none" stroke="#181216" stroke-width="4.8" stroke-linecap="round"/>
    </svg>

    <!-- Glossy anime sweat drop when hurt -->
    <svg class="drip" style="left:69.5%;top:36.5%;width:11.5%;" viewBox="0 0 32 42" aria-hidden="true">
      <path d="M16 3 C22 15, 28 22, 28 29 C28 36, 22.5 40, 16 40 C9.5 40, 4 36, 4 29 C4 22, 10 15, 16 3 Z"
            fill="#8de6ff" stroke="#185778" stroke-width="2"/>
      <ellipse cx="12" cy="27" rx="3.2" ry="5.8" transform="rotate(-14 12 27)" fill="#fff" opacity="0.88"/>
    </svg>
  `;
}
