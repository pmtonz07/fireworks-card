/**
 * Realistic Outdoor Fireworks & Multi-Language Countdown Audio Engine
 * (Web Audio API with Convolver Night-Sky Echo + Web Speech API Multi-Language)
 */
(function (global) {
  const COUNTDOWN_SCRIPTS = {
    th: { lang: 'th-TH', match: /^th/i, words: { 3: 'สาม', 2: 'สอง', 1: 'หนึ่ง' }, rate: 1.06 },
    en: { lang: 'en-US', match: /^en/i, words: { 3: 'Three', 2: 'Two', 1: 'One' }, rate: 1.04 },
    ja: { lang: 'ja-JP', match: /^ja/i, words: { 3: 'さん', 2: 'に', 1: 'いち' }, rate: 1.05 },
    ko: { lang: 'ko-KR', match: /^ko/i, words: { 3: '삼', 2: '이', 1: '일' }, rate: 1.05 },
    zh: { lang: 'zh-CN', match: /^zh/i, words: { 3: '三', 2: '二', 1: '一' }, rate: 1.04 }
  };

  // Built-in gentle music-box / piano note sequences: [midiNote, beats]
  // midiNote = 0 means rest. Warm, nostalgic, zero external dependencies!
  const BUILTIN_MELODIES = {
    auld: {
      bpm: 88,
      notes: [
        [60, 1], [65, 1.5], [64, 0.5], [65, 1], [69, 1],
        [67, 1.5], [65, 0.5], [67, 1], [69, 0.5], [67, 0.5],
        [65, 1.5], [65, 0.5], [69, 1], [72, 1], [74, 3], [0, 1],
        [74, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1],
        [67, 1.5], [65, 0.5], [67, 1], [69, 0.5], [67, 0.5],
        [65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 3], [0, 1]
      ]
    },
    birthday: {
      bpm: 102,
      notes: [
        [60, 0.75], [60, 0.25], [62, 1], [60, 1], [65, 1], [64, 2],
        [60, 0.75], [60, 0.25], [62, 1], [60, 1], [67, 1], [65, 2],
        [60, 0.75], [60, 0.25], [72, 1], [69, 1], [65, 1], [64, 1], [62, 1.5], [0, 0.5],
        [70, 0.75], [70, 0.25], [69, 1], [65, 1], [67, 1], [65, 2.5], [0, 0.5]
      ]
    },
    starry: {
      bpm: 78,
      notes: [
        [64, 1], [67, 1], [71, 1], [76, 1.5], [74, 0.5], [71, 2],
        [60, 1], [64, 1], [67, 1], [72, 1.5], [71, 0.5], [67, 2],
        [62, 1], [66, 1], [69, 1], [74, 1.5], [72, 0.5], [71, 1], [69, 1],
        [67, 1], [71, 1], [74, 2], [71, 2], [0, 1]
      ]
    }
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.countdownLang = 'th';
      this.whiteNoiseBuffer = null;
      this.brownNoiseBuffer = null;
      this.reverbNode = null;
      this.masterCompressor = null;
      this.lastBurstTs = 0;
      this.lastLaunchTs = 0;
      this.voices = [];

      // Background Music state (built-in music-box melodies + custom MP3/M4A/WAV + YouTube)
      this.musicPreset = 'auld';
      this.customMusicSrc = '';
      this.youtubeVideoId = '';
      this.youtubeStartSeconds = 0;
      this.musicStartSeconds = 0;
      this.musicEndSeconds = 0;
      this.fireworkVolume = 0.65;
      this.musicVolume = 0.45;
      this.musicPlaying = false;
      this.melodyTimer = null;
      this.melodyStep = 0;
      this.audioEl = null;
      this.fadeInterval = null;
      this.ytPlayer = null;
      this.ytReady = false;
      this.ytPendingPlay = false;
      this.onMusicError = null;
      this.speechWarmedUp = false;

      this.prepareSpeech();
    }

    warmupSpeech() {
      if (this.speechWarmedUp) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        this.speechWarmedUp = true;
        this.voices = window.speechSynthesis.getVoices() || [];
        // Speak a tiny silent utterance during the user's Start click so TTS engine is awake
        const silent = new SpeechSynthesisUtterance(' ');
        silent.volume = 0;
        silent.rate = 10;
        window.speechSynthesis.speak(silent);
      } catch (_) {}
    }

    configureMusic({
      preset,
      customSrc,
      youtubeVideoId,
      youtubeStartSeconds,
      startSeconds,
      endSeconds,
      volume,
      onError
    }) {
      if (preset !== undefined) this.musicPreset = preset || 'none';
      if (onError !== undefined) this.onMusicError = onError;
      if (customSrc !== undefined) {
        const changed = customSrc !== this.customMusicSrc;
        this.customMusicSrc = customSrc || '';
        if (changed && this.audioEl) {
          this.audioEl.pause();
          this.audioEl.src = '';
        }
      }
      if (startSeconds !== undefined) {
        this.musicStartSeconds = Math.max(0, Number(startSeconds) || 0);
        this.youtubeStartSeconds = this.musicStartSeconds;
      } else if (youtubeStartSeconds !== undefined) {
        this.youtubeStartSeconds = Math.max(0, Number(youtubeStartSeconds) || 0);
        this.musicStartSeconds = this.youtubeStartSeconds;
      }
      if (endSeconds !== undefined) {
        this.musicEndSeconds = Math.max(0, Number(endSeconds) || 0);
      }
      if (youtubeVideoId !== undefined) {
        const changed = youtubeVideoId !== this.youtubeVideoId;
        this.youtubeVideoId = youtubeVideoId || '';
        if (changed && this.ytPlayer && this.ytReady && this.youtubeVideoId) {
          try {
            const cueOpts = {
              videoId: this.youtubeVideoId,
              startSeconds: this.musicStartSeconds || 0
            };
            if (this.musicEndSeconds > this.musicStartSeconds) {
              cueOpts.endSeconds = this.musicEndSeconds;
            }
            this.ytPlayer.cueVideoById(cueOpts);
          } catch (_) {}
        }
      }
      if (volume !== undefined) {
        const v = Math.max(0, Math.min(1, Number(volume)));
        if (!Number.isNaN(v)) this.musicVolume = v;
        if (this.audioEl && !this.audioEl.paused) {
          this.audioEl.volume = this.musicVolume;
        }
        if (this.ytPlayer && this.ytReady) {
          try {
            this.ytPlayer.setVolume(Math.round(this.musicVolume * 100));
          } catch (_) {}
        }
      }
      // Pre-initialize YouTube IFrame API early if a YouTube track is configured
      if (this.musicPreset === 'youtube' && this.youtubeVideoId) {
        this.ensureYouTubePlayer();
      }
    }

    seekCustomMusic(seconds) {
      const target = Math.max(0, Number(seconds) || 0);
      this.musicStartSeconds = target;
      this.youtubeStartSeconds = target;
      if (this.musicPreset === 'custom' && this.audioEl && this.musicPlaying) {
        try {
          if (this.audioEl.readyState >= 1) {
            this.audioEl.currentTime = target;
          }
        } catch (_) {}
      } else if (this.musicPreset === 'youtube' && this.ytPlayer && this.ytReady && this.musicPlaying) {
        try {
          this.ytPlayer.seekTo(target, true);
        } catch (_) {}
      }
    }

    ensureYouTubePlayer() {
      if (typeof window === 'undefined' || !this.youtubeVideoId) return;
      if (this.ytPlayer) return;

      const createPlayer = () => {
        if (this.ytPlayer || !window.YT || !window.YT.Player) return;
        let host = document.getElementById('yt-music-host');
        if (!host) {
          host = document.createElement('div');
          host.id = 'yt-music-host';
          host.style.cssText =
            'position:fixed;width:2px;height:2px;bottom:0;left:0;opacity:0.001;pointer-events:none;overflow:hidden;z-index:-1;';
          const inner = document.createElement('div');
          inner.id = 'yt-music-iframe';
          host.appendChild(inner);
          document.body.appendChild(host);
        }

        const playerVars = {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          loop: 1,
          playsinline: 1,
          rel: 0,
          start: this.youtubeStartSeconds || 0,
          playlist: this.youtubeVideoId
        };
        if (window.location.protocol.startsWith('http')) {
          playerVars.origin = window.location.origin;
        }

        this.ytPlayer = new window.YT.Player('yt-music-iframe', {
          width: '200',
          height: '200',
          videoId: this.youtubeVideoId,
          playerVars,
          events: {
            onReady: (ev) => {
              this.ytReady = true;
              try {
                ev.target.setVolume(Math.round(this.musicVolume * 100));
                if (this.ytPendingPlay && this.musicPlaying && this.enabled) {
                  this.ytPendingPlay = false;
                  ev.target.seekTo(this.youtubeStartSeconds || 0, true);
                  ev.target.playVideo();
                }
              } catch (_) {}
            },
            onStateChange: (ev) => {
              // Loop cleanly when video ends
              if (ev.data === 0 && this.musicPlaying && this.enabled) {
                try {
                  ev.target.seekTo(this.youtubeStartSeconds || 0, true);
                  ev.target.playVideo();
                } catch (_) {}
              }
            },
            onError: (ev) => {
              this.musicPlaying = false;
              this.ytPendingPlay = false;
              if (this.onMusicError) {
                this.onMusicError(ev.data);
              }
            }
          }
        });
      };

      if (window.YT && window.YT.Player) {
        createPlayer();
        return;
      }

      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === 'function') prevReady();
        createPlayer();
      };

      if (!document.querySelector('script[data-yt-api]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.setAttribute('data-yt-api', 'true');
        document.head.appendChild(tag);
      }
    }

    startMusic() {
      if (!this.enabled || this.musicPreset === 'none') {
        this.stopMusic();
        return;
      }
      this.stopMusic();
      this.musicPlaying = true;

      if (this.musicPreset === 'youtube' && this.youtubeVideoId) {
        this.ensureYouTubePlayer();
        if (this.ytPlayer && this.ytReady) {
          try {
            const opts = {
              videoId: this.youtubeVideoId,
              startSeconds: this.musicStartSeconds || 0
            };
            if (this.musicEndSeconds > this.musicStartSeconds) {
              opts.endSeconds = this.musicEndSeconds;
            }
            this.ytPlayer.loadVideoById(opts);
            this.ytPlayer.setVolume(Math.round(this.musicVolume * 100));
            this.ytPlayer.playVideo();
          } catch (_) {}
        } else {
          this.ytPendingPlay = true;
        }
        return;
      }

      if (this.musicPreset === 'custom' && this.customMusicSrc) {
        if (!this.audioEl) {
          this.audioEl = new Audio();
          this.audioEl.preload = 'auto';
          // Seamless chorus / segment looping for MP3/M4A/WAV!
          this.audioEl.addEventListener('timeupdate', () => {
            if (!this.musicPlaying || !this.audioEl) return;
            if (
              this.musicEndSeconds > this.musicStartSeconds &&
              this.audioEl.currentTime >= this.musicEndSeconds
            ) {
              this.audioEl.currentTime = this.musicStartSeconds || 0;
            }
          });
          this.audioEl.addEventListener('ended', () => {
            if (!this.musicPlaying || !this.audioEl) return;
            this.audioEl.currentTime = this.musicStartSeconds || 0;
            this.audioEl.play().catch(() => {});
          });
        }
        const needsSrc = this.audioEl.src !== this.customMusicSrc;
        if (needsSrc) {
          this.audioEl.src = this.customMusicSrc;
        }

        const beginFromStart = () => {
          if (!this.audioEl || !this.musicPlaying) return;
          const dur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0;
          const startAt =
            dur > 0 ? Math.min(this.musicStartSeconds || 0, Math.max(0, dur - 0.5)) : this.musicStartSeconds || 0;
          try {
            this.audioEl.currentTime = startAt;
          } catch (_) {}
          this.audioEl.volume = 0.01;
          const playPromise = this.audioEl.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
          }
          // Smooth 1.0s fade-in
          const targetVol = this.musicVolume;
          let step = 0;
          if (this.fadeInterval) clearInterval(this.fadeInterval);
          this.fadeInterval = setInterval(() => {
            step++;
            if (!this.audioEl || !this.musicPlaying) {
              clearInterval(this.fadeInterval);
              this.fadeInterval = null;
              return;
            }
            const frac = Math.min(1, step / 20);
            this.audioEl.volume = Math.max(0, Math.min(1, targetVol * frac));
            if (frac >= 1) {
              clearInterval(this.fadeInterval);
              this.fadeInterval = null;
            }
          }, 50);
        };

        // Wait for loadedmetadata before seeking so browsers never ignore currentTime!
        if (this.audioEl.readyState >= 1) {
          beginFromStart();
        } else {
          this.audioEl.addEventListener('loadedmetadata', beginFromStart, { once: true });
          this.audioEl.load();
        }
        return;
      }

      // Built-in synthesized celesta / music-box melody
      const melody = BUILTIN_MELODIES[this.musicPreset];
      if (!melody) return;
      this.melodyStep = 0;
      const playNext = () => {
        if (!this.musicPlaying || !this.enabled) return;
        const [midi, beats] = melody.notes[this.melodyStep % melody.notes.length];
        this.melodyStep++;
        const beatSec = 60 / melody.bpm;
        const durSec = beats * beatSec;
        if (midi > 0) {
          this.playMusicBoxNote(midiToFreq(midi), Math.max(0.45, durSec * 1.15));
          // Soft bass harmony on strong downbeats
          if (this.melodyStep % 4 === 1) {
            this.playMusicBoxNote(midiToFreq(midi - 12), durSec * 1.6, 0.45);
          }
        }
        this.melodyTimer = setTimeout(playNext, Math.max(120, Math.round(durSec * 1000)));
      };
      playNext();
    }

    stopMusic() {
      this.musicPlaying = false;
      this.ytPendingPlay = false;
      if (this.melodyTimer) {
        clearTimeout(this.melodyTimer);
        this.melodyTimer = null;
      }
      if (this.fadeInterval) {
        clearInterval(this.fadeInterval);
        this.fadeInterval = null;
      }
      if (this.audioEl) {
        try {
          this.audioEl.pause();
        } catch (_) {}
      }
      if (this.ytPlayer && this.ytReady) {
        try {
          this.ytPlayer.pauseVideo();
        } catch (_) {}
      }
    }

    playMusicBoxNote(freq, duration = 0.9, relGain = 1) {
      if (!this.enabled || !this.musicPlaying) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const out = this.masterCompressor || ctx.destination;
      const vol = 0.085 * this.musicVolume * relGain;
      if (vol <= 0.001) return;

      // Fundamental warm bell/celesta tone
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(out);
      if (this.reverbNode) {
        const revSend = ctx.createGain();
        revSend.gain.value = 0.35;
        gain.connect(revSend);
        revSend.connect(this.reverbNode);
      }
      osc.start(now);
      osc.stop(now + duration + 0.05);

      // Gentle upper octave sparkle chime
      const overtone = ctx.createOscillator();
      const oGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);
      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.linearRampToValueAtTime(vol * 0.22, now + 0.008);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45);
      overtone.connect(oGain);
      oGain.connect(out);
      overtone.start(now);
      overtone.stop(now + duration * 0.5);
    }

    setCountdownLang(lang) {
      if (lang === 'none' || COUNTDOWN_SCRIPTS[lang]) {
        this.countdownLang = lang;
      } else {
        this.countdownLang = 'th';
      }
    }

    setFireworkVolume(volume) {
      const v = Math.max(0, Math.min(1, Number(volume)));
      if (!Number.isNaN(v)) {
        this.fireworkVolume = v;
      }
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        // Master dynamics compressor so layered explosions sound punchy & never clip
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 5;
        comp.attack.value = 0.003;
        comp.release.value = 0.22;
        comp.connect(this.ctx.destination);
        this.masterCompressor = comp;

        this.whiteNoiseBuffer = this.createWhiteNoiseBuffer(this.ctx, 2.0);
        this.brownNoiseBuffer = this.createBrownNoiseBuffer(this.ctx, 2.2);
        this.reverbNode = this.createOutdoorReverb(this.ctx);
        this.reverbNode.connect(this.masterCompressor);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    createWhiteNoiseBuffer(ctx, seconds) {
      const length = Math.floor(ctx.sampleRate * seconds);
      const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      return buffer;
    }

    createBrownNoiseBuffer(ctx, seconds) {
      const length = Math.floor(ctx.sampleRate * seconds);
      const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch);
        let last = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.045 * white) / 1.045;
          data[i] = Math.max(-1, Math.min(1, last * 4.2));
        }
      }
      return buffer;
    }

    createOutdoorReverb(ctx) {
      // Simulates open night-sky outdoor reverberation (1.65s warm distant tail)
      const convolver = ctx.createConvolver();
      const length = Math.floor(ctx.sampleRate * 1.65);
      const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
          const t = i / length;
          // Early reflections + smooth rolling sky decay
          const decay = Math.pow(1 - t, 2.75);
          const white = Math.random() * 2 - 1;
          // Low-pass damp the reverb tail so distant echoes sound deep & atmospheric
          lp = lp * 0.72 + white * 0.28;
          data[i] = lp * decay * 0.75;
        }
      }
      convolver.buffer = impulse;
      return convolver;
    }

    prepareSpeech() {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const load = () => {
        try {
          this.voices = window.speechSynthesis.getVoices() || [];
        } catch (_) {}
      };
      load();
      if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
        window.speechSynthesis.onvoiceschanged = load;
      }
    }

    stopSpeech() {
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch (_) {}
    }

    findVoiceFor(spec) {
      if (!this.voices || !this.voices.length) {
        try {
          this.voices = window.speechSynthesis.getVoices() || [];
        } catch (_) {}
      }
      return (
        this.voices.find(
          (v) => spec.match.test(v.lang) && /natural|google|online|neural|premwadee|niwat|samantha/i.test(v.name)
        ) ||
        this.voices.find((v) => spec.match.test(v.lang)) ||
        null
      );
    }

    speakCountdownNumber(num) {
      if (!this.enabled || this.countdownLang === 'none') return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      const spec = COUNTDOWN_SCRIPTS[this.countdownLang] || COUNTDOWN_SCRIPTS.th;
      const word = spec.words[num] || String(num);

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(word);
        const voice = this.findVoiceFor(spec);
        if (voice) utter.voice = voice;
        utter.lang = voice ? voice.lang : spec.lang;
        utter.rate = spec.rate;
        utter.pitch = num === 1 ? 1.1 : 1.0;
        utter.volume = 0.92;
        window.speechSynthesis.speak(utter);
      } catch (_) {}
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
      if (this.enabled) {
        this.ensureContext();
        this.prepareSpeech();
      } else {
        this.stopSpeech();
        this.stopMusic();
      }
    }

    toggle() {
      this.setEnabled(!this.enabled);
      if (this.enabled) {
        this.playChime(587.33, 0.14);
      }
      return this.enabled;
    }

    playCountdownBeatTone(num) {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const out = this.masterCompressor || ctx.destination;

      // 1. Deep New Year's Eve stage sub-bass pulse
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(num === 1 ? 132 : 105, now);
      bass.frequency.exponentialRampToValueAtTime(38, now + 0.3);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.exponentialRampToValueAtTime(0.28, now + 0.012);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      bass.connect(bassGain);
      bassGain.connect(out);
      bass.start(now);
      bass.stop(now + 0.38);

      // 2. Crisp broadcast clock beep
      const beepFreq = num === 3 ? 783.99 : num === 2 ? 880 : 1046.5;
      const beep = ctx.createOscillator();
      const beepGain = ctx.createGain();
      beep.type = 'triangle';
      beep.frequency.setValueAtTime(beepFreq, now);
      beepGain.gain.setValueAtTime(0.0001, now);
      beepGain.gain.exponentialRampToValueAtTime(0.09, now + 0.008);
      beepGain.gain.exponentialRampToValueAtTime(0.0001, now + (num === 1 ? 0.38 : 0.19));
      beep.connect(beepGain);
      beepGain.connect(out);
      beep.start(now);
      beep.stop(now + (num === 1 ? 0.42 : 0.22));
    }

    /**
     * Triggers the spoken countdown number AND fires `onSync()` at the EXACT millisecond
     * the voice begins speaking (via utter.onstart), eliminating speech delay desync!
     * Includes a 320ms fallback so visuals never stall if TTS is muted/unavailable.
     */
    playSyncedCountdown(num, onSync) {
      let synced = false;
      let fallbackId = null;

      const fireSync = () => {
        if (synced) return;
        synced = true;
        if (fallbackId) {
          clearTimeout(fallbackId);
          fallbackId = null;
        }
        this.playCountdownBeatTone(num);
        if (typeof onSync === 'function') onSync();
      };

      const canSpeak =
        this.enabled &&
        this.countdownLang !== 'none' &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window;

      if (!canSpeak) {
        fireSync();
        return;
      }

      const spec = COUNTDOWN_SCRIPTS[this.countdownLang] || COUNTDOWN_SCRIPTS.th;
      const word = spec.words[num] || String(num);

      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
        const utter = new SpeechSynthesisUtterance(word);
        const voice = this.findVoiceFor(spec);
        if (voice) utter.voice = voice;
        utter.lang = voice ? voice.lang : spec.lang;
        utter.rate = spec.rate;
        utter.pitch = num === 1 ? 1.1 : 1.0;
        utter.volume = 0.94;
        utter.onstart = fireSync;
        utter.onerror = fireSync;

        // Safety fallback in case the OS speech engine never fires onstart
        fallbackId = setTimeout(fireSync, 320);
        window.speechSynthesis.speak(utter);
      } catch (_) {
        fireSync();
      }
    }

    playCountdownTick(num) {
      this.playSyncedCountdown(num);
    }

    playFireworkLaunch() {
      if (!this.enabled || this.fireworkVolume <= 0.001) return;
      const nowMs = performance.now();
      if (nowMs - this.lastLaunchTs < 420) return;
      this.lastLaunchTs = nowMs;

      const ctx = this.ensureContext();
      if (!ctx || !this.whiteNoiseBuffer) return;
      const now = ctx.currentTime;
      const out = this.masterCompressor || ctx.destination;
      const fwVol = this.fireworkVolume;

      // 1. Hollow mortar tube "THOOMP" when launching from the ground
      const mortar = ctx.createOscillator();
      const mortarGain = ctx.createGain();
      mortar.type = 'sine';
      mortar.frequency.setValueAtTime(145 + Math.random() * 25, now);
      mortar.frequency.exponentialRampToValueAtTime(48, now + 0.11);
      mortarGain.gain.setValueAtTime(0.0001, now);
      mortarGain.gain.exponentialRampToValueAtTime(0.11 * fwVol, now + 0.006);
      mortarGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      mortar.connect(mortarGain);
      mortarGain.connect(out);
      mortar.start(now);
      mortar.stop(now + 0.15);

      // 2. Soft fizzing fuse tail rising into the air
      const fizz = ctx.createBufferSource();
      fizz.buffer = this.whiteNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1350 + Math.random() * 450, now);
      bp.frequency.exponentialRampToValueAtTime(3400, now + 0.42);
      bp.Q.value = 1.6;
      const fGain = ctx.createGain();
      fGain.gain.setValueAtTime(0.0001, now);
      fGain.gain.exponentialRampToValueAtTime(0.022 * fwVol, now + 0.05);
      fGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
      fizz.connect(bp);
      bp.connect(fGain);
      fGain.connect(out);
      fizz.start(now, Math.random() * 0.6, 0.46);
    }

    playFireworkBurst(style) {
      if (!this.enabled || this.fireworkVolume <= 0.001) return;
      const nowMs = performance.now();
      if (style !== 'text' && nowMs - this.lastBurstTs < 115) return;
      this.lastBurstTs = nowMs;

      const ctx = this.ensureContext();
      if (!ctx || !this.whiteNoiseBuffer || !this.brownNoiseBuffer) return;
      const now = ctx.currentTime;
      const out = this.masterCompressor || ctx.destination;
      const isGrand = style === 'text' || style === 'willow';
      const power = (isGrand ? 1.25 : 0.72 + Math.random() * 0.45) * this.fireworkVolume;

      // Stereo pan slightly left/right for wide night-sky realism
      let panner = null;
      if (typeof ctx.createStereoPanner === 'function') {
        panner = ctx.createStereoPanner();
        panner.pan.value = style === 'text' ? 0 : (Math.random() - 0.5) * 1.1;
        panner.connect(out);
        if (this.reverbNode) {
          const wetGain = ctx.createGain();
          wetGain.gain.value = isGrand ? 0.65 : 0.52;
          panner.connect(wetGain);
          wetGain.connect(this.reverbNode);
        }
      }
      const dest = panner || out;

      // 1. Sharp initial pressure "CRACK / BANG!" (fast 2ms attack transient)
      const crack = ctx.createBufferSource();
      crack.buffer = this.whiteNoiseBuffer;
      const crackLP = ctx.createBiquadFilter();
      crackLP.type = 'lowpass';
      crackLP.frequency.setValueAtTime(2400 + Math.random() * 1200, now);
      crackLP.frequency.exponentialRampToValueAtTime(160, now + 0.14);
      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.0001, now);
      crackGain.gain.linearRampToValueAtTime(0.32 * power, now + 0.003);
      crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      crack.connect(crackLP);
      crackLP.connect(crackGain);
      crackGain.connect(dest);
      crack.start(now, Math.random() * 0.8, 0.22);

      // 2. Deep chest-thumping shockwave (low sub punch)
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime((isGrand ? 118 : 96) + Math.random() * 24, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.32);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(0.26 * power, now + 0.005);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      sub.connect(subGain);
      subGain.connect(dest);
      sub.start(now);
      sub.stop(now + 0.42);

      // 3. Rolling outdoor thunder rumble ("BOOOOM-mmmmm" in the open night sky)
      const rumble = ctx.createBufferSource();
      rumble.buffer = this.brownNoiseBuffer;
      const rumbleLP = ctx.createBiquadFilter();
      rumbleLP.type = 'lowpass';
      rumbleLP.frequency.setValueAtTime(340 + Math.random() * 160, now);
      rumbleLP.frequency.exponentialRampToValueAtTime(68, now + (isGrand ? 1.05 : 0.72));
      const rumbleGain = ctx.createGain();
      rumbleGain.gain.setValueAtTime(0.0001, now);
      rumbleGain.gain.linearRampToValueAtTime(0.28 * power, now + 0.015);
      rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + (isGrand ? 1.15 : 0.78));
      rumble.connect(rumbleLP);
      rumbleLP.connect(rumbleGain);
      rumbleGain.connect(dest);
      rumble.start(now, Math.random() * 0.6, isGrand ? 1.2 : 0.85);

      // 4. Realistic sparkling pyrotechnic crackle cluster (sharp crisp micro-snaps!)
      const hasCrackle = isGrand || style === 'chrysanthemum' || Math.random() < 0.68;
      if (hasCrackle) {
        const snapCount = isGrand ? 14 : 7 + Math.floor(Math.random() * 6);
        const startDelay = 0.14;
        const spread = isGrand ? 0.85 : 0.58;
        for (let i = 0; i < snapCount; i++) {
          const offset = startDelay + Math.pow(Math.random(), 0.85) * spread;
          const snap = ctx.createBufferSource();
          snap.buffer = this.whiteNoiseBuffer;

          const hp = ctx.createBiquadFilter();
          hp.type = 'bandpass';
          hp.frequency.value = 2600 + Math.random() * 3400;
          hp.Q.value = 1.4;

          const sGain = ctx.createGain();
          const vol = (0.045 + Math.random() * 0.075) * power * (1 - (offset - startDelay) / (spread * 1.4));
          sGain.gain.setValueAtTime(0.0001, now + offset);
          sGain.gain.linearRampToValueAtTime(Math.max(0.01, vol), now + offset + 0.0015);
          sGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.014 + Math.random() * 0.018);

          snap.connect(hp);
          hp.connect(sGain);
          sGain.connect(dest);
          snap.start(now + offset, Math.random() * 1.2, 0.04);
        }
      }
    }

    playSparklerBurn(durationSec = 2.6) {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.whiteNoiseBuffer) return;
      const now = ctx.currentTime;
      const out = this.masterCompressor || ctx.destination;

      // 1. Continuous sparkling sizzle fizz (high-passed noise)
      const sizzle = ctx.createBufferSource();
      sizzle.buffer = this.whiteNoiseBuffer;
      sizzle.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(5200, now);
      hp.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.12);
      gain.gain.setValueAtTime(0.05, now + Math.max(0.2, durationSec - 0.35));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      sizzle.connect(hp);
      hp.connect(gain);
      gain.connect(out);
      sizzle.start(now);
      sizzle.stop(now + durationSec + 0.05);

      // 2. Rapid bright sparkler crackle pops along the burn
      const pops = Math.floor(durationSec * 14);
      for (let i = 0; i < pops; i++) {
        const offset = 0.05 + (i / pops) * (durationSec - 0.15) + Math.random() * 0.05;
        const pop = ctx.createBufferSource();
        pop.buffer = this.whiteNoiseBuffer;
        const pf = ctx.createBiquadFilter();
        pf.type = 'highpass';
        pf.frequency.value = 3400 + Math.random() * 3200;
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.0001, now + offset);
        pg.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.04, now + offset + 0.002);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.018);
        pop.connect(pf);
        pf.connect(pg);
        pg.connect(out);
        pop.start(now + offset, Math.random() * 1.2, 0.03);
      }
    }

    playChime(freq = 659.25, duration = 0.22, volume = 0.07) {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const out = this.masterCompressor || ctx.destination;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    }

    playSelect() {
      this.playChime(523.25, 0.14, 0.055);
    }

    playSwap() {
      this.playChime(659.25, 0.16, 0.06);
      setTimeout(() => this.playChime(783.99, 0.18, 0.05), 65);
    }

    playSolveFanfare() {
      if (!this.enabled) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playChime(n, 0.42, 0.075), idx * 95);
      });
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
