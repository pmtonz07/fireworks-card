/**
 * การตั้งค่าเชื่อมต่อ Supabase สำหรับสร้างลิงก์แชร์สั้น (รองรับรูปคู่ + ไฟล์ MP3)
 */
window.SUPABASE_CONFIG = {
  url: 'https://dlglokknyhlxllrilzci.supabase.co',
  publishableKey: 'sb_publishable_AoU5mFmR1iF6OOO1GKSUkQ_0F8jQx-q',
  bucket: 'card-media'
};

/**
 * การตั้งค่าเริ่มต้นของการ์ดอวยพร (แก้ไขค่าเริ่มต้นได้ที่นี่ หรือแก้ไขผ่านปุ่ม "แก้ไขการ์ด" บนหน้าเว็บได้เลย)
 */
window.CARD_PRESET_ARTWORKS = {
  sunset: {
    label: 'Sunset Horizon (เหมือนในคลิป)',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.15" y2="1">
      <stop offset="0%" stop-color="#f79678"/>
      <stop offset="38%" stop-color="#f5a582"/>
      <stop offset="68%" stop-color="#f6838d"/>
      <stop offset="100%" stop-color="#f27a88"/>
    </linearGradient>
    <radialGradient id="sunGlow" cx="68%" cy="22%" r="36%">
      <stop offset="0%" stop-color="#fff8d6" stop-opacity="0.95"/>
      <stop offset="35%" stop-color="#ffe09e" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#f79678" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hillBack" x1="0" y1="0" x2="1" y2="0.6">
      <stop offset="0%" stop-color="#8b4289"/>
      <stop offset="55%" stop-color="#6b3277"/>
      <stop offset="100%" stop-color="#5a2c6b"/>
    </linearGradient>
    <linearGradient id="hillFront" x1="0" y1="0" x2="1" y2="0.8">
      <stop offset="0%" stop-color="#59286e"/>
      <stop offset="60%" stop-color="#451f5e"/>
      <stop offset="100%" stop-color="#35164d"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f28189"/>
      <stop offset="55%" stop-color="#ef7480"/>
      <stop offset="100%" stop-color="#e56677"/>
    </linearGradient>
    <linearGradient id="waterReflect" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3f1c59" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="#2c1144" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="800" height="640" fill="url(#sky)"/>
  <rect width="800" height="640" fill="url(#sunGlow)"/>
  <circle cx="545" cy="142" r="56" fill="#fff7d4" opacity="0.96"/>
  <circle cx="545" cy="142" r="76" fill="#ffe6a8" opacity="0.24"/>
  <path d="M0,335 Q165,270 335,340 T675,348 Q750,342 800,320 L800,455 L0,455 Z" fill="url(#hillBack)"/>
  <path d="M0,378 Q210,330 420,405 T800,372 L800,485 L0,485 Z" fill="url(#hillFront)"/>
  <rect y="458" width="800" height="182" fill="url(#water)"/>
  <path d="M210,640 Q320,515 470,488 Q610,466 695,525 L670,640 Z" fill="url(#waterReflect)" opacity="0.72"/>
  <ellipse cx="545" cy="500" rx="85" ry="10" fill="#ffd9a8" opacity="0.28"/>
  <ellipse cx="535" cy="532" rx="52" ry="6" fill="#ffd9a8" opacity="0.22"/>
  <ellipse cx="552" cy="560" rx="30" ry="4" fill="#ffd9a8" opacity="0.18"/>
</svg>`)
  },
  lanterns: {
    label: 'Floating Lanterns (โคมลอยยามค่ำคืน)',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640">
  <defs>
    <linearGradient id="lsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b102c"/>
      <stop offset="55%" stop-color="#1d2252"/>
      <stop offset="100%" stop-color="#48295c"/>
    </linearGradient>
    <radialGradient id="lglow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff0a6" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#ff9f43" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#ff6b35" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="640" fill="url(#lsky)"/>
  <g fill="#fff8d6" opacity="0.8">
    <circle cx="95" cy="72" r="2.2"/><circle cx="210" cy="48" r="1.8"/><circle cx="340" cy="90" r="2"/>
    <circle cx="520" cy="54" r="2.5"/><circle cx="685" cy="86" r="1.8"/><circle cx="740" cy="145" r="2"/>
    <circle cx="145" cy="165" r="1.5"/><circle cx="615" cy="130" r="2"/>
  </g>
  <g>
    <circle cx="250" cy="230" r="68" fill="url(#lglow)"/>
    <rect x="228" y="200" width="44" height="58" rx="14" fill="#ffb84d"/>
    <rect x="236" y="214" width="28" height="34" rx="8" fill="#fff1a8"/>
  </g>
  <g>
    <circle cx="485" cy="175" r="82" fill="url(#lglow)"/>
    <rect x="458" y="138" width="54" height="72" rx="18" fill="#ffa73b"/>
    <rect x="468" y="156" width="34" height="42" rx="10" fill="#fff4bd"/>
  </g>
  <g>
    <circle cx="620" cy="295" r="52" fill="url(#lglow)"/>
    <rect x="604" y="272" width="32" height="44" rx="10" fill="#ffb84d"/>
    <rect x="610" y="282" width="20" height="26" rx="6" fill="#fff2b0"/>
  </g>
  <g>
    <circle cx="365" cy="340" r="44" fill="url(#lglow)"/>
    <rect x="352" y="320" width="26" height="36" rx="8" fill="#ffae42"/>
    <rect x="357" y="328" width="16" height="22" rx="5" fill="#fff3b5"/>
  </g>
  <g opacity="0.85">
    <circle cx="145" cy="325" r="32" fill="url(#lglow)"/>
    <rect x="136" y="311" width="18" height="26" rx="6" fill="#ffbd59"/>
  </g>
  <path d="M0,470 Q200,435 410,468 T800,455 L800,640 L0,640 Z" fill="#141432"/>
  <rect y="495" width="800" height="145" fill="#18173d" opacity="0.9"/>
  <ellipse cx="485" cy="545" rx="68" ry="12" fill="#ffb84d" opacity="0.22"/>
  <ellipse cx="250" cy="560" rx="48" ry="9" fill="#ffb84d" opacity="0.18"/>
  <ellipse cx="620" cy="575" rx="34" ry="7" fill="#ffb84d" opacity="0.16"/>
</svg>`)
  },
  sakura: {
    label: 'Sakura Moonlight (ซากุระใต้แสงจันทร์)',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640">
  <defs>
    <linearGradient id="ssky" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="#1b1538"/>
      <stop offset="50%" stop-color="#3a2356"/>
      <stop offset="100%" stop-color="#80436f"/>
    </linearGradient>
    <radialGradient id="smoon" cx="62%" cy="32%" r="34%">
      <stop offset="0%" stop-color="#fffaf0" stop-opacity="1"/>
      <stop offset="40%" stop-color="#ffdce8" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#80436f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="640" fill="url(#ssky)"/>
  <rect width="800" height="640" fill="url(#smoon)"/>
  <circle cx="496" cy="205" r="78" fill="#fff8ec"/>
  <path d="M0,470 Q240,415 470,468 T800,445 L800,640 L0,640 Z" fill="#2c193f"/>
  <path d="M0,535 Q280,490 560,540 T800,520 L800,640 L0,640 Z" fill="#1d0f2e"/>
  <path d="M-10,160 Q140,180 260,115 Q315,90 365,105" stroke="#24112c" stroke-width="14" fill="none" stroke-linecap="round"/>
  <path d="M120,168 Q210,205 305,212" stroke="#24112c" stroke-width="8" fill="none" stroke-linecap="round"/>
  <g fill="#ffb7d5" opacity="0.92">
    <circle cx="90" cy="140" r="24"/><circle cx="132" cy="150" r="28"/><circle cx="182" cy="128" r="22"/>
    <circle cx="242" cy="116" r="26"/><circle cx="292" cy="100" r="20"/><circle cx="345" cy="106" r="18"/>
    <circle cx="215" cy="196" r="22"/><circle cx="268" cy="212" r="24"/><circle cx="312" cy="214" r="17"/>
  </g>
  <g fill="#ffe1ef" opacity="0.9">
    <circle cx="114" cy="135" r="14"/><circle cx="165" cy="142" r="15"/><circle cx="265" cy="108" r="13"/>
    <circle cx="245" cy="202" r="12"/><ellipse cx="420" cy="290" rx="8" ry="4" transform="rotate(-24 420 290)"/>
    <ellipse cx="595" cy="340" rx="7" ry="3.5" transform="rotate(28 595 340)"/>
    <ellipse cx="340" cy="375" rx="9" ry="4" transform="rotate(-18 340 375)"/>
    <ellipse cx="670" cy="245" rx="8" ry="4" transform="rotate(15 670 245)"/>
  </g>
</svg>`)
  },
  aurora: {
    label: 'Starlight Aurora (แสงเหนือยามราตรี)',
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640">
  <defs>
    <linearGradient id="asky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#061224"/>
      <stop offset="60%" stop-color="#0c2842"/>
      <stop offset="100%" stop-color="#143a52"/>
    </linearGradient>
    <linearGradient id="aur1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4ef2c5" stop-opacity="0.72"/>
      <stop offset="50%" stop-color="#42c8f5" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#9e6bff" stop-opacity="0.1"/>
    </linearGradient>
    <linearGradient id="aur2" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7dffcf" stop-opacity="0.6"/>
      <stop offset="60%" stop-color="#5a9bff" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#c06bff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="800" height="640" fill="url(#asky)"/>
  <path d="M-40,260 Q180,80 390,190 T840,120 L840,340 Q600,250 380,320 T-40,390 Z" fill="url(#aur1)"/>
  <path d="M-20,160 Q250,240 480,115 T830,210 L830,360 Q580,310 340,235 T-20,310 Z" fill="url(#aur2)"/>
  <g fill="#ffffff" opacity="0.85">
    <circle cx="80" cy="70" r="2"/><circle cx="190" cy="52" r="1.5"/><circle cx="320" cy="84" r="2.2"/>
    <circle cx="460" cy="48" r="1.6"/><circle cx="620" cy="75" r="2"/><circle cx="720" cy="110" r="1.8"/>
    <circle cx="270" cy="135" r="1.4"/><circle cx="545" cy="128" r="1.8"/>
  </g>
  <path d="M0,475 L145,380 L285,455 L455,355 L615,445 L735,392 L800,435 L800,640 L0,640 Z" fill="#081a2d"/>
  <path d="M0,535 Q250,515 510,545 T800,525 L800,640 L0,640 Z" fill="#05101d"/>
</svg>`)
  }
};

window.CARD_OCCASION_TEMPLATES = {
  newyear: {
    label: 'ปีใหม่',
    introTitle: 'มีอะไรอยากให้ดู...',
    introSubtitle: 'ลองเปิดเสียงเบาๆ แล้วค่อยกดเริ่มนะ',
    introButtonText: 'พร้อมแล้ว เริ่มเลย ✨',
    musicPreset: 'auld',
    openingTitle: 'Happy New Year',
    openingSubtitle: '2027',
    openButtonText: 'เปิดการ์ดอวยพร',
    cardTitle: 'Happy New Year 2027!',
    message:
      'ปีนี้เหนื่อยมาเยอะเลยเนอะ ขอบคุณที่สู้มาถึงวันนี้ ขอบคุณที่เป็นความสบายใจให้กันเสมอมา ขอให้ปีหน้ามีแต่เรื่องดีๆ เข้ามาเยอะๆ\n\nปีหน้าจะทำให้ดีกว่าปีนี้อีก จะคอยอยู่ข้างๆ ไม่ไปไหนเลย สัญญา\n\nสวัสดีปีใหม่นะ รักเหมือนเดิม เพิ่มเติมคือมากกว่าเดิม 💟',
    signature: 'จาก เค้าเอง',
    theme: 'midnight-violet'
  },
  birthday: {
    label: 'วันเกิด',
    introTitle: 'มีของขวัญเล็กๆ อยากให้ดู...',
    introSubtitle: 'ลองเปิดเสียงเบาๆ แล้วกดเปิดดูนะ',
    introButtonText: 'พร้อมแล้ว ดูเลย 🎂',
    musicPreset: 'birthday',
    openingTitle: 'Happy Birthday',
    openingSubtitle: 'To You',
    openButtonText: 'เปิดของขวัญวันเกิด',
    cardTitle: 'Happy Birthday!',
    message:
      'สุขสันต์วันเกิดนะ! ขอให้ปีนี้เป็นปีที่ใจดีกับเธอมากๆ เต็มไปด้วยรอยยิ้ม เสียงหัวเราะ และความสุขในทุกๆ วัน\n\nขอให้ทุกความฝันที่ตั้งใจไว้ค่อยๆ เป็นจริง สุขภาพแข็งแรง และมีแต่คนดีๆ อยู่รอบตัวเสมอนะ\n\nขอบคุณที่เกิดมาเป็นความน่ารักของโลกใบนี้ 🎂✨',
    signature: 'จาก คนที่หวังดีเสมอ',
    theme: 'sakura-night'
  },
  anniversary: {
    label: 'วันครบรอบ',
    introTitle: 'มีเรื่องราวของเราอยากให้ดู...',
    introSubtitle: 'ลองเปิดเสียงเบาๆ แล้วค่อยกดเริ่มนะ',
    introButtonText: 'พร้อมแล้ว เริ่มเลย 💐',
    musicPreset: 'starry',
    openingTitle: 'Happy Anniversary',
    openingSubtitle: 'With Love',
    openButtonText: 'เปิดความทรงจำของเรา',
    cardTitle: 'Happy Anniversary!',
    message:
      'ขอบคุณทุกช่วงเวลาที่เราได้เดินข้างกันมา ทั้งวันที่สดใสและวันที่เหนื่อยล้า เธอคือความอบอุ่นที่ทำให้ทุกวันธรรมดากลายเป็นวันพิเศษ\n\nขอให้เราจับมือกันแบบนี้ไปอีกนานๆ สร้างความทรงจำดีๆ ด้วยกันต่อไปในทุกๆ ปีเลยนะ 💐🤍',
    signature: 'รักเสมอ',
    theme: 'golden-gala'
  },
  special: {
    label: 'ข้อความพิเศษ',
    introTitle: 'มีอะไรบางอย่างอยากให้ดู...',
    introSubtitle: 'แวะพักสักนาที แล้วกดเริ่มดูนะ',
    introButtonText: 'พร้อมแล้ว ดูเลย ✨',
    musicPreset: 'starry',
    openingTitle: 'Just For You',
    openingSubtitle: '✨',
    openButtonText: 'เปิดข้อความพิเศษ',
    cardTitle: 'ถึงคนพิเศษของฉัน',
    message:
      'ไม่ได้มีโอกาสพิเศษอะไร แค่อยากส่งการ์ดใบนี้มาบอกว่าเธอเก่งมากๆ แล้วในทุกๆ วัน\n\nถ้าวันไหนเหนื่อยก็พักบ้างนะ อย่าลืมดูแลตัวเองดีๆ และรู้ไว้เสมอว่ายังมีคนคอยเป็นกำลังใจให้อยู่ตรงนี้เสมอ ✨',
    signature: 'จาก คนที่คิดถึง',
    theme: 'aurora-teal'
  }
};

window.DEFAULT_CARD_CONFIG = {
  enableIntro: true,
  enableSparkler: true,
  introTitle: 'มีอะไรอยากให้ดู...',
  introSubtitle: 'ลากไม้ขีดไฟไปจุดปลายไฟเย็นตรงกลาง',
  introButtonText: 'หรือกดเริ่มเลย ✨',
  fireworkName: 'ถึงคนพิเศษ',
  fireworkNameStyle: 'classic',
  skyFireworkStyle: 'mix',
  openingTitle: 'Happy New Year',
  openingSubtitle: '2027',
  openButtonText: 'เปิดการ์ดอวยพร',
  puzzleTitle: 'มีรูปซ่อนอยู่ในนี้',
  puzzleHint: 'แตะชิ้นที่ 1 แล้วแตะชิ้นที่ 2 เพื่อสลับกัน',
  puzzleSelectHint: 'แตะอีกชิ้นเพื่อสลับด้วย',
  skipButtonText: 'ข้าม',
  cardTitle: 'Happy New Year 2027!',
  message:
    'ปีนี้เหนื่อยมาเยอะเลยเนอะ ขอบคุณที่สู้มาถึงวันนี้ ขอบคุณที่เป็นความสบายใจให้กันเสมอมา ขอให้ปีหน้ามีแต่เรื่องดีๆ เข้ามาเยอะๆ\n\nปีหน้าจะทำให้ดีกว่าปีนี้อีก จะคอยอยู่ข้างๆ ไม่ไปไหนเลย สัญญา\n\nสวัสดีปีใหม่นะ รักเหมือนเดิม เพิ่มเติมคือมากกว่าเดิม 💟',
  signature: 'จาก เค้าเอง',
  imagePreset: 'sunset',
  customImageDataUrl: '',
  theme: 'midnight-violet',
  gridSize: 3,
  enableCountdown: true,
  countdownLang: 'th',
  fireworkVolume: 0.65,
  musicPreset: 'auld',
  customMusicDataUrl: '',
  customMusicName: '',
  youtubeVideoId: '',
  youtubeStartSeconds: 0,
  musicStartSeconds: 0,
  musicEndSeconds: 0,
  musicVolume: 0.45,
  enablePuzzle: true,
  typewriterSpeed: 'normal'
};
