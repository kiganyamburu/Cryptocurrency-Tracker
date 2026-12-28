// Deterministic Baroque Chiaroscuro SVG Scene Library (1280x720)
// All animated elements expose explicit IDs for GSAP timeline orchestration.
window.BAROQUE_SCENES = {
  "scene-bible": `
    <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="s1-bg" cx="48%" cy="38%" r="72%">
          <stop offset="0%" stop-color="#2a1d11"/>
          <stop offset="45%" stop-color="#130d09"/>
          <stop offset="100%" stop-color="#050406"/>
        </radialGradient>
        <linearGradient id="s1-shaft" x1="25%" y1="0%" x2="65%" y2="100%">
          <stop offset="0%" stop-color="#ffe29c" stop-opacity="0.34"/>
          <stop offset="48%" stop-color="#d89b3c" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#d89b3c" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="s1-page-l" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#8b6b42"/>
          <stop offset="55%" stop-color="#e7cfa0"/>
          <stop offset="100%" stop-color="#a8834f"/>
        </linearGradient>
        <linearGradient id="s1-page-r" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#9e7946"/>
          <stop offset="42%" stop-color="#f5dfb2"/>
          <stop offset="100%" stop-color="#7a5b35"/>
        </linearGradient>
        <linearGradient id="s1-desk" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#26170d"/>
          <stop offset="100%" stop-color="#080504"/>
        </linearGradient>
        <radialGradient id="s1-lantern-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffdd85" stop-opacity="0.72"/>
          <stop offset="40%" stop-color="#d98926" stop-opacity="0.25"/>
          <stop offset="100%" stop-color="#d98926" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#s1-bg)"/>
      <!-- Subtle carved wall paneling in deep shadow -->
      <g opacity="0.18" stroke="#8c6839" stroke-width="1.5" fill="none">
        <rect x="60" y="45" width="320" height="430"/>
        <rect x="420" y="45" width="440" height="430"/>
        <rect x="900" y="45" width="320" height="430"/>
      </g>
      <!-- Rotating Brass Astrolabe in upper right -->
      <g transform="translate(970 250)" opacity="0.58">
        <g id="s1-astrolabe-outer">
          <circle r="158" fill="none" stroke="#c89643" stroke-width="3.5"/>
          <circle r="144" fill="none" stroke="#7d5924" stroke-width="1.5" stroke-dasharray="6 8"/>
          <circle r="126" fill="none" stroke="#b98636" stroke-width="2"/>
          <line x1="-158" y1="0" x2="158" y2="0" stroke="#9e702c" stroke-width="1.5"/>
          <line x1="0" y1="-158" x2="0" y2="158" stroke="#9e702c" stroke-width="1.5"/>
          <circle cx="144" cy="0" r="5" fill="#f3cb78"/>
          <circle cx="-144" cy="0" r="5" fill="#f3cb78"/>
          <circle cx="0" cy="-144" r="5" fill="#f3cb78"/>
          <circle cx="0" cy="144" r="5" fill="#f3cb78"/>
        </g>
        <g id="s1-astrolabe-inner">
          <circle r="92" fill="none" stroke="#e4b760" stroke-width="2.5"/>
          <ellipse rx="92" ry="38" fill="none" stroke="#b98636" stroke-width="1.6"/>
          <ellipse rx="38" ry="92" fill="none" stroke="#b98636" stroke-width="1.6"/>
          <polygon points="0,-78 14,-16 78,0 14,16 0,78 -14,16 -78,0 -14,-16" fill="none" stroke="#f0c874" stroke-width="1.5"/>
          <circle r="12" fill="#d9a145"/>
        </g>
      </g>
      <!-- Carved oak desk surface -->
      <polygon points="0,475 1280,475 1280,720 0,720" fill="url(#s1-desk)"/>
      <line x1="0" y1="475" x2="1280" y2="475" stroke="#5b3e22" stroke-width="2" opacity="0.7"/>
      <!-- Warm Brass Lantern on left -->
      <g transform="translate(225 415)">
        <circle id="s1-lantern-halo" cx="0" cy="-5" r="145" fill="url(#s1-lantern-glow)"/>
        <path d="M-28,-62 Q0,-92 28,-62" fill="none" stroke="#8a622a" stroke-width="4"/>
        <polygon points="-36,-62 36,-62 24,-46 -24,-46" fill="#4f3618" stroke="#a67938" stroke-width="1.5"/>
        <rect x="-28" y="-46" width="56" height="82" rx="4" fill="#1e1309" stroke="#a67938" stroke-width="2"/>
        <rect x="-21" y="-40" width="42" height="70" fill="#ffcf75" opacity="0.16"/>
        <g id="s1-lantern-flame" transform="translate(0 8)">
          <path d="M0,-32 C12,-14 14,4 0,14 C-14,4 -12,-14 0,-32 Z" fill="#ffbe4f"/>
          <path d="M0,-22 C6,-10 7,2 0,10 C-7,2 -6,-10 0,-22 Z" fill="#fff5cc"/>
        </g>
        <line x1="-10" y1="-46" x2="-10" y2="36" stroke="#8a622a" stroke-width="2"/>
        <line x1="10" y1="-46" x2="10" y2="36" stroke="#8a622a" stroke-width="2"/>
        <polygon points="-38,36 38,36 46,56 -46,56" fill="#3b2610" stroke="#a67938" stroke-width="1.5"/>
      </g>
      <!-- Open Antique Leather Bible -->
      <g id="s1-bible" transform="translate(640 485)">
        <!-- Deep cast shadow -->
        <ellipse cx="0" cy="48" rx="345" ry="38" fill="#000" opacity="0.65"/>
        <!-- Leather cover boards -->
        <path d="M-312,26 L-12,48 L12,48 L312,26 L286,-22 L-286,-22 Z" fill="#2c170c" stroke="#6b4423" stroke-width="2.5"/>
        <!-- Page thickness stack -->
        <path d="M-292,18 Q-148,-4 -4,30 Q148,-4 292,18 L280,-8 Q145,-34 0,6 Q-145,-34 -280,-8 Z" fill="#8f6c3e"/>
        <!-- Left open page -->
        <path d="M-274,-6 C-210,-52 -88,-54 -4,6 L-4,24 C-92,-24 -206,-20 -282,12 Z" fill="url(#s1-page-l)"/>
        <!-- Right open page -->
        <path d="M274,-6 C210,-52 88,-54 4,6 L4,24 C92,-24 206,-20 282,12 Z" fill="url(#s1-page-r)"/>
        <!-- Subtle calligraphy ink lines on pages -->
        <g stroke="#5e4222" stroke-width="1.6" opacity="0.45" fill="none">
          <path d="M-228,-16 Q-128,-40 -34,-6"/>
          <path d="M-235,-5 Q-130,-28 -34,4"/>
          <path d="M-242,6 Q-132,-16 -34,14"/>
          <path d="M228,-16 Q128,-40 34,-6"/>
          <path d="M235,-5 Q130,-28 34,4"/>
          <path d="M242,6 Q132,-16 34,14"/>
        </g>
        <!-- Crimson silk bookmark ribbon -->
        <path d="M2,12 C18,45 48,68 78,96 L60,104 C36,74 10,48 -2,18 Z" fill="#6f1916" stroke="#9e2a25" stroke-width="1"/>
      </g>
      <!-- Volumetric Diagonal Sunbeams -->
      <g id="s1-rays">
        <polygon points="310,-20 560,-20 880,720 460,720" fill="url(#s1-shaft)"/>
        <polygon points="460,-20 620,-20 970,720 710,720" fill="url(#s1-shaft)" opacity="0.65"/>
      </g>
    </svg>
  `,

  "scene-eden": `
    <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="s2-sky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#07070c"/>
          <stop offset="38%" stop-color="#2b1214"/>
          <stop offset="72%" stop-color="#7c3a1f"/>
          <stop offset="100%" stop-color="#1a0f0a"/>
        </linearGradient>
        <linearGradient id="s2-beam" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#ffe7a6" stop-opacity="0.45"/>
          <stop offset="65%" stop-color="#d4983a" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#d4983a" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="s2-sprout-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffd97a" stop-opacity="0.55"/>
          <stop offset="60%" stop-color="#4e8c45" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#s2-sky)"/>
      <!-- Subtle eternity stars in upper twilight -->
      <g id="s2-stars" fill="#fae2a8">
        <circle cx="160" cy="72" r="1.5" opacity="0.65"/>
        <circle cx="290" cy="110" r="1.1" opacity="0.5"/>
        <circle cx="430" cy="54" r="1.8" opacity="0.8"/>
        <circle cx="590" cy="86" r="1.2" opacity="0.55"/>
        <circle cx="760" cy="60" r="1.6" opacity="0.7"/>
        <circle cx="910" cy="102" r="1.2" opacity="0.5"/>
        <circle cx="1070" cy="68" r="1.9" opacity="0.75"/>
        <circle cx="1180" cy="128" r="1.2" opacity="0.45"/>
      </g>
      <!-- Distant misty garden hills -->
      <path d="M0,455 Q280,380 560,440 T1280,420 L1280,720 L0,720 Z" fill="#180e0b"/>
      <path d="M0,510 Q360,455 720,505 T1280,485 L1280,720 L0,720 Z" fill="#0f0907"/>
      <!-- Gnarled Olive Trees (Left & Right Silhouettes) -->
      <g id="s2-trees-left" fill="#090606">
        <path d="M85,560 C115,430 135,340 120,255 C95,210 40,185 -10,165 L-10,200 C40,215 80,240 92,280 C70,360 40,460 10,565 Z"/>
        <path d="M120,265 C180,220 265,205 335,230 C275,185 185,180 115,235 Z"/>
        <ellipse cx="145" cy="175" rx="195" ry="95" opacity="0.95"/>
        <ellipse cx="295" cy="215" rx="135" ry="62" opacity="0.9"/>
      </g>
      <g id="s2-trees-right" fill="#090606">
        <path d="M1175,570 C1140,430 1125,335 1148,250 C1175,205 1230,175 1290,155 L1290,195 C1240,210 1195,238 1178,285 C1198,370 1230,470 1265,575 Z"/>
        <path d="M1148,260 C1080,210 995,205 925,235 C990,182 1085,180 1155,235 Z"/>
        <ellipse cx="1125" cy="170" rx="205" ry="95" opacity="0.95"/>
        <ellipse cx="965" cy="220" rx="130" ry="60" opacity="0.9"/>
      </g>
      <!-- Drifting evening mist -->
      <g id="s2-mist" opacity="0.24">
        <ellipse cx="420" cy="495" rx="460" ry="52" fill="#e5b378"/>
        <ellipse cx="920" cy="520" rx="420" ry="48" fill="#d49c64"/>
      </g>
      <!-- Golden beam of promise descending to center -->
      <g id="s2-beam-group">
        <polygon points="565,-10 715,-10 830,660 450,660" fill="url(#s2-beam)"/>
      </g>
      <!-- Foreground dark earth & tangled thorns -->
      <path d="M0,565 Q320,535 640,565 T1280,550 L1280,720 L0,720 Z" fill="#070505"/>
      <g stroke="#1b110d" stroke-width="5" fill="none" stroke-linecap="round">
        <path d="M350,645 Q470,560 590,610 Q510,590 430,655"/>
        <path d="M930,640 Q810,555 690,610 Q775,585 855,655"/>
      </g>
      <!-- Living Emerald Sprout illuminated in the center -->
      <g transform="translate(640 582)">
        <circle r="92" fill="url(#s2-sprout-glow)"/>
        <g id="s2-sprout">
          <path d="M0,12 C-2,-18 2,-44 0,-68" stroke="#6ab05a" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M0,-38 C-28,-54 -44,-40 -36,-22 C-20,-16 -6,-26 0,-38 Z" fill="#5da64f" stroke="#a6e28b" stroke-width="1"/>
          <path d="M0,-52 C28,-70 46,-54 36,-34 C20,-28 6,-38 0,-52 Z" fill="#73be61" stroke="#c3f2a8" stroke-width="1"/>
        </g>
      </g>
    </svg>
  `,

  "scene-prison": `
    <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="s3-wall" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#19130f"/>
          <stop offset="50%" stop-color="#0d0a09"/>
          <stop offset="100%" stop-color="#040304"/>
        </linearGradient>
        <linearGradient id="s3-sunbeam" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffe8a8" stop-opacity="0.52"/>
          <stop offset="45%" stop-color="#d99a3c" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#9e6722" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="s3-floor" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#16100c"/>
          <stop offset="100%" stop-color="#060404"/>
        </linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#s3-wall)"/>
      <!-- Heavy sandstone masonry blocks -->
      <g stroke="#281e16" stroke-width="2" fill="none" opacity="0.55">
        <line x1="0" y1="120" x2="1280" y2="120"/>
        <line x1="0" y1="220" x2="1280" y2="220"/>
        <line x1="0" y1="320" x2="1280" y2="320"/>
        <line x1="0" y1="420" x2="1280" y2="420"/>
        <line x1="0" y1="520" x2="1280" y2="520"/>
        <line x1="210" y1="0" x2="210" y2="120"/><line x1="560" y1="0" x2="560" y2="120"/><line x1="920" y1="0" x2="920" y2="120"/>
        <line x1="120" y1="120" x2="120" y2="220"/><line x1="480" y1="120" x2="480" y2="220"/><line x1="840" y1="120" x2="840" y2="220"/>
        <line x1="260" y1="220" x2="260" y2="320"/><line x1="650" y1="220" x2="650" y2="320"/><line x1="1020" y1="220" x2="1020" y2="320"/>
        <line x1="170" y1="320" x2="170" y2="420"/><line x1="540" y1="320" x2="540" y2="420"/><line x1="900" y1="320" x2="900" y2="420"/>
      </g>
      <!-- Stone floor -->
      <polygon points="0,535 1280,535 1280,720 0,720" fill="url(#s3-floor)"/>
      <!-- High arched prison window on upper left -->
      <g transform="translate(275 180)">
        <path d="M-85,85 L-85,-20 A85,85 0 0,1 85,-20 L85,85 Z" fill="#f7d586" opacity="0.88"/>
        <path d="M-92,92 L-92,-20 A92,92 0 0,1 92,-20 L92,92 Z" fill="none" stroke="#18120d" stroke-width="14"/>
        <!-- Heavy wrought-iron bars -->
        <rect x="-48" y="-105" width="12" height="196" fill="#0d0908"/>
        <rect x="-6" y="-110" width="12" height="202" fill="#0d0908"/>
        <rect x="36" y="-105" width="12" height="196" fill="#0d0908"/>
        <rect x="-90" y="-18" width="180" height="10" fill="#0d0908"/>
        <rect x="-90" y="34" width="180" height="10" fill="#0d0908"/>
      </g>
      <!-- Slanting Volumetric Sunbeams through the iron bars -->
      <g id="s3-beams">
        <polygon points="198,100 227,100 840,720 725,720" fill="url(#s3-sunbeam)"/>
        <polygon points="240,95 269,95 955,720 845,720" fill="url(#s3-sunbeam)"/>
        <polygon points="282,95 311,95 1070,720 960,720" fill="url(#s3-sunbeam)"/>
        <polygon points="324,100 354,100 1180,720 1075,720" fill="url(#s3-sunbeam)"/>
      </g>
      <!-- Warm sunlit grid projected onto the clay floor -->
      <g id="s3-floor-light" opacity="0.28" fill="#f3c770">
        <polygon points="620,565 715,565 775,645 668,645"/>
        <polygon points="735,565 830,565 895,645 788,645"/>
        <polygon points="850,565 945,565 1015,645 908,645"/>
      </g>
      <!-- Subtle hanging iron chain silhouette in right foreground -->
      <g id="s3-chain" transform="translate(1090 0)" stroke="#1a130e" stroke-width="6" fill="none" opacity="0.85">
        <ellipse cx="0" cy="40" rx="9" ry="18"/>
        <ellipse cx="0" cy="70" rx="9" ry="18"/>
        <ellipse cx="0" cy="100" rx="9" ry="18"/>
        <ellipse cx="0" cy="130" rx="9" ry="18"/>
        <ellipse cx="0" cy="160" rx="9" ry="18"/>
        <ellipse cx="0" cy="190" rx="9" ry="18"/>
      </g>
    </svg>
  `,

  "scene-egypt": `
    <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="s4-sky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#100b0a"/>
          <stop offset="35%" stop-color="#3c2212"/>
          <stop offset="72%" stop-color="#b5742c"/>
          <stop offset="100%" stop-color="#f2c46d"/>
        </linearGradient>
        <linearGradient id="s4-nile" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#0d0a09"/>
          <stop offset="50%" stop-color="#5e3e1b"/>
          <stop offset="100%" stop-color="#0b0807"/>
        </linearGradient>
        <linearGradient id="s4-gold-thread" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#d89b3c" stop-opacity="0"/>
          <stop offset="50%" stop-color="#ffe599" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#d89b3c" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#s4-sky)"/>
      <!-- Low golden sun glow on horizon -->
      <radialGradient id="s4-sun-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffefba" stop-opacity="0.62"/>
        <stop offset="45%" stop-color="#e8ad4a" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#e8ad4a" stop-opacity="0"/>
      </radialGradient>
      <circle cx="640" cy="400" r="240" fill="url(#s4-sun-glow)"/>
      <!-- Dramatic Baroque clouds -->
      <g id="s4-clouds" opacity="0.45" fill="#1b100b">
        <ellipse cx="260" cy="145" rx="280" ry="52"/>
        <ellipse cx="960" cy="125" rx="320" ry="60"/>
        <ellipse cx="620" cy="205" rx="260" ry="38"/>
      </g>
      <!-- Distant Egyptian Temple Colonnade & Obelisks -->
      <g fill="#160d08">
        <polygon points="0,425 1280,425 1280,470 0,470"/>
        <!-- Obelisk Left -->
        <polygon points="240,425 247,255 256,238 265,255 272,425"/>
        <!-- Grand Temple Columns -->
        <rect x="815" y="295" width="330" height="18"/>
        <rect x="830" y="313" width="22" height="112"/>
        <rect x="885" y="313" width="22" height="112"/>
        <rect x="940" y="313" width="22" height="112"/>
        <rect x="995" y="313" width="22" height="112"/>
        <rect x="1050" y="313" width="22" height="112"/>
        <rect x="1105" y="313" width="22" height="112"/>
        <!-- Distant Pyramid silhouette -->
        <polygon points="360,425 495,308 630,425" opacity="0.72"/>
      </g>
      <!-- Winding Nile River -->
      <path d="M0,455 Q340,475 640,455 T1280,475 L1280,555 Q920,535 640,555 T0,545 Z" fill="url(#s4-nile)"/>
      <g id="s4-nile-shimmer" stroke="#f5ce7a" stroke-width="2" opacity="0.4">
        <line x1="510" y1="478" x2="760" y2="478"/>
        <line x1="550" y1="496" x2="730" y2="496"/>
        <line x1="480" y1="516" x2="790" y2="516"/>
      </g>
      <!-- Foreground Dark Bank & Swaying Golden Wheat Field -->
      <path d="M0,530 Q420,510 860,535 T1280,520 L1280,720 L0,720 Z" fill="#0d0805"/>
      <g id="s4-wheat-back" stroke="#9e6d29" stroke-width="3" fill="none" opacity="0.75">
        <path d="M60,720 Q72,620 96,545"/><path d="M120,720 Q135,610 156,535"/><path d="M190,720 Q204,625 225,550"/>
        <path d="M260,720 Q278,615 302,540"/><path d="M340,720 Q355,620 380,545"/><path d="M420,720 Q438,612 462,535"/>
        <path d="M510,720 Q525,622 548,548"/><path d="M600,720 Q618,615 642,540"/><path d="M690,720 Q708,620 732,545"/>
        <path d="M780,720 Q798,610 822,535"/><path d="M870,720 Q888,620 912,545"/><path d="M960,720 Q978,612 1002,538"/>
        <path d="M1050,720 Q1068,622 1092,548"/><path d="M1140,720 Q1158,615 1182,540"/><path d="M1220,720 Q1235,620 1255,545"/>
      </g>
      <g id="s4-wheat-front" stroke="#e4b255" stroke-width="3.5" fill="none">
        <path d="M90,720 Q112,605 142,515"/><ellipse cx="144" cy="512" rx="7" ry="20" transform="rotate(18 144 512)" fill="#e4b255"/>
        <path d="M230,720 Q254,598 286,508"/><ellipse cx="288" cy="505" rx="7" ry="22" transform="rotate(20 288 505)" fill="#f0c76e"/>
        <path d="M385,720 Q406,608 438,522"/><ellipse cx="440" cy="518" rx="7" ry="20" transform="rotate(17 440 518)" fill="#e4b255"/>
        <path d="M555,720 Q578,602 612,512"/><ellipse cx="614" cy="508" rx="7" ry="22" transform="rotate(19 614 508)" fill="#f0c76e"/>
        <path d="M735,720 Q758,605 790,518"/><ellipse cx="792" cy="514" rx="7" ry="20" transform="rotate(18 792 514)" fill="#e4b255"/>
        <path d="M915,720 Q938,598 972,508"/><ellipse cx="974" cy="504" rx="7" ry="22" transform="rotate(20 974 504)" fill="#f0c76e"/>
        <path d="M1095,720 Q1118,605 1150,518"/><ellipse cx="1152" cy="514" rx="7" ry="20" transform="rotate(18 1152 514)" fill="#e4b255"/>
      </g>
      <!-- Subtle Golden Thread of Providence -->
      <path id="s4-gold-thread" d="M-40,360 C240,285 460,425 720,335 C960,255 1120,365 1320,315" fill="none" stroke="url(#s4-gold-thread)" stroke-width="2.5" opacity="0.65"/>
    </svg>
  `,

  "scene-bones": `
    <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="s5-sky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#06070a"/>
          <stop offset="50%" stop-color="#191922"/>
          <stop offset="100%" stop-color="#2e2319"/>
        </linearGradient>
        <linearGradient id="s5-wind-grad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#f2c46d" stop-opacity="0"/>
          <stop offset="50%" stop-color="#ffe49e" stop-opacity="0.58"/>
          <stop offset="100%" stop-color="#f2c46d" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="s5-horizon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#b58d5c" stop-opacity="0.28"/>
          <stop offset="60%" stop-color="#6b5035" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="s5-mist-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#cbbba0" stop-opacity="0.24"/>
          <stop offset="55%" stop-color="#9e8f77" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#s5-sky)"/>
      <!-- Pale twilight glow behind canyon rim -->
      <ellipse cx="640" cy="360" rx="520" ry="220" fill="url(#s5-horizon-glow)"/>
      <!-- Canyon Cliffs Back -->
      <polygon points="0,240 240,320 430,395 620,415 860,370 1070,285 1280,220 1280,720 0,720" fill="#121012"/>
      <!-- Canyon Cliffs Mid -->
      <polygon points="0,310 190,375 360,465 0,530" fill="#0b090b"/>
      <polygon points="1280,275 1040,365 890,460 1280,520" fill="#0b090b"/>
      <!-- Solitary Prophet Silhouette on right rocky ledge -->
      <g transform="translate(975 342)" fill="#060507">
        <circle cx="0" cy="-42" r="8"/>
        <path d="M-9,-32 L10,-32 L18,22 L-16,22 Z"/>
        <path id="s5-prophet-cloak" d="M-8,-30 C-26,-16 -38,6 -48,22 L-12,22 Z"/>
        <line x1="15" y1="-40" x2="18" y2="24" stroke="#2c2118" stroke-width="2.5"/>
      </g>
      <!-- Cracked barren valley floor -->
      <path d="M0,475 Q640,445 1280,480 L1280,720 L0,720 Z" fill="#0d0a09"/>
      <g stroke="#241c17" stroke-width="2" fill="none" opacity="0.65">
        <path d="M140,560 L235,590 L290,640"/><path d="M460,545 L535,585 L515,635"/>
        <path d="M740,550 L820,585 L890,630"/><path d="M980,565 L1065,600 L1120,655"/>
      </g>
      <!-- Weathered pale bleached bones scattered in valley shadow -->
      <g fill="#a3957f" opacity="0.52">
        <!-- Ribcage & femur silhouettes -->
        <rect x="240" y="545" width="76" height="8" rx="4" transform="rotate(-14 240 545)"/>
        <circle cx="240" cy="548" r="6"/><circle cx="314" cy="530" r="6"/>
        <rect x="445" y="575" width="92" height="9" rx="4" transform="rotate(9 445 575)"/>
        <circle cx="444" cy="579" r="7"/><circle cx="536" cy="592" r="7"/>
        <path d="M650,555 C668,538 698,538 712,556 C716,568 704,578 682,578 C660,578 646,568 650,555 Z" opacity="0.85"/>
        <rect x="780" y="570" width="84" height="8" rx="4" transform="rotate(-18 780 570)"/>
        <rect x="575" y="610" width="68" height="7" rx="3" transform="rotate(24 575 610)"/>
        <rect x="335" y="618" width="74" height="7" rx="3" transform="rotate(-7 335 618)"/>
        <rect x="910" y="585" width="82" height="8" rx="4" transform="rotate(14 910 585)"/>
      </g>
      <!-- Drifting low valley mist -->
      <g id="s5-mist-1">
        <ellipse cx="380" cy="515" rx="460" ry="72" fill="url(#s5-mist-grad)"/>
        <ellipse cx="940" cy="535" rx="500" ry="78" fill="url(#s5-mist-grad)"/>
      </g>
      <!-- Golden Spirit Wind Currents sweeping upward -->
      <g id="s5-wind" fill="none" stroke="url(#s5-wind-grad)" stroke-linecap="round">
        <path d="M120,630 C320,560 480,460 710,360 C910,270 1070,180 1240,120" stroke-width="4" opacity="0.7"/>
        <path d="M220,660 C430,580 590,485 810,385 C980,305 1120,230 1280,175" stroke-width="2.5" opacity="0.5"/>
        <path d="M40,590 C260,515 410,425 630,320 C820,230 980,155 1160,80" stroke-width="2" opacity="0.45"/>
      </g>
    </svg>
  `,

  "scene-sanctuary": `
    <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="s6-bg" cx="50%" cy="22%" r="78%">
          <stop offset="0%" stop-color="#3a2815"/>
          <stop offset="45%" stop-color="#140e0a"/>
          <stop offset="100%" stop-color="#050406"/>
        </radialGradient>
        <linearGradient id="s6-ray" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stop-color="#ffebb2" stop-opacity="0.46"/>
          <stop offset="55%" stop-color="#d89b3c" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#d89b3c" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#s6-bg)"/>
      <!-- Towering High Arched Clerestory Windows -->
      <g fill="#f7d688" opacity="0.72">
        <path d="M475,245 L475,115 Q515,58 555,115 L555,245 Z"/>
        <path d="M600,235 L600,98 Q640,38 680,98 L680,235 Z"/>
        <path d="M725,245 L725,115 Q765,58 805,115 L805,245 Z"/>
      </g>
      <!-- Monumental Gothic/Baroque Vaulted Stone Arches -->
      <g fill="#0a0808" stroke="#2c2016" stroke-width="2">
        <!-- Left & right towering columns -->
        <rect x="0" y="0" width="165" height="720"/>
        <rect x="1115" y="0" width="165" height="720"/>
        <rect x="260" y="130" width="76" height="590"/>
        <rect x="944" y="130" width="76" height="590"/>
        <!-- Overhead pointed arch frames -->
        <path d="M165,330 Q640,-120 1115,330 L1115,0 L165,0 Z"/>
        <path d="M336,340 Q640,10 944,340 L944,270 Q640,-60 336,270 Z" opacity="0.88"/>
      </g>
      <!-- Stone Sanctuary Floor -->
      <polygon points="0,575 1280,575 1280,720 0,720" fill="#090707"/>
      <ellipse cx="640" cy="618" rx="340" ry="42" fill="#e5b158" opacity="0.16"/>
      <!-- Volumetric Radiant Golden Sunbeams -->
      <g id="s6-rays">
        <polygon points="480,100 555,100 320,720 150,720" fill="url(#s6-ray)"/>
        <polygon points="602,85 678,85 785,720 495,720" fill="url(#s6-ray)"/>
        <polygon points="725,100 800,100 1120,720 940,720" fill="url(#s6-ray)"/>
      </g>
    </svg>
  `,

  "scene-cross": `
    <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="s7-sky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#060508"/>
          <stop offset="35%" stop-color="#280e11"/>
          <stop offset="68%" stop-color="#6e2418"/>
          <stop offset="88%" stop-color="#b56728"/>
          <stop offset="100%" stop-color="#190e0a"/>
        </linearGradient>
        <radialGradient id="s7-halo" cx="50%" cy="42%" r="44%">
          <stop offset="0%" stop-color="#ffcf77" stop-opacity="0.48"/>
          <stop offset="48%" stop-color="#b55220" stop-opacity="0.20"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#s7-sky)"/>
      <!-- Stormy crimson-gold cloud bank -->
      <g id="s7-clouds" fill="#12090b" opacity="0.62">
        <ellipse cx="220" cy="145" rx="340" ry="72"/>
        <ellipse cx="980" cy="125" rx="380" ry="82"/>
        <ellipse cx="640" cy="195" rx="310" ry="48" opacity="0.7"/>
      </g>
      <!-- Warm Golden Rim Halo behind the Cross -->
      <circle id="s7-cross-halo" cx="640" cy="310" r="290" fill="url(#s7-halo)"/>
      <!-- Distant Judean hills -->
      <path d="M0,515 Q260,465 560,505 T1280,485 L1280,720 L0,720 Z" fill="#140b09"/>
      <!-- Rugged Golgotha Hillside Silhouette -->
      <path d="M0,625 Q310,555 640,515 Q960,545 1280,635 L1280,720 L0,720 Z" fill="#070506"/>
      <!-- Weathered Rough-Hewn Wooden Cross with Golden Rim Highlight -->
      <g id="s7-cross" transform="translate(640 320)">
        <!-- Rim light edge -->
        <rect x="-15" y="-212" width="32" height="445" fill="#d99442" opacity="0.55"/>
        <rect x="-148" y="-108" width="298" height="30" fill="#d99442" opacity="0.55"/>
        <!-- Main dark timber -->
        <rect x="-13" y="-210" width="26" height="445" fill="#0a0707"/>
        <rect x="-146" y="-106" width="292" height="26" fill="#0a0707"/>
        <!-- Subtle wood grain bevel lines -->
        <line x1="-13" y1="-210" x2="-13" y2="230" stroke="#f0bd6b" stroke-width="1.5" opacity="0.65"/>
        <line x1="-146" y1="-106" x2="146" y2="-106" stroke="#f0bd6b" stroke-width="1.5" opacity="0.65"/>
      </g>
    </svg>
  `,

  "scene-dawn": `
    <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="s8-sky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#120e12"/>
          <stop offset="35%" stop-color="#4e2e18"/>
          <stop offset="72%" stop-color="#d4933b"/>
          <stop offset="100%" stop-color="#ffe7a3"/>
        </linearGradient>
        <radialGradient id="s8-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff9db" stop-opacity="1"/>
          <stop offset="32%" stop-color="#ffda7d" stop-opacity="0.72"/>
          <stop offset="72%" stop-color="#d68b2e" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#d68b2e" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="s8-ray" x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stop-color="#fff0bc" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#ffcf75" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#s8-sky)"/>
      <!-- Blazing Sunrise Fanning Rays -->
      <g id="s8-sun-rays" transform="translate(690 435)">
        <polygon points="0,0 -480,-480 -290,-480" fill="url(#s8-ray)"/>
        <polygon points="0,0 -170,-480 -20,-480" fill="url(#s8-ray)"/>
        <polygon points="0,0 110,-480 270,-480" fill="url(#s8-ray)"/>
        <polygon points="0,0 370,-480 560,-480" fill="url(#s8-ray)"/>
      </g>
      <!-- Rising Sun Core -->
      <circle id="s8-sun-core" cx="690" cy="435" r="240" fill="url(#s8-sun)"/>
      <!-- Parting dark storm clouds -->
      <g id="s8-clouds-l" fill="#171012" opacity="0.62">
        <ellipse cx="220" cy="145" rx="340" ry="70"/>
        <ellipse cx="140" cy="235" rx="260" ry="52"/>
      </g>
      <g id="s8-clouds-r" fill="#171012" opacity="0.58">
        <ellipse cx="1090" cy="145" rx="340" ry="70"/>
        <ellipse cx="1160" cy="230" rx="240" ry="48"/>
      </g>
      <!-- Garden hills bathed in dawn light -->
      <path d="M0,515 Q420,465 860,505 T1280,480 L1280,720 L0,720 Z" fill="#1c140d"/>
      <!-- Ancient Rock-Cut Tomb Entrance Silhouette (Left) -->
      <g fill="#090707">
        <path d="M0,235 Q195,215 350,335 Q435,410 475,540 L0,560 Z"/>
        <!-- Glowing Empty Tomb Archway -->
        <path d="M165,545 L165,388 A98,98 0 0,1 361,388 L361,545 Z" fill="#120c08"/>
        <path d="M178,545 L178,395 A85,85 0 0,1 348,395 L348,545 Z" fill="#f5ce7a" opacity="0.22"/>
      </g>
      <!-- Heavy Circular Millstone Rolled Away -->
      <g id="s8-stone" transform="translate(475 452)">
        <circle r="98" fill="#15100d" stroke="#876438" stroke-width="3"/>
        <circle r="76" fill="none" stroke="#36281c" stroke-width="2" stroke-dasharray="18 12"/>
        <circle r="18" fill="#0b0807" stroke="#5e4426" stroke-width="2"/>
      </g>
      <!-- Foreground dew-kissed dark garden ridge -->
      <path d="M0,555 Q640,515 1280,565 L1280,720 L0,720 Z" fill="#070506"/>
    </svg>
  `,
};
