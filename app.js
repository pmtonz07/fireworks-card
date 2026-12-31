/**
 * Main Application Orchestrator:
 * - Stage Flow: Countdown (3-2-1) -> Opening -> Jigsaw Puzzle -> Polaroid Reveal -> Greeting Card
 * - Live Customization Editor + LocalStorage persistence + URL hash sharing
 * - 1-Click Standalone HTML Exporter (bundles styles, scripts, image & config into a single .html file)
 */
(function () {
  const STORAGE_KEY = 'fireworks_greeting_card_config_v1';

  // DOM References
  const stages = {
    intro: document.getElementById('stage-intro'),
    countdown: document.getElementById('stage-countdown'),
    opening: document.getElementById('stage-opening'),
    puzzle: document.getElementById('stage-puzzle'),
    polaroid: document.getElementById('stage-polaroid'),
    card: document.getElementById('stage-card')
  };

  const el = {
    fireworksCanvas: document.getElementById('fireworks-canvas'),
    introTitle: document.getElementById('intro-title'),
    introSubtitle: document.getElementById('intro-subtitle'),
    introButtonLabel: document.getElementById('intro-button-label'),
    btnBeginExperience: document.getElementById('btn-begin-experience'),
    countdownNum: document.getElementById('countdown-number'),
    countdownRing: document.getElementById('countdown-ring'),
    openingTitle: document.getElementById('opening-title'),
    openingSubtitle: document.getElementById('opening-subtitle'),
    openButtonLabel: document.getElementById('open-button-label'),
    btnStartCard: document.getElementById('btn-start-card'),
    puzzleTitle: document.getElementById('puzzle-title'),
    puzzleSubtitle: document.getElementById('puzzle-subtitle'),
    puzzleCanvas: document.getElementById('puzzle-canvas'),
    btnSkipPuzzle: document.getElementById('btn-skip-puzzle'),
    polaroidRevealImg: document.getElementById('polaroid-reveal-img'),
    cardPolaroidImg: document.getElementById('card-polaroid-img'),
    cardTitle: document.getElementById('card-title'),
    letterBody: document.getElementById('letter-body'),
    letterSignature: document.getElementById('letter-signature'),
    btnRetype: document.getElementById('btn-retype'),
    btnCardEdit: document.getElementById('btn-card-edit'),
    btnSound: document.getElementById('btn-sound'),
    soundIcon: document.getElementById('sound-icon'),
    btnReplay: document.getElementById('btn-replay'),
    btnOpenEditor: document.getElementById('btn-open-editor'),
    btnCloseEditor: document.getElementById('btn-close-editor'),
    drawerBackdrop: document.getElementById('drawer-backdrop'),
    editorDrawer: document.getElementById('editor-drawer'),
    toast: document.getElementById('toast'),

    // Editor inputs
    occasionChips: document.getElementById('occasion-chips'),
    photoDropzone: document.getElementById('photo-dropzone'),
    editorPhotoPreview: document.getElementById('editor-photo-preview'),
    inputPhotoFile: document.getElementById('input-photo-file'),
    artworkPresets: document.getElementById('artwork-presets'),
    checkboxIntro: document.getElementById('checkbox-intro'),
    inputIntroTitle: document.getElementById('input-intro-title'),
    inputIntroSubtitle: document.getElementById('input-intro-subtitle'),
    inputIntroBtn: document.getElementById('input-intro-btn'),
    inputFireworkName: document.getElementById('input-firework-name'),
    btnTestNameFirework: document.getElementById('btn-test-name-firework'),
    nameStylePicker: document.getElementById('name-style-picker'),
    skyStylePicker: document.getElementById('sky-style-picker'),
    inputOpeningTitle: document.getElementById('input-opening-title'),
    inputOpeningSubtitle: document.getElementById('input-opening-subtitle'),
    inputOpenBtn: document.getElementById('input-open-btn'),
    inputCardTitle: document.getElementById('input-card-title'),
    inputMessage: document.getElementById('input-message'),
    inputSignature: document.getElementById('input-signature'),
    themePicker: document.getElementById('theme-picker'),
    selectGridSize: document.getElementById('select-grid-size'),
    selectTypeSpeed: document.getElementById('select-type-speed'),
    checkboxCountdown: document.getElementById('checkbox-countdown'),
    selectCountdownLang: document.getElementById('select-countdown-lang'),
    btnTestCountdownVoice: document.getElementById('btn-test-countdown-voice'),
    selectMusicPreset: document.getElementById('select-music-preset'),
    btnTestMusic: document.getElementById('btn-test-music'),
    inputMusicFile: document.getElementById('input-music-file'),
    btnClearMusic: document.getElementById('btn-clear-music'),
    musicFileStatus: document.getElementById('music-file-status'),
    inputMusicUrl: document.getElementById('input-music-url'),
    musicTrimRow: document.getElementById('music-trim-row'),
    musicDurationBadge: document.getElementById('music-duration-badge'),
    musicSliderWrap: document.getElementById('music-slider-wrap'),
    rangeMusicStart: document.getElementById('range-music-start'),
    rangeMusicEnd: document.getElementById('range-music-end'),
    labelMusicStart: document.getElementById('label-music-start'),
    labelMusicEnd: document.getElementById('label-music-end'),
    inputMusicStart: document.getElementById('input-music-start'),
    inputMusicEnd: document.getElementById('input-music-end'),
    rangeFireworkVolume: document.getElementById('range-firework-volume'),
    fireworkVolumeLabel: document.getElementById('firework-volume-label'),
    btnTestFireworkSound: document.getElementById('btn-test-firework-sound'),
    rangeMusicVolume: document.getElementById('range-music-volume'),
    musicVolumeLabel: document.getElementById('music-volume-label'),
    btnExportHtml: document.getElementById('btn-export-html'),
    btnCopyLink: document.getElementById('btn-copy-link'),
    shareLinkResult: document.getElementById('share-link-result'),
    inputShareUrl: document.getElementById('input-share-url'),
    btnCopyGeneratedUrl: document.getElementById('btn-copy-generated-url'),
    btnResetDefault: document.getElementById('btn-reset-default'),
    btnPreviewCardNow: document.getElementById('btn-preview-card-now'),
    btnSaveReplay: document.getElementById('btn-save-replay')
  };

  let config = loadInitialConfig();
  let currentStage = null;
  let activeTimers = [];
  let typewriterTimer = null;
  let toastTimer = null;
  let saveDebounceTimer = null;
  let loadedImage = null;
  let loadedMusicDuration = 0;
  let userMutedSound = false;

  const sound = new window.SoundEngine();
  const fireworks = new window.FireworksEngine(el.fireworksCanvas, {
    theme: config.theme,
    skyStyle: config.skyFireworkStyle || 'mix',
    onLaunch: () => sound.playFireworkLaunch(),
    onBurst: (style) => sound.playFireworkBurst(style)
  });

  const puzzle = new window.JigsawPuzzle(el.puzzleCanvas, {
    gridSize: config.gridSize,
    onSelectChange: (slot) => {
      if (slot !== null) {
        sound.playSelect();
        el.puzzleSubtitle.textContent = config.puzzleSelectHint;
        el.puzzleSubtitle.classList.add('is-selecting');
      } else {
        el.puzzleSubtitle.textContent = config.puzzleHint;
        el.puzzleSubtitle.classList.remove('is-selecting');
      }
    },
    onSwap: () => {
      sound.playSwap();
    },
    onSolve: () => {
      sound.playSolveFanfare();
      fireworks.celebrationSalvo(5);
      showPolaroidThenCard();
    }
  });

  /* ------------------------------------------------------------------------
     Config Loading / Persistence / URL Decoding
     ------------------------------------------------------------------------ */
  function loadInitialConfig() {
    const base = Object.assign({}, window.DEFAULT_CARD_CONFIG);

    // 1. Check embedded recipient config (used by exported standalone HTML)
    if (window.__EMBEDDED_CARD_CONFIG__) {
      Object.assign(base, window.__EMBEDDED_CARD_CONFIG__);
    } else {
      // 2. Check localStorage saved edits
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          Object.assign(base, JSON.parse(raw));
        }
      } catch (_) {}
    }

    // 3. Check URL hash payload (#data=...)
    const hashData = decodeConfigFromHash();
    if (hashData) {
      Object.assign(base, hashData);
    }

    // View-only mode check (?view=1, ?c=<cardId>, or embedded recipient mode unless ?edit=1)
    const params = new URLSearchParams(window.location.search);
    const hasCloudCard = Boolean(params.get('c'));
    const isViewOnly =
      params.get('view') === '1' ||
      (hasCloudCard && params.get('edit') !== '1') ||
      (window.__RECIPIENT_VIEW_ONLY__ && params.get('edit') !== '1');
    if (isViewOnly) {
      document.body.classList.add('view-only');
    }

    return base;
  }

  /* ------------------------------------------------------------------------
     Supabase Cloud Card Save / Load (Short Links with Photo + MP3 Support!)
     ------------------------------------------------------------------------ */
  function getSupabaseConfig() {
    const cfg = window.SUPABASE_CONFIG;
    if (!cfg || !cfg.url || !cfg.publishableKey) return null;
    return cfg;
  }

  function generateCardSlug(length = 10) {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    const arr = new Uint8Array(length);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    let out = '';
    for (let i = 0; i < length; i++) out += chars[arr[i] % chars.length];
    return out;
  }

  function dataUrlToBlob(dataUrl) {
    const match = String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    const mime = match[1];
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  function mimeToExt(mime, fallback) {
    const map = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'audio/mpeg': 'mp3',
      'audio/mp3': 'mp3',
      'audio/mp4': 'm4a',
      'audio/x-m4a': 'm4a',
      'audio/wav': 'wav',
      'audio/x-wav': 'wav',
      'audio/ogg': 'ogg',
      'audio/aac': 'aac',
      'audio/webm': 'webm'
    };
    return map[(mime || '').toLowerCase()] || fallback;
  }

  async function uploadBlobToSupabase(sb, objectPath, blob) {
    const uploadUrl = `${sb.url}/storage/v1/object/${sb.bucket}/${objectPath}`;
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        apikey: sb.publishableKey,
        Authorization: `Bearer ${sb.publishableKey}`,
        'Content-Type': blob.type || 'application/octet-stream'
      },
      body: blob
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Upload failed (${res.status}): ${errText}`);
    }
    return `${sb.url}/storage/v1/object/public/${sb.bucket}/${objectPath}`;
  }

  async function loadCloudCardIfPresent() {
    const params = new URLSearchParams(window.location.search);
    const cardId = (params.get('c') || '').trim();
    if (!cardId || !/^[A-Za-z0-9_-]{6,24}$/.test(cardId)) return false;

    const sb = getSupabaseConfig();
    if (!sb) return false;

    try {
      const endpoint = `${sb.url}/rest/v1/cards?id=eq.${encodeURIComponent(cardId)}&select=config,photo_url,music_url`;
      const res = await fetch(endpoint, {
        headers: {
          apikey: sb.publishableKey,
          Authorization: `Bearer ${sb.publishableKey}`
        }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        showToast('ไม่พบการ์ดจากลิงก์นี้ แสดงการ์ดตัวอย่างแทนครับ');
        return false;
      }
      const row = rows[0];
      const merged = Object.assign({}, window.DEFAULT_CARD_CONFIG, row.config || {});
      if (row.photo_url) {
        merged.customImageDataUrl = row.photo_url;
      }
      if (row.music_url) {
        merged.customMusicDataUrl = row.music_url;
        merged.musicPreset = 'custom';
      }
      config = merged;
      return true;
    } catch (_) {
      showToast('ไม่สามารถโหลดการ์ดจากอินเทอร์เน็ตได้ ลองรีเฟรชใหม่อีกครั้งนะครับ');
      return false;
    }
  }

  function saveConfigToStorage() {
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch (err) {
      // If custom music is too large for localStorage (~5MB cap), save everything else without losing user's edits
      try {
        const light = Object.assign({}, config, { customMusicDataUrl: '' });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(light));
        showToast('ไฟล์เพลงใหญ่เกินเก็บชั่วคราว แต่ยังเปิดฟังและดาวน์โหลดลงไฟล์ .html ได้ปกติ!');
      } catch (_) {
        showToast('ไฟล์สื่อมีขนาดใหญ่เกินพื้นที่จัดเก็บชั่วคราว แต่ยังใช้งานและดาวน์โหลด .html ได้');
      }
    }
  }

  function scheduleSaveConfig() {
    if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
    saveDebounceTimer = setTimeout(() => {
      saveDebounceTimer = null;
      saveConfigToStorage();
    }, 450);
  }

  function encodeConfigToHash(cfg) {
    // Only include text/theme/preset fields in URL hash so URL stays compact
    const compact = {
      enableIntro: cfg.enableIntro,
      introTitle: cfg.introTitle,
      introSubtitle: cfg.introSubtitle,
      introButtonText: cfg.introButtonText,
      fireworkName: cfg.fireworkName,
      fireworkNameStyle: cfg.fireworkNameStyle,
      skyFireworkStyle: cfg.skyFireworkStyle,
      openingTitle: cfg.openingTitle,
      openingSubtitle: cfg.openingSubtitle,
      openButtonText: cfg.openButtonText,
      cardTitle: cfg.cardTitle,
      message: cfg.message,
      signature: cfg.signature,
      imagePreset: cfg.imagePreset,
      theme: cfg.theme,
      gridSize: cfg.gridSize,
      enableCountdown: cfg.enableCountdown,
      countdownLang: cfg.countdownLang,
      fireworkVolume: cfg.fireworkVolume !== undefined ? cfg.fireworkVolume : 0.65,
      musicPreset: cfg.musicPreset === 'custom' && !(cfg.customMusicDataUrl || '').startsWith('http') ? 'auld' : cfg.musicPreset,
      youtubeVideoId: cfg.youtubeVideoId || '',
      youtubeStartSeconds: cfg.musicStartSeconds || cfg.youtubeStartSeconds || 0,
      musicStartSeconds: cfg.musicStartSeconds || cfg.youtubeStartSeconds || 0,
      musicEndSeconds: cfg.musicEndSeconds || 0,
      musicVolume: cfg.musicVolume,
      enablePuzzle: cfg.enablePuzzle,
      typewriterSpeed: cfg.typewriterSpeed
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeConfigFromHash() {
    const hash = window.location.hash || '';
    const match = hash.match(/data=([A-Za-z0-9\-_]+)/);
    if (!match) return null;
    try {
      const b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(b64);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const json = new TextDecoder().decode(bytes);
      return JSON.parse(json);
    } catch (_) {
      return null;
    }
  }

  function getActiveImageSrc() {
    if (config.customImageDataUrl) return config.customImageDataUrl;
    const preset =
      window.CARD_PRESET_ARTWORKS[config.imagePreset] ||
      window.CARD_PRESET_ARTWORKS.sunset;
    return preset.dataUrl;
  }

  function loadActiveImage() {
    return new Promise((resolve) => {
      const src = getActiveImageSrc();
      const img = new Image();
      if (/^https?:\/\//i.test(src)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        loadedImage = img;
        // Dynamically adapt Polaroid & card frame aspect ratio to match portrait / square / landscape photos cleanly!
        const iw = img.naturalWidth || img.width || 5;
        const ih = img.naturalHeight || img.height || 4;
        const ratio = Math.max(0.5, Math.min(1.85, iw / Math.max(1, ih)));
        document.documentElement.style.setProperty('--photo-aspect', ratio.toFixed(4));
        document.body.classList.toggle('is-portrait-photo', ratio < 0.88);

        el.polaroidRevealImg.src = src;
        el.cardPolaroidImg.src = src;
        el.editorPhotoPreview.src = src;
        resolve(img);
      };
      img.onerror = () => {
        const fallback = window.CARD_PRESET_ARTWORKS.sunset.dataUrl;
        img.crossOrigin = null;
        img.src = fallback;
      };
      img.src = src;
    });
  }

  /* ------------------------------------------------------------------------
     Stage Transitions & Experience Flow
     ------------------------------------------------------------------------ */
  function clearTimers() {
    activeTimers.forEach((id) => clearTimeout(id));
    activeTimers = [];
    if (typewriterTimer) {
      clearTimeout(typewriterTimer);
      typewriterTimer = null;
    }
  }

  function schedule(fn, ms) {
    const id = setTimeout(fn, ms);
    activeTimers.push(id);
    return id;
  }

  function setStage(name) {
    currentStage = name;
    Object.keys(stages).forEach((key) => {
      stages[key].classList.toggle('is-active', key === name);
    });
    if (name !== 'polaroid') {
      stages.polaroid.classList.remove('is-flipping');
    }
  }

  function applyConfigToDOM() {
    document.body.dataset.theme = config.theme || 'midnight-violet';
    fireworks.setTheme(config.theme || 'midnight-violet');
    fireworks.setSkyStyle(config.skyFireworkStyle || 'mix');
    sound.setCountdownLang(config.countdownLang || 'th');
    sound.setFireworkVolume(config.fireworkVolume !== undefined ? config.fireworkVolume : 0.65);
    const startSec = Number(config.musicStartSeconds ?? config.youtubeStartSeconds ?? 0) || 0;
    const endSec = Number(config.musicEndSeconds || 0) || 0;
    sound.configureMusic({
      preset: config.musicPreset || 'auld',
      customSrc: config.customMusicDataUrl || '',
      youtubeVideoId: config.youtubeVideoId || '',
      startSeconds: startSec,
      endSeconds: endSec,
      volume: config.musicVolume !== undefined ? config.musicVolume : 0.45,
      onError: (code) => {
        syncMusicStatusUI();
        if (code === 101 || code === 150) {
          showToast('คลิป YouTube นี้เจ้าของปิดการฝังเสียงไว้ ลองใช้คลิปลิริกส์ (Lyrics) หรืออัปโหลด MP3 แทนนะครับ');
        } else {
          showToast('ไม่สามารถเล่นเสียงจากลิงก์ YouTube นี้ได้ ลองตรวจสอบลิงก์อีกครั้งครับ');
        }
      }
    });

    el.introTitle.textContent = config.introTitle || 'มีอะไรอยากให้ดู...';
    el.introSubtitle.textContent = config.introSubtitle || '';
    el.introSubtitle.style.display = config.introSubtitle ? '' : 'none';
    el.introButtonLabel.textContent = config.introButtonText || 'พร้อมแล้ว เริ่มเลย ✨';

    el.openingTitle.textContent = config.openingTitle;
    el.openingSubtitle.textContent = config.openingSubtitle;
    el.openingSubtitle.style.display = config.openingSubtitle ? '' : 'none';
    el.openButtonLabel.textContent = config.openButtonText;

    el.puzzleTitle.textContent = config.puzzleTitle;
    el.puzzleSubtitle.textContent = config.puzzleHint;
    el.puzzleSubtitle.classList.remove('is-selecting');
    el.btnSkipPuzzle.textContent = config.skipButtonText;

    el.cardTitle.textContent = config.cardTitle;
    el.letterSignature.textContent = config.signature;
    const cleanTabTitle =
      currentStage === 'intro' || !currentStage
        ? `${config.introTitle || 'มีอะไรอยากให้ดู...'} ✨`
        : `${config.openingTitle || 'การ์ดอวยพร'}${config.openingSubtitle ? ' ' + config.openingSubtitle : ''}`;
    document.title = cleanTabTitle.trim();
  }

  async function startExperience(skipIntro = false) {
    clearTimers();
    fireworks.clearTextFirework();
    sound.stopMusic();
    applyConfigToDOM();
    await loadActiveImage();

    if (config.enableIntro && !skipIntro) {
      showIntroStage();
      return;
    }

    beginShowSequence();
  }

  function showIntroStage() {
    clearTimers();
    setStage('intro');
    fireworks.setIntensity(0);
  }

  function beginShowSequence() {
    clearTimers();
    if (config.enableCountdown) {
      runCountdown();
    } else if ((config.fireworkName || '').trim()) {
      runNameFireworkShowcase();
    } else {
      showOpeningStage();
    }
  }

  function runNameFireworkShowcase() {
    clearTimers();
    setStage(null); // Clear stage so the sky-writing firework takes full center stage
    fireworks.setIntensity(0.25);

    const name = (config.fireworkName || '').trim();
    if (!name) {
      showOpeningStage();
      return;
    }

    fireworks.launchTextFirework(name, {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.38,
      style: config.fireworkNameStyle || 'classic'
    });

    // Swell background music in smoothly right as the name firework explodes in the sky!
    schedule(() => {
      if (sound.enabled && !sound.musicPlaying) {
        sound.startMusic();
      }
    }, 760);

    // Subtle flanking decorative bursts right after the name blooms
    schedule(() => {
      fireworks.launchRocket(window.innerWidth * 0.18, window.innerHeight * 0.24);
    }, 950);
    schedule(() => {
      fireworks.launchRocket(window.innerWidth * 0.82, window.innerHeight * 0.24);
    }, 1220);

    // Wait until the name firework finishes cascading and fading out before revealing Opening Title (zero overlap!)
    schedule(() => {
      showOpeningStage();
    }, 4250);
  }

  function runCountdown() {
    clearTimers();
    setStage('countdown');
    fireworks.setIntensity(0);
    // Keep number hidden until the exact millisecond the first spoken word starts!
    el.countdownNum.textContent = '';
    el.countdownNum.classList.remove('pop');
    el.countdownRing.classList.remove('pulse');

    const nums = [3, 2, 1];
    let stepIndex = 0;

    function nextBeat() {
      if (currentStage !== 'countdown') return;
      if (stepIndex >= nums.length) {
        const hasNameFirework = Boolean((config.fireworkName || '').trim());
        if (hasNameFirework) {
          runNameFireworkShowcase();
        } else {
          fireworks.triggerBurstAt(
            window.innerWidth * 0.5,
            window.innerHeight * 0.42,
            'willow',
            1.35
          );
          fireworks.celebrationSalvo(6);
          schedule(() => showOpeningStage(), 600);
        }
        return;
      }

      const n = nums[stepIndex];
      stepIndex++;

      // Visual number + expanding ring fire at the EXACT moment the voice begins pronouncing `n`!
      sound.playSyncedCountdown(n, () => {
        if (currentStage !== 'countdown') return;
        el.countdownNum.textContent = String(n);
        el.countdownNum.classList.remove('pop');
        el.countdownRing.classList.remove('pulse');
        void el.countdownNum.offsetWidth;
        el.countdownNum.classList.add('pop');
        el.countdownRing.classList.add('pulse');

        // Schedule next number 1000ms after THIS number synced (zero drift!)
        schedule(nextBeat, stepIndex < nums.length ? 1000 : 940);
      });
    }

    // Small 90ms breath after Start click so the stage fade-in looks smooth
    schedule(nextBeat, 90);
  }

  function showOpeningStage() {
    clearTimers();
    // Restart staggered entrance animations cleanly
    stages.opening.classList.remove('is-active');
    void stages.opening.offsetWidth;
    setStage('opening');
    document.title = `${config.openingTitle || 'การ์ดอวยพร'}${config.openingSubtitle ? ' ' + config.openingSubtitle : ''}`.trim();
    fireworks.setIntensity(1.38);
    fireworks.celebrationSalvo(6);
    if (sound.enabled && !sound.musicPlaying) {
      sound.startMusic();
    }
  }

  async function startPuzzleOrCard() {
    clearTimers();
    if (!loadedImage) await loadActiveImage();

    if (!config.enablePuzzle || Number(config.gridSize) === 0) {
      fireworks.celebrationSalvo(3);
      showPolaroidThenCard();
      return;
    }

    setStage('puzzle');
    fireworks.setIntensity(0.92);
    el.btnSkipPuzzle.classList.remove('is-visible');

    puzzle.setup(loadedImage, Number(config.gridSize) || 3);

    // Show subtle skip button after a short delay (like in the video)
    schedule(() => {
      el.btnSkipPuzzle.classList.add('is-visible');
    }, 3500);
  }

  function showPolaroidThenCard() {
    clearTimers();
    setStage('polaroid');
    fireworks.setIntensity(1.3);

    schedule(() => {
      stages.polaroid.classList.add('is-flipping');
    }, 1450);

    schedule(() => {
      showCardStage(true);
    }, 2020);
  }

  function showCardStage(animateTypewriter = true) {
    clearTimers();
    setStage('card');
    fireworks.setIntensity(0.88);
    applyConfigToDOM();

    if (animateTypewriter) {
      schedule(() => runTypewriter(), 420);
    } else {
      el.letterBody.textContent = config.message;
      el.letterBody.classList.remove('is-typing');
      el.letterSignature.classList.add('is-visible');
    }
  }

  function runTypewriter() {
    if (typewriterTimer) clearTimeout(typewriterTimer);
    const fullText = config.message || '';
    const chars = Array.from(fullText); // handles Thai combining marks & emojis cleanly
    const speedMap = { slow: 56, normal: 34, fast: 16 };
    const baseDelay = speedMap[config.typewriterSpeed] || 34;

    el.letterBody.textContent = '';
    el.letterBody.classList.add('is-typing');
    el.letterSignature.classList.remove('is-visible');

    let index = 0;

    function step() {
      if (index >= chars.length) {
        el.letterBody.classList.remove('is-typing');
        el.letterSignature.classList.add('is-visible');
        return;
      }
      const ch = chars[index];
      el.letterBody.textContent += ch;
      index++;

      let delay = baseDelay;
      if (ch === '\n') delay = baseDelay * 7;
      else if (ch === ' ' || ch === '!' || ch === '.') delay = baseDelay * 1.4;

      typewriterTimer = setTimeout(step, delay);
    }

    step();
  }

  /* ------------------------------------------------------------------------
     Live Editor Drawer Logic
     ------------------------------------------------------------------------ */
  function buildArtworkPresetsUI() {
    el.artworkPresets.innerHTML = '';
    Object.entries(window.CARD_PRESET_ARTWORKS).forEach(([key, item]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'artwork-btn';
      btn.dataset.preset = key;
      btn.title = item.label;
      btn.innerHTML = `<img src="${item.dataUrl}" alt="${item.label}" />`;
      btn.addEventListener('click', () => {
        config.customImageDataUrl = '';
        config.imagePreset = key;
        syncArtworkSelectionUI();
        loadActiveImage().then(() => {
          if (currentStage === 'puzzle' && loadedImage) {
            puzzle.setup(loadedImage, Number(config.gridSize) || 3);
          }
        });
        saveConfigToStorage();
      });
      el.artworkPresets.appendChild(btn);
    });
  }

  function syncArtworkSelectionUI() {
    el.artworkPresets.querySelectorAll('.artwork-btn').forEach((btn) => {
      const active = !config.customImageDataUrl && btn.dataset.preset === config.imagePreset;
      btn.classList.toggle('is-selected', active);
    });
  }

  function syncThemeSelectionUI() {
    el.themePicker.querySelectorAll('.theme-swatch').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.theme === config.theme);
    });
    el.nameStylePicker.querySelectorAll('.style-chip').forEach((btn) => {
      btn.classList.toggle(
        'is-selected',
        btn.dataset.nameStyle === (config.fireworkNameStyle || 'classic')
      );
    });
    el.skyStylePicker.querySelectorAll('.style-chip').forEach((btn) => {
      btn.classList.toggle(
        'is-selected',
        btn.dataset.skyStyle === (config.skyFireworkStyle || 'mix')
      );
    });
  }

  function populateEditorFields() {
    el.checkboxIntro.checked = config.enableIntro !== false;
    el.inputIntroTitle.value = config.introTitle || '';
    el.inputIntroSubtitle.value = config.introSubtitle || '';
    el.inputIntroBtn.value = config.introButtonText || '';
    el.inputFireworkName.value = config.fireworkName || '';
    el.inputOpeningTitle.value = config.openingTitle;
    el.inputOpeningSubtitle.value = config.openingSubtitle;
    el.inputOpenBtn.value = config.openButtonText;
    el.inputCardTitle.value = config.cardTitle;
    el.inputMessage.value = config.message;
    el.inputSignature.value = config.signature;
    el.selectGridSize.value = config.enablePuzzle ? String(config.gridSize) : '0';
    el.selectTypeSpeed.value = config.typewriterSpeed || 'normal';
    el.checkboxCountdown.checked = Boolean(config.enableCountdown);
    el.selectCountdownLang.value = config.countdownLang || 'th';
    el.selectMusicPreset.value = config.musicPreset || 'auld';
    const fwPct = Math.round((config.fireworkVolume !== undefined ? config.fireworkVolume : 0.65) * 100);
    el.rangeFireworkVolume.value = String(fwPct);
    el.fireworkVolumeLabel.textContent = fwPct === 0 ? 'ปิด (0%)' : `${fwPct}%`;
    const volPct = Math.round((config.musicVolume !== undefined ? config.musicVolume : 0.45) * 100);
    el.rangeMusicVolume.value = String(volPct);
    el.musicVolumeLabel.textContent = `${volPct}%`;
    const startSec = Number(config.musicStartSeconds ?? config.youtubeStartSeconds ?? 0) || 0;
    const endSec = Number(config.musicEndSeconds || 0) || 0;
    el.inputMusicStart.value = formatTimeMMSS(startSec);
    el.inputMusicEnd.value = endSec > 0 ? formatTimeMMSS(endSec) : '';
    if (config.customMusicDataUrl && !loadedMusicDuration) {
      probeAudioDuration(config.customMusicDataUrl);
    }
    syncMusicStatusUI();
    el.editorPhotoPreview.src = getActiveImageSrc();
    syncArtworkSelectionUI();
    syncThemeSelectionUI();
  }

  function readEditorIntoConfig() {
    config.enableIntro = el.checkboxIntro.checked;
    config.introTitle = el.inputIntroTitle.value.trim() || 'มีอะไรอยากให้ดู...';
    config.introSubtitle = el.inputIntroSubtitle.value.trim();
    config.introButtonText = el.inputIntroBtn.value.trim() || 'พร้อมแล้ว เริ่มเลย ✨';
    config.fireworkName = el.inputFireworkName.value.trim();
    config.openingTitle = el.inputOpeningTitle.value.trim() || 'Happy New Year';
    config.openingSubtitle = el.inputOpeningSubtitle.value.trim();
    config.openButtonText = el.inputOpenBtn.value.trim() || 'เปิดการ์ดอวยพร';
    config.cardTitle = el.inputCardTitle.value.trim() || 'Happy New Year!';
    config.message = el.inputMessage.value;
    config.signature = el.inputSignature.value.trim();
    const gridVal = Number(el.selectGridSize.value);
    config.enablePuzzle = gridVal > 0;
    config.gridSize = gridVal > 0 ? gridVal : 3;
    config.typewriterSpeed = el.selectTypeSpeed.value;
    config.enableCountdown = el.checkboxCountdown.checked;
    config.countdownLang = el.selectCountdownLang.value || 'th';
    config.musicPreset = el.selectMusicPreset.value || 'auld';
    const parsedStart = parseTimeToSeconds(el.inputMusicStart.value);
    const parsedEnd = parseTimeToSeconds(el.inputMusicEnd.value);
    config.musicStartSeconds = parsedStart;
    config.youtubeStartSeconds = parsedStart;
    config.musicEndSeconds = parsedEnd > parsedStart ? parsedEnd : 0;
    config.fireworkVolume = Number(el.rangeFireworkVolume.value) / 100;
    config.musicVolume = Number(el.rangeMusicVolume.value) / 100;
  }

  function formatTimeMMSS(totalSec) {
    const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function parseTimeToSeconds(raw) {
    const str = String(raw || '').trim();
    if (!str) return 0;
    if (str.includes(':')) {
      const parts = str.split(':').map((p) => Number(p.trim()));
      if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
      if (parts.length === 2) return Math.floor(parts[0] * 60 + parts[1]);
      if (parts.length === 3) return Math.floor(parts[0] * 3600 + parts[1] * 60 + parts[2]);
      return 0;
    }
    const num = Number(str);
    return Number.isNaN(num) || num < 0 ? 0 : Math.floor(num);
  }

  function probeAudioDuration(src) {
    if (!src) {
      loadedMusicDuration = 0;
      syncMusicStatusUI();
      return;
    }
    const tmp = new Audio();
    tmp.preload = 'metadata';
    tmp.onloadedmetadata = () => {
      if (Number.isFinite(tmp.duration) && tmp.duration > 0) {
        loadedMusicDuration = Math.floor(tmp.duration);
        syncMusicStatusUI();
      }
    };
    tmp.src = src;
  }

  function parseYouTubeUrl(raw) {
    const str = (raw || '').trim();
    if (!str) return null;
    try {
      const u = new URL(str);
      const host = u.hostname.replace(/^www\./, '').toLowerCase();
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = u.pathname.replace(/^\/+/, '').split('/')[0];
      } else if (
        host === 'youtube.com' ||
        host === 'm.youtube.com' ||
        host === 'music.youtube.com' ||
        host === 'youtube-nocookie.com'
      ) {
        if (u.pathname === '/watch') {
          videoId = u.searchParams.get('v') || '';
        } else if (/^\/(embed|shorts|live)\//.test(u.pathname)) {
          videoId = u.pathname.split('/')[2] || '';
        }
      }
      if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;

      // Optional start time (?t=45, ?t=1m30s, ?start=60)
      let startSeconds = 0;
      const tParam = u.searchParams.get('t') || u.searchParams.get('start') || '';
      if (tParam) {
        if (/^\d+$/.test(tParam)) {
          startSeconds = Number(tParam);
        } else {
          const h = tParam.match(/(\d+)h/i);
          const m = tParam.match(/(\d+)m/i);
          const s = tParam.match(/(\d+)s/i);
          startSeconds =
            (h ? Number(h[1]) * 3600 : 0) +
            (m ? Number(m[1]) * 60 : 0) +
            (s ? Number(s[1]) : 0);
        }
      }
      return { videoId, startSeconds };
    } catch (_) {
      return null;
    }
  }

  function syncMusicStatusUI() {
    const hasYouTube = Boolean(config.youtubeVideoId);
    const hasCustom = Boolean(config.customMusicDataUrl);
    el.btnClearMusic.hidden = !hasCustom && !hasYouTube;

    const showTrim =
      (config.musicPreset === 'custom' && hasCustom) ||
      (config.musicPreset === 'youtube' && hasYouTube);
    el.musicTrimRow.hidden = !showTrim;

    const startSec = Number(config.musicStartSeconds ?? config.youtubeStartSeconds ?? 0) || 0;
    const endSec = Number(config.musicEndSeconds || 0) || 0;

    // Show interactive sliders when MP3 duration is known
    const showSliders = config.musicPreset === 'custom' && hasCustom && loadedMusicDuration > 0;
    el.musicSliderWrap.hidden = !showSliders;
    if (showSliders) {
      el.musicDurationBadge.textContent = `ยาว ${formatTimeMMSS(loadedMusicDuration)}`;
      el.rangeMusicStart.max = String(Math.max(1, loadedMusicDuration - 1));
      el.rangeMusicStart.value = String(Math.min(startSec, loadedMusicDuration - 1));
      el.labelMusicStart.textContent = formatTimeMMSS(startSec);

      el.rangeMusicEnd.max = String(loadedMusicDuration);
      el.rangeMusicEnd.value = String(endSec > startSec ? Math.min(endSec, loadedMusicDuration) : loadedMusicDuration);
      el.labelMusicEnd.textContent =
        endSec > startSec && endSec < loadedMusicDuration ? formatTimeMMSS(endSec) : 'จบเพลง';
    } else {
      el.musicDurationBadge.textContent = '';
    }

    if (config.musicPreset === 'youtube' && hasYouTube) {
      el.musicFileStatus.textContent = `กำลังใช้เพลงจาก YouTube (ID: ${config.youtubeVideoId}) — ต้องเชื่อมต่ออินเทอร์เน็ตเวลาเปิดฟัง`;
      if (!el.inputMusicUrl.value.includes(config.youtubeVideoId)) {
        el.inputMusicUrl.value = `https://youtu.be/${config.youtubeVideoId}`;
      }
    } else if (hasCustom) {
      const label =
        config.customMusicName ||
        (config.customMusicDataUrl.startsWith('http') ? 'ลิงก์เพลงภายนอก' : 'ไฟล์เพลงที่อัปโหลดแล้ว');
      el.musicFileStatus.textContent = `กำลังใช้เพลง: ${label}`;
      el.inputMusicUrl.value = config.customMusicDataUrl.startsWith('http')
        ? config.customMusicDataUrl
        : '';
    } else {
      el.musicFileStatus.textContent =
        'วางลิงก์ YouTube หรืออัปโหลดไฟล์ MP3 (ไม่เกิน 5 MB สำหรับส่งออกไฟล์ .html)';
    }
    el.btnTestMusic.textContent = sound.musicPlaying ? '⏹ หยุด' : '▶ ลองฟัง';
  }

  function handleMusicUploadFile(file) {
    if (!file || (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name))) {
      showToast('กรุณาเลือกไฟล์เสียง (MP3, M4A, WAV หรือ OGG)');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      showToast('ไฟล์เพลงใหญ่เกิน 12 MB แนะนำตัดท่อนฮุกหรือใช้ไฟล์ MP3 ขนาดเล็กกว่านี้ครับ');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      config.customMusicDataUrl = reader.result;
      config.customMusicName = file.name;
      config.musicPreset = 'custom';
      config.musicStartSeconds = 0;
      config.musicEndSeconds = 0;
      loadedMusicDuration = 0;
      el.selectMusicPreset.value = 'custom';
      el.inputMusicStart.value = '0:00';
      el.inputMusicEnd.value = '';
      applyConfigToDOM();
      probeAudioDuration(config.customMusicDataUrl);
      syncMusicStatusUI();
      saveConfigToStorage();
      showToast(`ใส่เพลง “${file.name}” แล้ว! เลื่อนเลือกช่วงเพลงและกด ▶ ลองฟัง ได้เลย 🎵`);
    };
    reader.readAsDataURL(file);
  }

  function openEditor() {
    populateEditorFields();
    // Pause background ambient fireworks so scrolling/typing in editor is silky smooth 60fps
    fireworks.setPaused(true);
    el.drawerBackdrop.classList.add('is-open');
    el.editorDrawer.classList.add('is-open');
    el.editorDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeEditor() {
    if (saveDebounceTimer) saveConfigToStorage();
    el.drawerBackdrop.classList.remove('is-open');
    el.editorDrawer.classList.remove('is-open');
    el.editorDrawer.setAttribute('aria-hidden', 'true');
    fireworks.setPaused(false);
  }

  function handleImageUploadFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG หรือ WebP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Compress & resize nicely to max 960px so localStorage & HTML export stay lightweight
        const maxDim = 960;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        config.customImageDataUrl = c.toDataURL('image/jpeg', 0.86);
        saveConfigToStorage();
        syncArtworkSelectionUI();
        loadActiveImage().then(() => {
          if (currentStage === 'puzzle' && loadedImage) {
            puzzle.setup(loadedImage, Number(config.gridSize) || 3);
          }
          showToast('เปลี่ยนรูปภาพเรียบร้อยแล้ว!');
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ------------------------------------------------------------------------
     Standalone HTML Exporter (Self-contained single file for sending!)
     ------------------------------------------------------------------------ */
  async function exportStandaloneHTML() {
    readEditorIntoConfig();
    saveConfigToStorage();

    try {
      // Try fetching sibling asset files when served over HTTP; fallback to inline styles/scripts if already standalone
      const [cssText, configJs, soundJs, fireworksJs, puzzleJs, appJs] =
        await Promise.all([
          fetchTextOrInline('styles.css', 'style'),
          fetchTextOrInline('config.js'),
          fetchTextOrInline('sound.js'),
          fetchTextOrInline('fireworks.js'),
          fetchTextOrInline('puzzle.js'),
          fetchTextOrInline('app.js')
        ]);

      if (!cssText || !appJs) {
        showToast('กรุณาเปิดผ่านเว็บเซิร์ฟเวอร์ (เช่น Live Server) เพื่อสร้างไฟล์ .html รวมชุด');
        return;
      }

      const cloneDoc = document.documentElement.cloneNode(true);
      // Clean transient state classes & runtime elements from clone
      cloneDoc.querySelector('body').classList.remove('view-only');
      cloneDoc.querySelectorAll('.is-active, .is-open, .is-visible, .is-flipping').forEach((node) => {
        node.classList.remove('is-active', 'is-open', 'is-visible', 'is-flipping');
      });
      const clonedYtHost = cloneDoc.querySelector('#yt-music-host');
      if (clonedYtHost) clonedYtHost.remove();
      cloneDoc.querySelectorAll('script[data-yt-api]').forEach((s) => s.remove());
      const clonedDrawer = cloneDoc.querySelector('#editor-drawer');
      if (clonedDrawer) clonedDrawer.setAttribute('aria-hidden', 'true');
      const clonedBody = cloneDoc.querySelector('#letter-body');
      if (clonedBody) clonedBody.textContent = '';

      // Replace external stylesheet link with embedded <style>
      const cssLink = cloneDoc.querySelector('link[href="styles.css"]');
      if (cssLink) {
        const styleEl = document.createElement('style');
        styleEl.textContent = cssText;
        cssLink.replaceWith(styleEl);
      }

      // Remove external script tags and replace with embedded config + scripts
      cloneDoc.querySelectorAll('script[src]').forEach((s) => s.remove());
      cloneDoc.querySelectorAll('script[data-embedded]').forEach((s) => s.remove());

      const body = cloneDoc.querySelector('body');
      const embedScript = document.createElement('script');
      embedScript.setAttribute('data-embedded', 'true');
      const safeJson = JSON.stringify(config).replace(/<\/script>/gi, '<\\/script>');
      embedScript.textContent = [
        `window.__RECIPIENT_VIEW_ONLY__ = true;`,
        `window.__EMBEDDED_CARD_CONFIG__ = ${safeJson};`,
        configJs,
        soundJs,
        fireworksJs,
        puzzleJs,
        appJs
      ].join('\n\n');
      body.appendChild(embedScript);

      const finalHtml = '<!DOCTYPE html>\n' + cloneDoc.outerHTML;
      const blob = new Blob([finalHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeTitle = (config.openingTitle || 'greeting-card')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      a.href = url;
      a.download = `${safeTitle || 'greeting-card'}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('ดาวน์โหลดไฟล์การ์ดพร้อมส่ง (.html) เรียบร้อย!');
    } catch (err) {
      showToast('ไม่สามารถสร้างไฟล์ส่งออกในโหมดนี้ได้ ลองเปิดผ่านเซิร์ฟเวอร์ครับ');
    }
  }

  async function fetchTextOrInline(filename, kind) {
    try {
      const res = await fetch(filename);
      if (res.ok) return await res.text();
    } catch (_) {}
    if (kind === 'style') {
      const inlineStyle = document.querySelector('style');
      if (inlineStyle) return inlineStyle.textContent;
    }
    return '';
  }

  async function copyShareLink() {
    readEditorIntoConfig();
    saveConfigToStorage();

    const sb = getSupabaseConfig();
    const baseUrl = `${window.location.origin}${window.location.pathname}`;

    if (!sb) {
      const encoded = encodeConfigToHash(config);
      const shareUrl = `${baseUrl}?view=1#data=${encoded}`;
      presentShareUrl(shareUrl, 'คัดลอกลิงก์แชร์การ์ดเรียบร้อยแล้ว!');
      return;
    }

    const origLabel = el.btnCopyLink.textContent;
    el.btnCopyLink.disabled = true;
    el.btnCopyLink.textContent = '⏳ กำลังอัปโหลดรูป/เพลงและสร้างลิงก์...';

    try {
      const cardId = generateCardSlug(10);
      let photoUrl = null;
      let musicUrl = null;

      // 1. Upload custom photo if present as Data URL (or reuse existing cloud URL)
      if (config.customImageDataUrl) {
        if (config.customImageDataUrl.startsWith('data:')) {
          const photoBlob = dataUrlToBlob(config.customImageDataUrl);
          if (photoBlob) {
            const ext = mimeToExt(photoBlob.type, 'jpg');
            photoUrl = await uploadBlobToSupabase(sb, `${cardId}/photo.${ext}`, photoBlob);
          }
        } else if (/^https?:\/\//i.test(config.customImageDataUrl)) {
          photoUrl = config.customImageDataUrl;
        }
      }

      // 2. Upload custom MP3/audio if selected & present as Data URL (up to 10 MB)
      if (config.musicPreset === 'custom' && config.customMusicDataUrl) {
        if (config.customMusicDataUrl.startsWith('data:')) {
          const musicBlob = dataUrlToBlob(config.customMusicDataUrl);
          if (musicBlob) {
            if (musicBlob.size > 10 * 1024 * 1024) {
              throw new Error('MUSIC_TOO_LARGE');
            }
            const ext = mimeToExt(musicBlob.type, 'mp3');
            el.btnCopyLink.textContent = '⏳ กำลังอัปโหลดไฟล์เพลง MP3...';
            musicUrl = await uploadBlobToSupabase(sb, `${cardId}/music.${ext}`, musicBlob);
          }
        } else if (/^https?:\/\//i.test(config.customMusicDataUrl)) {
          musicUrl = config.customMusicDataUrl;
        }
      }

      // 3. Save card metadata & text config to Supabase Postgres
      el.btnCopyLink.textContent = '⏳ กำลังบันทึกการ์ดและสร้างลิงก์สั้น...';
      const cleanConfig = Object.assign({}, config);
      delete cleanConfig.customImageDataUrl;
      delete cleanConfig.customMusicDataUrl;

      const saveRes = await fetch(`${sb.url}/rest/v1/cards`, {
        method: 'POST',
        headers: {
          apikey: sb.publishableKey,
          Authorization: `Bearer ${sb.publishableKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({
          id: cardId,
          config: cleanConfig,
          photo_url: photoUrl,
          music_url: musicUrl
        })
      });

      if (!saveRes.ok) {
        const errText = await saveRes.text().catch(() => '');
        throw new Error(`Save failed (${saveRes.status}): ${errText}`);
      }

      // Always prefer the live public base URL (or current origin)
      const shortUrl = `${baseUrl}?c=${cardId}`;
      presentShareUrl(shortUrl, 'สร้างและคัดลอกลิงก์แชร์สั้นเรียบร้อย! พร้อมส่งเข้า LINE ได้เลย 💌');
    } catch (err) {
      if (err && err.message === 'MUSIC_TOO_LARGE') {
        showToast('ไฟล์เพลงมีขนาดเกิน 10 MB กรุณาลดขนาดไฟล์หรือตัดเฉพาะท่อนฮุกครับ');
      } else {
        // Fallback to URL hash if offline / network issue
        const encoded = encodeConfigToHash(config);
        const fallbackUrl = `${baseUrl}?view=1#data=${encoded}`;
        presentShareUrl(
          fallbackUrl,
          'อัปโหลดขึ้นคลาวด์ไม่สำเร็จ (อาจไม่มีเน็ต) — คัดลอกลิงก์แบบข้อความแทนให้แล้วครับ'
        );
      }
    } finally {
      el.btnCopyLink.disabled = false;
      el.btnCopyLink.textContent = origLabel;
    }
  }

  function presentShareUrl(shareUrl, successMsg) {
    el.shareLinkResult.hidden = false;
    el.inputShareUrl.value = shareUrl;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => showToast(successMsg))
        .catch(() => {
          fallbackCopy(shareUrl, successMsg);
        });
    } else {
      fallbackCopy(shareUrl, successMsg);
    }
  }

  function fallbackCopy(text, message) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(message);
    } catch (_) {
      showToast('ไม่สามารถคัดลอกอัตโนมัติได้');
    }
    ta.remove();
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('is-visible');
    }, 3400);
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  el.btnBeginExperience.addEventListener('click', () => {
    // Auto-unlock audio & wake TTS engine immediately on Start tap so countdown 3-2-1 stays 100% in sync!
    if (!userMutedSound && !sound.enabled) {
      sound.setEnabled(true);
      el.soundIcon.textContent = '🔊';
      el.btnSound.setAttribute('aria-pressed', 'true');
    }
    sound.warmupSpeech();
    if (config.musicPreset === 'youtube' && config.youtubeVideoId) {
      sound.ensureYouTubePlayer();
    }
    beginShowSequence();
  });

  el.btnStartCard.addEventListener('click', () => {
    sound.playSelect();
    startPuzzleOrCard();
  });

  el.btnSkipPuzzle.addEventListener('click', () => {
    sound.playSolveFanfare();
    fireworks.celebrationSalvo(4);
    showPolaroidThenCard();
  });

  el.btnRetype.addEventListener('click', () => {
    sound.playSelect();
    runTypewriter();
  });

  el.btnCardEdit.addEventListener('click', openEditor);
  el.btnOpenEditor.addEventListener('click', openEditor);
  el.btnCloseEditor.addEventListener('click', closeEditor);
  el.drawerBackdrop.addEventListener('click', closeEditor);

  el.btnReplay.addEventListener('click', () => {
    sound.stopSpeech();
    sound.playSelect();
    startExperience();
  });

  el.btnSound.addEventListener('click', () => {
    const on = sound.toggle();
    userMutedSound = !on;
    el.soundIcon.textContent = on ? '🔊' : '🔇';
    el.btnSound.setAttribute('aria-pressed', String(on));
    if (on && currentStage && currentStage !== 'intro' && currentStage !== 'countdown') {
      sound.startMusic();
    }
    syncMusicStatusUI();
    showToast(on ? 'เปิดเสียงเอฟเฟกต์และเพลงแล้ว' : 'ปิดเสียงทั้งหมดแล้ว');
  });

  // Live update text fields immediately on input (debounced localStorage write so typing never lags)
  [
    el.inputIntroTitle,
    el.inputIntroSubtitle,
    el.inputIntroBtn,
    el.inputFireworkName,
    el.inputOpeningTitle,
    el.inputOpeningSubtitle,
    el.inputOpenBtn,
    el.inputCardTitle,
    el.inputMessage,
    el.inputSignature
  ].forEach((input) => {
    input.addEventListener('input', () => {
      readEditorIntoConfig();
      applyConfigToDOM();
      if (currentStage === 'card') {
        el.letterBody.textContent = config.message;
        el.letterBody.classList.remove('is-typing');
        el.letterSignature.classList.add('is-visible');
      }
      scheduleSaveConfig();
    });
  });

  // Test name firework right from the editor: full-screen dead-center bright preview, then auto-reopen editor!
  el.btnTestNameFirework.addEventListener('click', () => {
    readEditorIntoConfig();
    saveConfigToStorage();
    const name = (config.fireworkName || '').trim();
    if (!name) {
      showToast('กรุณาพิมพ์ชื่อที่ต้องการให้แตกออกจากพลุก่อนครับ');
      el.inputFireworkName.focus();
      return;
    }

    const prevStage = currentStage || 'opening';
    const style = config.fireworkNameStyle || 'classic';

    clearTimers();
    fireworks.clearTextFirework();
    // Temporarily close drawer & clear stage so the firework bursts dead-center at full brightness (zero overlap!)
    el.drawerBackdrop.classList.remove('is-open');
    el.editorDrawer.classList.remove('is-open');
    el.editorDrawer.setAttribute('aria-hidden', 'true');
    setStage(null);
    fireworks.setPaused(false);
    fireworks.setIntensity(0.2);

    fireworks.launchTextFirework(name, {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.44,
      style
    });

    schedule(() => {
      setStage(prevStage);
      openEditor();
    }, 3950);
  });

  // Name firework style picker
  el.nameStylePicker.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-name-style]');
    if (!btn) return;
    config.fireworkNameStyle = btn.dataset.nameStyle;
    syncThemeSelectionUI();
    saveConfigToStorage();
  });

  // Sky firework style picker
  el.skyStylePicker.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sky-style]');
    if (!btn) return;
    config.skyFireworkStyle = btn.dataset.skyStyle;
    fireworks.setSkyStyle(config.skyFireworkStyle);
    syncThemeSelectionUI();
    saveConfigToStorage();
  });

  // Occasion templates
  el.occasionChips.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-occasion]');
    if (!btn) return;
    const tpl = window.CARD_OCCASION_TEMPLATES[btn.dataset.occasion];
    if (!tpl) return;
    Object.assign(config, {
      introTitle: tpl.introTitle,
      introSubtitle: tpl.introSubtitle,
      introButtonText: tpl.introButtonText,
      openingTitle: tpl.openingTitle,
      openingSubtitle: tpl.openingSubtitle,
      openButtonText: tpl.openButtonText,
      cardTitle: tpl.cardTitle,
      message: tpl.message,
      signature: tpl.signature,
      theme: tpl.theme,
      musicPreset:
        config.customMusicDataUrl || config.youtubeVideoId
          ? config.musicPreset
          : tpl.musicPreset || 'auld'
    });
    populateEditorFields();
    applyConfigToDOM();
    if (currentStage === 'card') {
      el.letterBody.textContent = config.message;
    }
    saveConfigToStorage();
    showToast(`เปลี่ยนเป็นเทมเพลต “${tpl.label}” แล้ว`);
  });

  // Countdown language selector & instant test voice button
  el.selectCountdownLang.addEventListener('change', () => {
    config.countdownLang = el.selectCountdownLang.value || 'th';
    sound.setCountdownLang(config.countdownLang);
    saveConfigToStorage();
  });

  el.btnTestCountdownVoice.addEventListener('click', () => {
    config.countdownLang = el.selectCountdownLang.value || 'th';
    sound.setCountdownLang(config.countdownLang);
    saveConfigToStorage();
    if (!sound.enabled) {
      sound.setEnabled(true);
      userMutedSound = false;
      el.soundIcon.textContent = '🔊';
      el.btnSound.setAttribute('aria-pressed', 'true');
    }
    sound.warmupSpeech();
    const nums = [3, 2, 1];
    let i = 0;
    const step = () => {
      if (i >= nums.length) {
        setTimeout(() => sound.playFireworkBurst('text'), 150);
        return;
      }
      const n = nums[i++];
      sound.playSyncedCountdown(n, () => {
        setTimeout(step, 920);
      });
    };
    step();
    showToast('กำลังทดสอบเสียงนับถอยหลัง 3 - 2 - 1 🔊');
  });

  // Music controls
  el.selectMusicPreset.addEventListener('change', () => {
    config.musicPreset = el.selectMusicPreset.value;
    applyConfigToDOM();
    syncMusicStatusUI();
    saveConfigToStorage();
    if (sound.musicPlaying) {
      if (config.musicPreset === 'none') {
        sound.stopMusic();
      } else {
        sound.startMusic();
      }
      syncMusicStatusUI();
    }
  });

  el.inputMusicFile.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      handleMusicUploadFile(e.target.files[0]);
      e.target.value = '';
    }
  });

  function applyMusicUrlInput() {
    const url = el.inputMusicUrl.value.trim();
    if (!url) return;

    const yt = parseYouTubeUrl(url);
    if (yt) {
      config.youtubeVideoId = yt.videoId;
      const startSec = yt.startSeconds || parseTimeToSeconds(el.inputMusicStart.value) || 0;
      config.musicStartSeconds = startSec;
      config.youtubeStartSeconds = startSec;
      config.musicPreset = 'youtube';
      el.selectMusicPreset.value = 'youtube';
      el.inputMusicStart.value = formatTimeMMSS(startSec);
      applyConfigToDOM();
      syncMusicStatusUI();
      saveConfigToStorage();
      showToast('เชื่อมต่อเพลงจาก YouTube แล้ว! เลือกช่วงเริ่ม-จบ และกด ▶ ลองฟัง ได้เลย');
      return;
    }

    if (!/^https?:\/\//i.test(url)) {
      showToast('กรุณาวางลิงก์ YouTube หรือลิงก์ไฟล์เพลงที่ขึ้นต้นด้วย https://');
      return;
    }
    config.customMusicDataUrl = url;
    config.customMusicName = 'ลิงก์เพลงภายนอก';
    config.musicPreset = 'custom';
    loadedMusicDuration = 0;
    el.selectMusicPreset.value = 'custom';
    applyConfigToDOM();
    probeAudioDuration(url);
    syncMusicStatusUI();
    saveConfigToStorage();
    showToast('ตั้งค่าลิงก์เพลงประกอบเรียบร้อยแล้ว 🎵');
  }

  el.inputMusicUrl.addEventListener('change', applyMusicUrlInput);
  el.inputMusicUrl.addEventListener('paste', () => setTimeout(applyMusicUrlInput, 30));

  // Interactive MP3 start/end sliders + mm:ss inputs
  el.rangeMusicStart.addEventListener('input', () => {
    let startSec = Number(el.rangeMusicStart.value) || 0;
    if (config.musicEndSeconds > 0 && startSec >= config.musicEndSeconds) {
      startSec = Math.max(0, config.musicEndSeconds - 1);
      el.rangeMusicStart.value = String(startSec);
    }
    config.musicStartSeconds = startSec;
    config.youtubeStartSeconds = startSec;
    el.inputMusicStart.value = formatTimeMMSS(startSec);
    el.labelMusicStart.textContent = formatTimeMMSS(startSec);
    sound.seekCustomMusic(startSec);
    scheduleSaveConfig();
  });

  el.rangeMusicEnd.addEventListener('input', () => {
    const rawEnd = Number(el.rangeMusicEnd.value) || 0;
    if (loadedMusicDuration > 0 && rawEnd >= loadedMusicDuration) {
      config.musicEndSeconds = 0;
      el.inputMusicEnd.value = '';
      el.labelMusicEnd.textContent = 'จบเพลง';
    } else {
      const clamped = Math.max((config.musicStartSeconds || 0) + 1, rawEnd);
      config.musicEndSeconds = clamped;
      el.rangeMusicEnd.value = String(clamped);
      el.inputMusicEnd.value = formatTimeMMSS(clamped);
      el.labelMusicEnd.textContent = formatTimeMMSS(clamped);
    }
    sound.configureMusic({ endSeconds: config.musicEndSeconds });
    scheduleSaveConfig();
  });

  function applyTrimTextInputs() {
    let startSec = parseTimeToSeconds(el.inputMusicStart.value);
    let endSec = parseTimeToSeconds(el.inputMusicEnd.value);
    if (loadedMusicDuration > 0) {
      startSec = Math.min(startSec, Math.max(0, loadedMusicDuration - 1));
      if (endSec > loadedMusicDuration) endSec = 0;
    }
    if (endSec > 0 && endSec <= startSec) {
      endSec = 0;
    }
    config.musicStartSeconds = startSec;
    config.youtubeStartSeconds = startSec;
    config.musicEndSeconds = endSec;
    el.inputMusicStart.value = formatTimeMMSS(startSec);
    el.inputMusicEnd.value = endSec > 0 ? formatTimeMMSS(endSec) : '';
    sound.configureMusic({ startSeconds: startSec, endSeconds: endSec });
    sound.seekCustomMusic(startSec);
    syncMusicStatusUI();
    saveConfigToStorage();
  }

  el.inputMusicStart.addEventListener('change', applyTrimTextInputs);
  el.inputMusicEnd.addEventListener('change', applyTrimTextInputs);

  el.btnClearMusic.addEventListener('click', () => {
    config.customMusicDataUrl = '';
    config.customMusicName = '';
    config.youtubeVideoId = '';
    config.youtubeStartSeconds = 0;
    config.musicStartSeconds = 0;
    config.musicEndSeconds = 0;
    loadedMusicDuration = 0;
    el.inputMusicUrl.value = '';
    el.inputMusicStart.value = '0:00';
    el.inputMusicEnd.value = '';
    if (config.musicPreset === 'custom' || config.musicPreset === 'youtube') {
      config.musicPreset = 'auld';
      el.selectMusicPreset.value = 'auld';
    }
    sound.stopMusic();
    applyConfigToDOM();
    syncMusicStatusUI();
    saveConfigToStorage();
    showToast('ลบเพลงที่ตั้งไว้แล้ว');
  });

  el.rangeFireworkVolume.addEventListener('input', () => {
    const pct = Number(el.rangeFireworkVolume.value);
    el.fireworkVolumeLabel.textContent = pct === 0 ? 'ปิด (0%)' : `${pct}%`;
    config.fireworkVolume = pct / 100;
    sound.setFireworkVolume(config.fireworkVolume);
    scheduleSaveConfig();
  });

  el.btnTestFireworkSound.addEventListener('click', () => {
    const pct = Number(el.rangeFireworkVolume.value);
    config.fireworkVolume = pct / 100;
    sound.setFireworkVolume(config.fireworkVolume);
    if (pct === 0) {
      showToast('เสียงพลุถูกตั้งเป็น 0% (ปิดอยู่) ลองเลื่อนแถบขึ้นเพื่อฟังครับ');
      return;
    }
    if (!sound.enabled) {
      sound.setEnabled(true);
      userMutedSound = false;
      el.soundIcon.textContent = '🔊';
      el.btnSound.setAttribute('aria-pressed', 'true');
    }
    sound.playFireworkLaunch();
    setTimeout(() => sound.playFireworkBurst('text'), 360);
  });

  el.rangeMusicVolume.addEventListener('input', () => {
    const pct = Number(el.rangeMusicVolume.value);
    el.musicVolumeLabel.textContent = `${pct}%`;
    config.musicVolume = pct / 100;
    sound.configureMusic({ volume: config.musicVolume });
    scheduleSaveConfig();
  });

  el.btnTestMusic.addEventListener('click', () => {
    if (el.inputMusicUrl.value.trim() && !config.youtubeVideoId && !config.customMusicDataUrl) {
      applyMusicUrlInput();
    }
    readEditorIntoConfig();
    applyConfigToDOM();
    if (config.musicPreset === 'none') {
      showToast('กรุณาเลือกเพลง วางลิงก์ YouTube หรืออัปโหลดไฟล์เพลงก่อนครับ');
      return;
    }
    if (config.musicPreset === 'youtube' && !config.youtubeVideoId) {
      showToast('กรุณาวางลิงก์ YouTube ในช่องด้านล่างก่อนครับ');
      el.inputMusicUrl.focus();
      return;
    }
    if (config.musicPreset === 'custom' && !config.customMusicDataUrl) {
      showToast('กรุณาอัปโหลดไฟล์เพลงหรือวางลิงก์เพลงก่อนครับ');
      return;
    }
    if (sound.musicPlaying) {
      sound.stopMusic();
      syncMusicStatusUI();
      return;
    }
    if (!sound.enabled) {
      sound.setEnabled(true);
      userMutedSound = false;
      el.soundIcon.textContent = '🔊';
      el.btnSound.setAttribute('aria-pressed', 'true');
    }
    sound.startMusic();
    syncMusicStatusUI();
  });

  // Theme swatches
  el.themePicker.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme]');
    if (!btn) return;
    config.theme = btn.dataset.theme;
    syncThemeSelectionUI();
    applyConfigToDOM();
    saveConfigToStorage();
  });

  // File input & Drag-and-drop photo
  el.inputPhotoFile.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      handleImageUploadFile(e.target.files[0]);
      e.target.value = '';
    }
  });

  ['dragenter', 'dragover'].forEach((ev) => {
    el.photoDropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      el.photoDropzone.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    el.photoDropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      el.photoDropzone.classList.remove('is-dragover');
    });
  });
  el.photoDropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleImageUploadFile(file);
  });

  // Drawer footer buttons
  el.btnSaveReplay.addEventListener('click', () => {
    readEditorIntoConfig();
    saveConfigToStorage();
    closeEditor();
    startExperience();
    showToast('บันทึกการ์ดเรียบร้อยแล้ว!');
  });

  el.btnPreviewCardNow.addEventListener('click', async () => {
    readEditorIntoConfig();
    saveConfigToStorage();
    await loadActiveImage();
    closeEditor();
    showCardStage(true);
  });

  el.btnExportHtml.addEventListener('click', exportStandaloneHTML);
  el.btnCopyLink.addEventListener('click', copyShareLink);
  el.btnCopyGeneratedUrl.addEventListener('click', () => {
    const val = el.inputShareUrl.value.trim();
    if (!val) return;
    presentShareUrl(val, 'คัดลอกลิงก์แชร์เรียบร้อยแล้ว! 💌');
  });

  el.btnResetDefault.addEventListener('click', () => {
    sound.stopMusic();
    loadedMusicDuration = 0;
    config = Object.assign({}, window.DEFAULT_CARD_CONFIG);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
    populateEditorFields();
    applyConfigToDOM();
    if (currentStage === 'card') {
      if (typewriterTimer) clearTimeout(typewriterTimer);
      el.letterBody.textContent = config.message;
      el.letterBody.classList.remove('is-typing');
      el.letterSignature.classList.add('is-visible');
    }
    loadActiveImage().then(() => {
      if (currentStage === 'puzzle' && loadedImage) {
        puzzle.setup(loadedImage, Number(config.gridSize) || 3);
      }
      showToast('คืนค่าเริ่มต้นทั้งหมดเรียบร้อย');
    });
  });

  // Close drawer on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && el.editorDrawer.classList.contains('is-open')) {
      closeEditor();
    }
  });

  // Re-layout puzzle smoothly on window resize if currently in puzzle stage
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (currentStage !== 'puzzle' || !loadedImage) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      puzzle.computeDimensions();
      puzzle.preparePaddedSource();
      puzzle.render();
    }, 150);
  });

  // Tap sky to launch extra celebratory firework!
  document.addEventListener('pointerdown', (e) => {
    if (
      e.target.closest('button, input, textarea, select, label, .editor-drawer, .letter-card, #puzzle-canvas')
    ) {
      return;
    }
    if (currentStage !== 'countdown' && currentStage !== 'intro') {
      fireworks.launchRocket(e.clientX, Math.min(e.clientY, window.innerHeight * 0.65));
    }
  });

  // Boot! (Load cloud card first if ?c=<id> is in URL)
  buildArtworkPresetsUI();
  fireworks.start();
  (async () => {
    await loadCloudCardIfPresent();
    startExperience();
  })();
})();
