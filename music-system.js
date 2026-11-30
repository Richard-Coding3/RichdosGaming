(function () {
  const MUSIC_ENABLED_KEY = "rgw_music_enabled_v1";
  const MUSIC_VOLUME_KEY = "rgw_music_volume_v1";
  const MUSIC_THEME_MODE_KEY = "rgw_music_theme_mode_v1";
  const MUSIC_LAST_AUTO_THEME_KEY = "rgw_music_last_auto_theme_v1";
  const MUSIC_BASE_URL = new URL(".", document.currentScript.src);

  const RECORDINGS = [
    { name: "At the heart of it is just me and you - Amarent (vocal pop)", path: "assets/music/at-the-heart-amarent.mp3" },
    { name: "Eternal Light - Soundwave Sphere (vocal dance)", path: "assets/music/eternal-light-soundwave-sphere.mp3" },
    { name: "Afterglow - Josh Woodward (pop / folk)", path: "assets/music/afterglow-josh-woodward.mp3" },
    { name: "Dancing Through the Balkans - Soundwave Sphere (vocal dance)", path: "assets/music/dancing-through-the-balkans-soundwave-sphere.mp3" },
    { name: "Love and Liberation Anthem - Soundwave Sphere (vocal dance)", path: "assets/music/love-and-liberation-soundwave-sphere.mp3" },
    { name: "Phonk Beat - VibeDepot (phonk)", path: "assets/music/phonk-beat-vibedepot.mp3" },
    { name: "Dance Dance - 1000 Handz (dance / synth-pop)", path: "assets/music/dance-dance-1000handz.mp3" }
  ];

  const SONGS = [
    { name: "Patient Zero - Taylor Swift", id: "mw3kSNIxjqo" },
    { name: "Houdini - Dua Lipa", id: "suAR1PYFNYA" },
    { name: "Dance The Night - Dua Lipa", id: "OiC1rgCPmUQ" },
    { name: "Espresso - Sabrina Carpenter", id: "eVli-tstM5E" },
    { name: "Close Eyes - DVRST", id: "ao4RCon11eY" },
    { name: "Murder In My Mind - Kordhell (explicit)", id: "RXRWE_XQ8aE" },
    { name: "NEON BLADE - MoonDeity (explicit)", id: "gfIb3nMjXgg" }
  ];

  let audioCtx = null;
  let noiseBuffer = null;
  let musicTimer = null;
  let masterIn = null;
  let masterOut = null;
  let step = 0;
  let loopCount = 0;
  let phraseShift = 0;
  let bassShift = 0;
  let uiInjected = false;
  let songActive = false;
  let songObjectUrl = null;
  let enabled = localStorage.getItem(MUSIC_ENABLED_KEY) !== "0";
  let themeMode = localStorage.getItem(MUSIC_THEME_MODE_KEY) || "auto";
  let volume = Number(localStorage.getItem(MUSIC_VOLUME_KEY) || "0.025");
  if (!Number.isFinite(volume)) {
    volume = 0.025;
  }
  volume = Math.max(0, Math.min(0.08, volume));

  const THEMES = {
    phonk: {
      tempo: 220,
      lead: [293.66, 349.23, 392, 349.23, 261.63, 293.66, 233.08, 261.63],
      bass: [73.42, 73.42, 87.31, 73.42, 65.41, 65.41, 58.27, 65.41],
      pulse: [146.83, 174.61, 196, 174.61, 130.81, 146.83, 116.54, 130.81],
      leadType: "square",
      bassType: "sawtooth",
      pulseType: "triangle",
      leadVol: 0.7,
      bassVol: 0.8,
      pulseVol: 0.2
    },
    home: {
      tempo: 360,
      lead: [261.63, 293.66, 329.63, 392, 440, 392, 329.63, 293.66],
      bass: [65.41, 73.42, 82.41, 98, 110, 98, 82.41, 73.42],
      leadType: "triangle",
      bassType: "sine",
      leadVol: 1,
      bassVol: 0.6
    },
    shooting: {
      tempo: 300,
      lead: [329.63, 392, 523.25, 392, 349.23, 440, 587.33, 440],
      bass: [82.41, 98, 130.81, 98, 87.31, 110, 146.83, 110],
      leadType: "sawtooth",
      bassType: "triangle",
      leadVol: 0.9,
      bassVol: 0.65
    },
    racing: {
      tempo: 260,
      lead: [293.66, 329.63, 349.23, 392, 440, 493.88, 440, 392],
      bass: [73.42, 82.41, 87.31, 98, 110, 123.47, 110, 98],
      leadType: "square",
      bassType: "sawtooth",
      leadVol: 0.8,
      bassVol: 0.75
    },
    puzzle: {
      tempo: 460,
      lead: [261.63, 329.63, 392, 329.63, 293.66, 349.23, 392, 349.23],
      bass: [65.41, 82.41, 98, 82.41, 73.42, 87.31, 98, 87.31],
      leadType: "sine",
      bassType: "triangle",
      leadVol: 0.85,
      bassVol: 0.45
    },
    arcade: {
      tempo: 320,
      lead: [392, 523.25, 587.33, 523.25, 440, 493.88, 523.25, 440],
      bass: [98, 130.81, 146.83, 130.81, 110, 123.47, 130.81, 110],
      leadType: "triangle",
      bassType: "square",
      leadVol: 0.9,
      bassVol: 0.55
    },
    realistic: {
      tempo: 390,
      lead: [220, 261.63, 293.66, 261.63, 246.94, 293.66, 329.63, 293.66],
      bass: [55, 65.41, 73.42, 65.41, 61.74, 73.42, 82.41, 73.42],
      leadType: "sine",
      bassType: "sine",
      leadVol: 0.7,
      bassVol: 0.5
    },
    party: {
      tempo: 280,
      lead: [392, 440, 523.25, 659.25, 523.25, 493.88, 440, 392],
      bass: [98, 110, 130.81, 164.81, 130.81, 123.47, 110, 98],
      leadType: "square",
      bassType: "triangle",
      leadVol: 1,
      bassVol: 0.7
    },
    rhythm: {
      tempo: 220,
      lead: [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 587.33],
      bass: [130.81, 164.81, 196, 164.81, 146.83, 164.81, 130.81, 146.83],
      pulse: [261.63, 261.63, 293.66, 261.63, 261.63, 329.63, 293.66, 261.63],
      leadType: "square",
      bassType: "sawtooth",
      pulseType: "triangle",
      leadVol: 1,
      bassVol: 0.72,
      pulseVol: 0.35
    },
    stealth: {
      tempo: 340,
      lead: [246.94, 261.63, 293.66, 261.63, 233.08, 246.94, 220, 196],
      bass: [61.74, 65.41, 73.42, 65.41, 58.27, 61.74, 55, 49],
      pulse: [123.47, 130.81, 146.83, 130.81, 123.47, 116.54, 110, 98],
      leadType: "sine",
      bassType: "triangle",
      pulseType: "sine",
      leadVol: 0.72,
      bassVol: 0.52,
      pulseVol: 0.24
    },
    tycoon: {
      tempo: 300,
      lead: [329.63, 392, 440, 392, 349.23, 392, 493.88, 440],
      bass: [82.41, 98, 110, 98, 87.31, 98, 123.47, 110],
      pulse: [164.81, 196, 220, 196, 174.61, 196, 246.94, 220],
      leadType: "triangle",
      bassType: "sine",
      pulseType: "square",
      leadVol: 0.82,
      bassVol: 0.6,
      pulseVol: 0.22
    },
    chill: {
      tempo: 420,
      lead: [261.63, 293.66, 329.63, 349.23, 392, 349.23, 329.63, 293.66],
      bass: [65.41, 73.42, 82.41, 87.31, 98, 87.31, 82.41, 73.42],
      leadType: "sine",
      bassType: "sine",
      leadVol: 0.68,
      bassVol: 0.4
    },
    minecraft: {
      tempo: 520,
      lead: [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23],
      bass: [65.41, 82.41, 98, 82.41, 73.42, 87.31, 110, 87.31],
      pulse: [130.81, 164.81, 196, 164.81, 146.83, 174.61, 220, 174.61],
      leadType: "sine",
      bassType: "sine",
      pulseType: "triangle",
      leadVol: 0.58,
      bassVol: 0.42,
      pulseVol: 0.14
    },
    forest: {
      tempo: 500,
      lead: [293.66, 329.63, 392, 349.23, 329.63, 293.66, 261.63, 293.66],
      bass: [73.42, 82.41, 98, 87.31, 82.41, 73.42, 65.41, 73.42],
      pulse: [146.83, 164.81, 196, 174.61, 164.81, 146.83, 130.81, 146.83],
      leadType: "triangle",
      bassType: "sine",
      pulseType: "sine",
      leadVol: 0.62,
      bassVol: 0.4,
      pulseVol: 0.16
    },
    ocean: {
      tempo: 430,
      lead: [329.63, 392, 440, 392, 349.23, 329.63, 293.66, 329.63],
      bass: [82.41, 98, 110, 98, 87.31, 82.41, 73.42, 82.41],
      pulse: [164.81, 196, 220, 196, 174.61, 164.81, 146.83, 164.81],
      leadType: "sine",
      bassType: "triangle",
      pulseType: "triangle",
      leadVol: 0.66,
      bassVol: 0.44,
      pulseVol: 0.18
    },
    desert: {
      tempo: 360,
      lead: [293.66, 349.23, 392, 349.23, 329.63, 293.66, 261.63, 293.66],
      bass: [73.42, 87.31, 98, 87.31, 82.41, 73.42, 65.41, 73.42],
      pulse: [146.83, 174.61, 196, 174.61, 164.81, 146.83, 130.81, 146.83],
      leadType: "sawtooth",
      bassType: "sine",
      pulseType: "square",
      leadVol: 0.54,
      bassVol: 0.42,
      pulseVol: 0.15
    },
    rain: {
      tempo: 560,
      lead: [220, 246.94, 261.63, 293.66, 261.63, 246.94, 220, 196],
      bass: [55, 61.74, 65.41, 73.42, 65.41, 61.74, 55, 49],
      pulse: [110, 123.47, 130.81, 146.83, 130.81, 123.47, 110, 98],
      leadType: "sine",
      bassType: "sine",
      pulseType: "triangle",
      leadVol: 0.52,
      bassVol: 0.34,
      pulseVol: 0.12
    },
    lounge: {
      tempo: 500,
      lead: [261.63, 329.63, 349.23, 392, 349.23, 329.63, 293.66, 261.63],
      bass: [65.41, 82.41, 87.31, 98, 87.31, 82.41, 73.42, 65.41],
      pulse: [130.81, 164.81, 174.61, 196, 174.61, 164.81, 146.83, 130.81],
      leadType: "triangle",
      bassType: "sine",
      pulseType: "sine",
      leadVol: 0.56,
      bassVol: 0.38,
      pulseVol: 0.14
    },
    miniblox: {
      tempo: 420,
      lead: [392, 440, 523.25, 587.33, 523.25, 440, 392, 349.23],
      bass: [98, 110, 130.81, 146.83, 130.81, 110, 98, 87.31],
      pulse: [196, 220, 261.63, 293.66, 261.63, 220, 196, 174.61],
      leadType: "triangle",
      bassType: "sine",
      pulseType: "square",
      leadVol: 0.72,
      bassVol: 0.46,
      pulseVol: 0.18
    }
  };

  // Give each page its own energy level and color without flattening the whole soundtrack.
  Object.keys(THEMES).forEach(function (k) {
    const t = THEMES[k];
    if (!t) return;

    if (!t.leadVol) t.leadVol = 0.7;
    if (!t.bassVol) t.bassVol = 0.45;
    if (!t.pulseVol) t.pulseVol = 0.16;

    t.tempo = Math.max(180, Number(t.tempo) || 300);
    t.leadVol = Math.min(1, Number(t.leadVol));
    t.bassVol = Math.min(0.9, Number(t.bassVol));
    t.pulseVol = Math.min(0.32, Number(t.pulseVol));

    if (k === "racing") {
      t.tempo = 195;
      t.leadType = "square";
      t.bassType = "sawtooth";
      t.pulseType = "triangle";
      t.leadVol = 0.95;
      t.bassVol = 0.8;
      t.pulseVol = 0.26;
    }

    if (k === "shooting") {
      t.tempo = 220;
      t.leadType = "sawtooth";
      t.bassType = "triangle";
      t.pulseType = "square";
      t.leadVol = 0.96;
      t.bassVol = 0.78;
      t.pulseVol = 0.22;
    }

    if (k === "arcade") {
      t.tempo = 250;
      t.leadType = "triangle";
      t.bassType = "square";
      t.pulseType = "triangle";
      t.leadVol = 0.9;
      t.bassVol = 0.65;
      t.pulseVol = 0.24;
    }

    if (k === "minecraft") {
      t.tempo = 330;
      t.leadType = "triangle";
      t.bassType = "sine";
      t.pulseType = "triangle";
      t.leadVol = 0.74;
      t.bassVol = 0.55;
      t.pulseVol = 0.2;
    }

    if (k === "miniblox") {
      t.tempo = 290;
      t.leadType = "triangle";
      t.bassType = "sine";
      t.pulseType = "square";
      t.leadVol = 0.88;
      t.bassVol = 0.62;
      t.pulseVol = 0.28;
    }
  });

  const THEME_LABELS = {
    auto: "Auto",
    phonk: "Phonk Beat",
    minecraft: "Minecraft-Like",
    home: "Home",
    shooting: "Shooting",
    racing: "Racing",
    puzzle: "Puzzle",
    arcade: "Arcade",
    realistic: "Realistic",
    party: "Party",
    rhythm: "Rhythm",
    stealth: "Stealth",
    tycoon: "Tycoon",
    chill: "Chill",
    forest: "Forest",
    ocean: "Ocean",
    desert: "Desert"
    ,
    rain: "Rain",
    lounge: "Lounge"
    ,
    miniblox: "Miniblox Party"
  };

  function getThemeIdFromPath() {
    const path = (location.pathname || "").toLowerCase();

    if (path.indexOf("page-1-shooting") >= 0 || path.indexOf("/games/zombie") >= 0 || path.indexOf("/games/bot-strike") >= 0 || path.indexOf("/games/laser-gauntlet") >= 0 || path.indexOf("/games/sky-blitz") >= 0 || path.indexOf("/games/tank-blitz") >= 0 || path.indexOf("/games/mech-defense") >= 0 || path.indexOf("/games/urban-sniper") >= 0 || path.indexOf("/games/target-blast") >= 0 || path.indexOf("/games/void-sentinel-assault") >= 0) {
      return "shooting";
    }
    if (path.indexOf("page-2-racing") >= 0 || path.indexOf("/games/turbo-street-racer") >= 0 || path.indexOf("/games/canyon-drift") >= 0 || path.indexOf("/games/drift-city-sim") >= 0 || path.indexOf("/games/bike-trial") >= 0 || path.indexOf("/games/city-parking-pro") >= 0 || path.indexOf("/games/cyber-drift-night") >= 0 || path.indexOf("/games/skyline-drift-x") >= 0 || path.indexOf("/games/neon-drift-overdrive") >= 0) {
      return "racing";
    }
    if (path.indexOf("page-3-puzzle") >= 0 || path.indexOf("/games/memory-flip") >= 0 || path.indexOf("/games/maze-escape") >= 0 || path.indexOf("/games/number-ninja") >= 0 || path.indexOf("/games/word-sprint") >= 0 || path.indexOf("/games/block-builder") >= 0 || path.indexOf("/games/pattern-guard") >= 0 || path.indexOf("/games/brain-buzz") >= 0) {
      return "puzzle";
    }
    if (path.indexOf("page-4-arcade") >= 0 || path.indexOf("/games/quick-dodge") >= 0 || path.indexOf("/games/snake-rush") >= 0 || path.indexOf("/games/orbit-runner") >= 0 || path.indexOf("/games/color-rush") >= 0 || path.indexOf("/games/asteroid-miner") >= 0 || path.indexOf("/games/sky-hop") >= 0 || path.indexOf("/games/tower-commander") >= 0 || path.indexOf("/games/comet-blitz-deluxe") >= 0) {
      return "arcade";
    }
    if (path.indexOf("page-5-realistic") >= 0 || path.indexOf("/games/penalty-pro") >= 0 || path.indexOf("/games/farm-day") >= 0 || path.indexOf("/games/nightfall-breach") >= 0) {
      return "realistic";
    }
    if (path.indexOf("/games/stealth-heist") >= 0) {
      return "stealth";
    }
    if (path.indexOf("/games/island-tycoon") >= 0) {
      return "tycoon";
    }
    if (path.indexOf("/games/rhythm-smash") >= 0) {
      return "rhythm";
    }
    if (path.indexOf("page-7-minecraft") >= 0 || path.indexOf("/games/voxel-builder") >= 0 || path.indexOf("/games/mine-crafter-survival") >= 0 || path.indexOf("/games/minecraft-parkour") >= 0 || path.indexOf("/games/minecraft-skyblock") >= 0 || path.indexOf("/games/bloxd-climber") >= 0) {
      return "minecraft";
    }
    if (path.indexOf("/games/neon-runner-3d") >= 0 || path.indexOf("/games/sky-cube-assault-3d") >= 0 || path.indexOf("/games/crystal-tunnel-3d") >= 0) {
      return "forest";
    }
    if (path.indexOf("/games/multiplayer-orb-rush") >= 0 || path.indexOf("/games/multiplayer-drift-duel") >= 0) {
      return "ocean";
    }
    if (path.indexOf("/games/ocean-rescue") >= 0) {
      return "ocean";
    }
    if (path.indexOf("page-6-party") >= 0 || path.indexOf("/games/duel-arena") >= 0) {
      return "miniblox";
    }
    if (path.indexOf("account.html") >= 0 || path.indexOf("leaderboard.html") >= 0 || path.indexOf("inventory.html") >= 0 || path.indexOf("updates.html") >= 0) {
      return "chill";
    }
    return "home";
  }

  function resolveThemeId() {
    if (themeMode && themeMode !== "auto" && THEMES[themeMode]) {
      return themeMode;
    }
    const base = getThemeIdFromPath();
    const groups = {
      home: ["home", "chill", "lounge", "rain"],
      shooting: ["shooting", "arcade", "party", "rhythm"],
      racing: ["racing", "arcade", "party"],
      puzzle: ["puzzle", "chill", "forest", "lounge"],
      arcade: ["arcade", "party", "rhythm", "shooting"],
      realistic: ["realistic", "chill", "forest", "rain"],
      party: ["miniblox", "party", "arcade", "rhythm"],
      rhythm: ["rhythm", "party", "arcade"],
      stealth: ["stealth", "rain", "chill", "forest"],
      tycoon: ["tycoon", "lounge", "chill", "home"],
      chill: ["chill", "lounge", "rain", "ocean"],
      minecraft: ["minecraft", "miniblox", "forest", "rain", "chill"],
      forest: ["forest", "rain", "minecraft", "chill"],
      ocean: ["ocean", "rain", "chill", "lounge"],
      desert: ["desert", "tycoon", "realistic", "arcade"],
      rain: ["rain", "ocean", "forest", "chill"],
      lounge: ["lounge", "chill", "home", "rain"]
    };
    const pool = groups[base] || [base, "chill", "lounge"];
    const last = String(localStorage.getItem(MUSIC_LAST_AUTO_THEME_KEY) || "");
    const candidates = pool.filter(function (x) { return THEMES[x]; }).filter(function (x) { return x !== last; });
    const list = candidates.length ? candidates : pool;
    const picked = list[Math.floor(Math.random() * list.length)] || base;
    localStorage.setItem(MUSIC_LAST_AUTO_THEME_KEY, picked);
    return picked;
  }

  let activeThemeId = resolveThemeId();
  let activeTheme = THEMES[activeThemeId] || THEMES.home;

  function ensureAudio() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    return audioCtx;
  }

  function ensureNoiseBuffer() {
    if (!audioCtx) return null;
    if (noiseBuffer) return noiseBuffer;
    const len = audioCtx.sampleRate * 0.25;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return noiseBuffer;
  }

  function ensureMasterChain() {
    if (!audioCtx) return null;
    if (masterIn && masterOut) return { input: masterIn, output: masterOut };

    const inGain = audioCtx.createGain();
    const tone = audioCtx.createBiquadFilter();
    const delay = audioCtx.createDelay(0.6);
    const delayGain = audioCtx.createGain();
    const delayFeedback = audioCtx.createGain();
    const comp = audioCtx.createDynamicsCompressor();
    const outGain = audioCtx.createGain();

    tone.type = "lowshelf";
    tone.frequency.value = 180;
    tone.gain.value = 1.8;

    comp.threshold.value = -26;
    comp.knee.value = 22;
    comp.ratio.value = 2.2;
    comp.attack.value = 0.006;
    comp.release.value = 0.2;

    delay.delayTime.value = 0.19;
    delayGain.gain.value = 0.12;
    delayFeedback.gain.value = 0.2;

    outGain.gain.value = 0.92;

    inGain.connect(tone);
    tone.connect(comp);
    tone.connect(delay);
    delay.connect(delayFeedback);
    delayFeedback.connect(delay);
    delay.connect(delayGain);
    delayGain.connect(comp);
    comp.connect(outGain);
    outGain.connect(audioCtx.destination);

    masterIn = inGain;
    masterOut = outGain;
    return { input: masterIn, output: masterOut };
  }

  function tone(freq, dur, type, amp) {
    if (!audioCtx || !enabled) return;
    const master = ensureMasterChain();
    if (!master) return;

    const now = audioCtx.currentTime;
    const oscA = audioCtx.createOscillator();
    const oscB = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    oscA.type = type || "triangle";
    oscB.type = type === "sine" ? "triangle" : type || "triangle";
    oscA.frequency.value = freq;
    oscB.frequency.value = freq;
    oscA.detune.value = -6;
    oscB.detune.value = 6;

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(4200, freq * 6 + 500), now);
    filter.Q.value = 0.7;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp * 0.75), now + dur * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    oscA.connect(gain);
    oscB.connect(gain);
    gain.connect(filter);
    filter.connect(master.input);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + dur + 0.04);
    oscB.stop(now + dur + 0.04);
  }

  function playPad(rootFreq, amp) {
    if (!rootFreq) return;
    tone(rootFreq, 0.85, "sine", amp * 0.7);
    tone(rootFreq * 1.25, 0.85, "triangle", amp * 0.5);
    tone(rootFreq * 1.5, 0.85, "sine", amp * 0.4);
  }

  function playKick(amp) {
    if (!audioCtx || !enabled) return;
    const master = ensureMasterChain();
    if (!master) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.14);
    gain.gain.setValueAtTime(Math.max(0.0001, amp), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(master.input);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function playHat(amp) {
    if (!audioCtx || !enabled) return;
    const master = ensureMasterChain();
    if (!master) return;
    const src = audioCtx.createBufferSource();
    src.buffer = ensureNoiseBuffer();
    if (!src.buffer) return;
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    filter.type = "highpass";
    filter.frequency.value = 5000;
    gain.gain.setValueAtTime(Math.max(0.0001, amp), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master.input);

    src.start(now);
    src.stop(now + 0.07);
  }

  function playSnare(amp) {
    if (!audioCtx || !enabled) return;
    const master = ensureMasterChain();
    if (!master) return;
    const src = audioCtx.createBufferSource();
    src.buffer = ensureNoiseBuffer();
    if (!src.buffer) return;
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(Math.max(0.0001, amp * 1.3), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master.input);

    src.start(now);
    src.stop(now + 0.1);
  }

  function themeUsesBeat(themeId) {
    return ["phonk", "racing", "shooting", "arcade", "party", "rhythm", "miniblox", "minecraft"].includes(themeId);
  }

  function musicTick() {
    if (!enabled || !audioCtx) return;
    if (!activeTheme || !activeTheme.lead || !activeTheme.bass || !activeTheme.lead.length || !activeTheme.bass.length) return;
    const i = (step + phraseShift) % activeTheme.lead.length;
    const nextIdx = (i + 1) % activeTheme.lead.length;
    const bi = (step + bassShift) % activeTheme.bass.length;
    const leadDur = activeTheme.tempo >= 520 ? 0.62 : 0.42;
    const bassDur = activeTheme.tempo >= 520 ? 0.76 : 0.5;

    tone(activeTheme.lead[i], leadDur, activeTheme.leadType, volume * activeTheme.leadVol);
    tone(activeTheme.lead[nextIdx] * 0.5, leadDur + 0.08, "sine", volume * 0.16);
    tone(activeTheme.bass[bi], bassDur, activeTheme.bassType, volume * activeTheme.bassVol);
    if (activeTheme.pulse && activeTheme.pulse.length) {
      const pi = (step + phraseShift) % activeTheme.pulse.length;
      tone(activeTheme.pulse[pi], 0.34, activeTheme.pulseType || "triangle", volume * (activeTheme.pulseVol || 0.2));
    }

    if (step % 2 === 0) {
      playPad(activeTheme.bass[i] * 2, volume * 0.2);
    }

    if (themeUsesBeat(activeThemeId)) {
      if (step % 2 === 0) {
        playKick(volume * 0.5);
      } else {
        playHat(volume * 0.22);
      }

      if (step % 4 === 0) {
        playSnare(volume * 0.25);
      }
    }

    step += 1;
    if (step % activeTheme.lead.length === 0) {
      loopCount += 1;
      phraseShift = (phraseShift + 2) % activeTheme.lead.length;
      bassShift = (bassShift + 1) % activeTheme.bass.length;
      if (themeMode === "auto" && loopCount % 4 === 0) {
        activeThemeId = resolveThemeId();
        activeTheme = THEMES[activeThemeId] || THEMES.home;
        phraseShift = 0;
        bassShift = 0;
        resetMusicTimer();
        updateThemeLabel();
      }
    }
  }

  function startMusic() {
    if (!enabled || songActive) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume();
    }

    if (!musicTimer) {
      musicTimer = setInterval(musicTick, activeTheme.tempo);
    }
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function resetMusicTimer() {
    if (!musicTimer) return;
    stopMusic();
    musicTimer = setInterval(musicTick, activeTheme.tempo);
  }

  function restartMusicWithTheme() {
    stopMusic();
    step = 0;
    loopCount = 0;
    phraseShift = 0;
    bassShift = 0;
    activeThemeId = resolveThemeId();
    activeTheme = THEMES[activeThemeId] || THEMES.home;
    startMusic();
    updateThemeLabel();
  }

  function updateThemeLabel() {
    const tag = document.getElementById("rgwMusicThemeLabel");
    if (!tag) return;
    const modeText = themeMode === "auto" ? "auto" : "manual";
    const label = THEME_LABELS[activeThemeId] || activeThemeId;
    tag.textContent = "Theme: " + label + " (" + modeText + ")";
  }

  function setThemeMode(nextMode) {
    const m = String(nextMode || "auto");
    themeMode = m;
    localStorage.setItem(MUSIC_THEME_MODE_KEY, m);
    restartMusicWithTheme();
  }

  function setVolume(nextVolume) {
    const v = Math.max(0, Math.min(0.08, Number(nextVolume) || 0));
    volume = v;
    localStorage.setItem(MUSIC_VOLUME_KEY, String(v));
    if (audioCtx && masterOut) {
      const now = audioCtx.currentTime;
      masterOut.gain.cancelScheduledValues(now);
      masterOut.gain.setValueAtTime(masterOut.gain.value, now);
      masterOut.gain.linearRampToValueAtTime(Math.max(0.0001, 0.92 * (enabled ? 1 : 0)), now + 0.08);
    }
    const volTag = document.getElementById("rgwMusicVolText");
    if (volTag) {
      volTag.textContent = "Vol " + Math.round((v / 0.08) * 100) + "%";
    }
  }

  function skipTheme() {
    if (themeMode !== "auto") {
      restartMusicWithTheme();
      return;
    }
    activeThemeId = resolveThemeId();
    activeTheme = THEMES[activeThemeId] || THEMES.home;
    step = 0;
    phraseShift = 0;
    bassShift = 0;
    resetMusicTimer();
    updateThemeLabel();
  }

  function setEnabled(next) {
    if (next && songActive) stopSong();
    enabled = !!next;
    localStorage.setItem(MUSIC_ENABLED_KEY, enabled ? "1" : "0");
    if (enabled) {
      startMusic();
    } else {
      stopMusic();
    }
    updateButton();
  }

  function updateButton() {
    const btn = document.getElementById("rgwMusicBtn");
    if (!btn) return;
    btn.textContent = enabled ? (songActive ? "Beats: paused" : "Beats: ON") : "Beats: OFF";
    btn.setAttribute("aria-pressed", String(enabled));
  }

  function clearSongPlayer() {
    const player = document.getElementById("rgwSongPlayer");
    if (player) player.replaceChildren();
    if (songObjectUrl) {
      URL.revokeObjectURL(songObjectUrl);
      songObjectUrl = null;
    }
  }

  function stopSong() {
    const status = document.getElementById("rgwSongStatus");
    clearSongPlayer();
    songActive = false;
    if (status) status.textContent = "Choose a recording, video or audio file.";
    updateButton();
    if (enabled && !document.hidden) startMusic();
  }

  function playVideo() {
    const select = document.getElementById("rgwSongSelect");
    const status = document.getElementById("rgwSongStatus");
    const song = SONGS[Number(select.value)];
    if (!song) {
      status.textContent = "Choose a song first.";
      return;
    }
    if (location.protocol !== "http:" && location.protocol !== "https:") {
      status.textContent = "Video needs the site opened through a web server. See HOW-TO-RUN.md.";
      return;
    }
    clearSongPlayer();
    songActive = true;
    stopMusic();
    updateButton();
    const frame = document.createElement("iframe");
    frame.title = song.name + " video player";
    frame.allow = "autoplay; encrypted-media; picture-in-picture";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = "https://www.youtube-nocookie.com/embed/" + song.id + "?autoplay=1&playsinline=1&rel=0";
    const link = document.createElement("a");
    link.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(song.id);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Open this video on YouTube";
    document.getElementById("rgwSongPlayer").replaceChildren(frame, link);
    status.textContent = "Selected " + song.name + ". If the video is blocked here, use the YouTube link below.";
  }

  function playLocalSong() {
    const file = document.getElementById("rgwSongFile").files[0];
    const status = document.getElementById("rgwSongStatus");
    if (!file) {
      status.textContent = "Choose an audio file first.";
      return;
    }
    const url = URL.createObjectURL(file);
    startRecording(url, file.name, true);
  }

  function startRecording(url, name, localFile) {
    const player = document.getElementById("rgwSongPlayer");
    const status = document.getElementById("rgwSongStatus");
    clearSongPlayer();
    songActive = true;
    stopMusic();
    updateButton();
    if (localFile) songObjectUrl = url;
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.src = url;
    audio.setAttribute("aria-label", "Audio player for " + name);
    audio.addEventListener("error", function () {
      status.textContent = "This audio could not be played. Check the file is available and supported by your browser.";
    });
    player.replaceChildren(audio);
    status.textContent = "Loaded " + name + ". Use the audio controls to play and adjust volume.";
    audio.play().catch(function () {
      if (audio.isConnected && !audio.error) status.textContent = "Playback could not start automatically. Press play in the audio controls.";
    });
  }

  function playRecording() {
    const index = Number(document.getElementById("rgwRecordingSelect").value);
    const recording = RECORDINGS[index];
    if (!recording) {
      document.getElementById("rgwSongStatus").textContent = "Choose a recording first.";
      return;
    }
    if (location.protocol !== "http:" && location.protocol !== "https:") {
      document.getElementById("rgwSongStatus").textContent = "Open the site through a web server to play the included recordings. See HOW-TO-RUN.md.";
      return;
    }
    startRecording(new URL(recording.path, MUSIC_BASE_URL).href, recording.name, false);
  }

  function injectUI() {
    if (uiInjected || document.getElementById("rgwMusicBtn")) return;
    uiInjected = true;
    const wrap = document.createElement("div");
    wrap.className = "rgw-music-wrap";
    wrap.innerHTML =
      '<button id="rgwMusicBtn" type="button">Beats: ON</button>' +
      '<select id="rgwMusicMode" aria-label="Instrumental music theme"></select>' +
      '<button id="rgwMusicNext" type="button" title="Next theme">Next</button>' +
      '<label class="rgw-music-vol"><input id="rgwMusicBarVol" type="range" min="0" max="0.08" step="0.002" aria-label="Instrumental music volume" /><span id="rgwMusicVolText">Vol</span></label>' +
      '<span id="rgwMusicThemeLabel"></span>' +
      '<details class="rgw-song-menu"><summary>Song player</summary><div class="rgw-song-panel">' +
      '<strong>SONG PLAYER</strong><p>Play a licensed recording, an official video, or your own audio file. Some videos are explicit.</p>' +
      '<label for="rgwRecordingSelect">Recorded music (audio only)</label><select id="rgwRecordingSelect"></select>' +
      '<div class="rgw-song-actions"><button id="rgwRecordingPlay" type="button">Play recording</button></div>' +
      '<details><summary>Music credits and licences</summary><p>' +
      '<a href="https://freemusicarchive.org/music/amarent/free-soft-pop/at-the-heart-of-it-is-just-me-and-you/" target="_blank" rel="noopener noreferrer">At the heart of it is just me and you</a> by Amarent; ' +
      '<a href="https://freemusicarchive.org/music/soundwave-sphere/single/eternal-lightmp3/" target="_blank" rel="noopener noreferrer">Eternal Light</a> by Soundwave Sphere; ' +
      '<a href="https://freemusicarchive.org/music/Josh_Woodward/The_Simple_Life_Part_2_1667/JoshWoodward-TheSimpleLife-211-Afterglow/" target="_blank" rel="noopener noreferrer">Afterglow</a> by Josh Woodward; ' +
      '<a href="https://freemusicarchive.org/music/soundwave-sphere/single/dancing-through-the-balkansmp3/" target="_blank" rel="noopener noreferrer">Dancing Through the Balkans</a> and ' +
      '<a href="https://freemusicarchive.org/music/soundwave-sphere/single/love-and-liberation-anthemmp3/" target="_blank" rel="noopener noreferrer">Love and Liberation Anthem</a> by <a href="https://freemusicarchive.org/music/soundwave-sphere/" target="_blank" rel="noopener noreferrer">Soundwave Sphere</a>; ' +
      '<a href="https://freemusicarchive.org/music/1000-handz/cc-by-free-to-use-dancehouse-instrumentals/dance-dance/" target="_blank" rel="noopener noreferrer">Dance Dance</a> by <a href="https://1000handz.com/" target="_blank" rel="noopener noreferrer">1000 Handz</a>: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. ' +
      '<a href="https://freemusicarchive.org/music/vibedepot/phonk/phonk-beat/" target="_blank" rel="noopener noreferrer">Phonk Beat</a> by VibeDepot: <a href="https://creativecommons.org/licenses/by-nd/4.0/" target="_blank" rel="noopener noreferrer">CC BY-ND 4.0</a>. All recordings unchanged.</p></details>' +
      '<label for="rgwSongSelect">Choose a video</label><select id="rgwSongSelect"></select>' +
      '<div class="rgw-song-actions"><button id="rgwSongVideoPlay" type="button">Play video</button></div>' +
      '<p>Videos need internet and a web server; availability and ads are controlled by YouTube.</p>' +
      '<label for="rgwSongFile">Choose an audio file</label>' +
      '<input id="rgwSongFile" type="file" accept="audio/*" />' +
      '<div class="rgw-song-actions"><button id="rgwSongFilePlay" type="button">Play file</button>' +
      '<button id="rgwSongStop" type="button">Stop song</button></div>' +
      '<p id="rgwSongStatus" role="status">Choose a recording, video or audio file.</p>' +
      '<div id="rgwSongPlayer"></div><p>Use the player controls for volume and pause. Closing this panel stops the song.</p></div></details>';

    const style = document.createElement("style");
    style.textContent =
      ".rgw-music-wrap{position:fixed;left:86px;top:10px;z-index:10001;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:12px;border:1px solid rgba(163,229,255,.45);background:linear-gradient(135deg,rgba(8,31,49,.94),rgba(8,42,35,.9));box-shadow:0 12px 22px rgba(0,0,0,.34);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}" +
      ".rgw-music-wrap button{border:1px solid rgba(174,234,255,.65);background:linear-gradient(135deg,rgba(16,42,73,.96),rgba(18,59,68,.92));color:#eef8ff;padding:6px 10px;border-radius:9px;font:700 12px Trebuchet MS,sans-serif;cursor:pointer;transition:transform .15s ease,filter .15s ease}" +
      ".rgw-music-wrap button:hover{background:rgba(29,72,108,.94);transform:translateY(-1px);filter:brightness(1.08)}" +
      ".rgw-music-wrap select{border:1px solid rgba(174,234,255,.65);background:rgba(12,34,52,.95);color:#eef8ff;padding:5px 8px;border-radius:8px;font:700 12px Trebuchet MS,sans-serif}" +
      ".rgw-music-wrap .rgw-music-vol{display:inline-flex;align-items:center;gap:5px;padding:2px 6px;border:1px solid rgba(163,225,255,.5);border-radius:8px;background:rgba(9,26,41,.9)}" +
      ".rgw-music-wrap .rgw-music-vol input{width:90px;accent-color:#7ee5ff}" +
      ".rgw-music-wrap .rgw-music-vol span{color:#d7eeff;font:700 10px Trebuchet MS,sans-serif;min-width:44px;text-align:right}" +
      ".rgw-music-wrap span{color:#cfe9ff;font:700 11px Trebuchet MS,sans-serif;background:rgba(9,26,41,.9);border:1px solid rgba(163,225,255,.5);padding:4px 7px;border-radius:8px}" +
      ".rgw-song-menu{position:relative;color:#eef8ff;font:700 12px Trebuchet MS,sans-serif}" +
      ".rgw-song-menu summary{cursor:pointer;border:1px solid rgba(174,234,255,.65);background:#102e48;padding:6px 9px;border-radius:9px}" +
      ".rgw-song-panel{position:absolute;right:0;top:calc(100% + 6px);width:min(380px,90vw);max-height:75vh;overflow:auto;background:linear-gradient(160deg,#102b43,#15172d);border:1px solid #80cce2;border-radius:14px;padding:14px;box-shadow:0 12px 28px rgba(0,0,0,.55)}" +
      ".rgw-song-panel strong{color:#8df2d1;letter-spacing:.1em}.rgw-song-panel a{color:#a6eaff}.rgw-song-panel p{margin:8px 0;line-height:1.4;font-weight:400}.rgw-song-panel label{display:block;margin:10px 0 5px}.rgw-song-panel select,.rgw-song-panel input[type=file],.rgw-song-panel audio{width:100%}.rgw-song-panel input[type=file]{margin-bottom:8px}.rgw-song-actions{display:flex;gap:8px;margin:10px 0}.rgw-song-panel iframe{display:block;width:100%;height:210px;min-width:200px;border:0;border-radius:8px;background:#000}" +
      "@media (max-width: 980px){.rgw-music-wrap{left:74px;top:10px;gap:6px}.rgw-music-wrap #rgwMusicThemeLabel{display:none}.rgw-music-wrap .rgw-music-vol input{width:70px}}" +
      "@media (max-width: 600px){.rgw-music-wrap{left:8px;right:8px;top:auto;bottom:8px;flex-wrap:wrap;justify-content:center;gap:5px}.rgw-song-panel{position:fixed;left:8px;right:8px;width:auto;top:auto;bottom:105px}.rgw-music-wrap .rgw-music-vol input{width:56px}}";

    document.head.appendChild(style);
    document.body.appendChild(wrap);

    const btn = document.getElementById("rgwMusicBtn");
    const mode = document.getElementById("rgwMusicMode");
    const nextBtn = document.getElementById("rgwMusicNext");
    const vol = document.getElementById("rgwMusicBarVol");
    const songMenu = wrap.querySelector(".rgw-song-menu");

    const recordingSelect = document.getElementById("rgwRecordingSelect");
    RECORDINGS.forEach(function (recording, index) {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = recording.name;
      recordingSelect.appendChild(option);
    });
    document.getElementById("rgwRecordingPlay").addEventListener("click", playRecording);
    const songSelect = document.getElementById("rgwSongSelect");
    SONGS.forEach(function (song, index) {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = song.name;
      songSelect.appendChild(option);
    });
    document.getElementById("rgwSongVideoPlay").addEventListener("click", playVideo);
    document.getElementById("rgwSongStop").addEventListener("click", stopSong);
    document.getElementById("rgwSongFilePlay").addEventListener("click", playLocalSong);
    songMenu.addEventListener("toggle", function () {
      if (!songMenu.open && songActive) stopSong();
    });

    const keys = ["auto", "phonk", "miniblox", "rain", "lounge", "minecraft", "forest", "ocean", "desert", "home", "shooting", "racing", "puzzle", "arcade", "realistic", "party", "rhythm", "stealth", "tycoon", "chill"];
    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i];
      const opt = document.createElement("option");
      opt.value = k;
      opt.textContent = THEME_LABELS[k] || k;
      mode.appendChild(opt);
    }

    mode.value = (themeMode && THEME_LABELS[themeMode]) ? themeMode : "auto";
    vol.value = String(volume);
    updateButton();
    updateThemeLabel();
    setVolume(volume);
    btn.addEventListener("click", function () {
      setEnabled(!enabled);
    });
    mode.addEventListener("change", function () {
      setThemeMode(mode.value);
    });
    nextBtn.addEventListener("click", function () {
      skipTheme();
    });
    vol.addEventListener("input", function () {
      setVolume(vol.value);
    });
  }

  function syncFromStorage() {
    const nextEnabled = localStorage.getItem(MUSIC_ENABLED_KEY) !== "0";
    const nextThemeMode = localStorage.getItem(MUSIC_THEME_MODE_KEY) || "auto";
    const nextVolume = Number(localStorage.getItem(MUSIC_VOLUME_KEY) || String(volume));

    if (enabled !== nextEnabled) {
      setEnabled(nextEnabled);
    }
    if (themeMode !== nextThemeMode) {
      themeMode = nextThemeMode;
      restartMusicWithTheme();
    }
    if (Number.isFinite(nextVolume) && Math.abs(nextVolume - volume) > 0.0005) {
      setVolume(nextVolume);
    }
    const mode = document.getElementById("rgwMusicMode");
    const vol = document.getElementById("rgwMusicBarVol");
    if (mode) mode.value = THEME_LABELS[themeMode] ? themeMode : "auto";
    if (vol) vol.value = String(volume);
  }

  function onFirstInteract() {
    restartMusicWithTheme();
    window.removeEventListener("pointerdown", onFirstInteract);
    window.removeEventListener("keydown", onFirstInteract);
  }

  window.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stopMusic();
      return;
    }
    if (enabled) startMusic();
  });

  window.addEventListener("pageshow", function () {
    if (enabled) startMusic();
  });

  window.addEventListener("pagehide", function () {
    stopMusic();
    if (songActive) {
      clearSongPlayer();
      songActive = false;
      document.getElementById("rgwSongStatus").textContent = "Choose a recording, video or audio file.";
      updateButton();
    }
  });

  window.addEventListener("storage", function (ev) {
    if (!ev) return;
    if (ev.key === MUSIC_ENABLED_KEY || ev.key === MUSIC_VOLUME_KEY || ev.key === MUSIC_THEME_MODE_KEY) {
      syncFromStorage();
    }
  });
  window.addEventListener("rgw-music-settings-changed", syncFromStorage);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      injectUI();
      window.addEventListener("pointerdown", onFirstInteract, { passive: true });
      window.addEventListener("keydown", onFirstInteract);
    });
  } else {
    injectUI();
    window.addEventListener("pointerdown", onFirstInteract, { passive: true });
    window.addEventListener("keydown", onFirstInteract);
  }
})();
