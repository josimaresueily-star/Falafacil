// FalaFácil v13.4 — Motor Híbrido de Vozes:
// Opção 2 (MP3 Neural de Estúdio nos Diálogos) + Opção 1 (2 vozes Femininas + 2 Masculinas do aparelho)
(function () {
  let cachedVoices = [];
  let currentAudio = null;
  const missingAudioUrls = new Set();
  const voiceUpdateListeners = [];

  function notifyVoiceListeners() {
    voiceUpdateListeners.forEach((fn) => {
      try { fn(); } catch {}
    });
  }

  function loadVoices() {
    if ('speechSynthesis' in window) {
      cachedVoices = window.speechSynthesis.getVoices() || [];
      notifyVoiceListeners();
    }
  }

  loadVoices();
  if ('speechSynthesis' in window && typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  const FEMALE_HINTS = [
    'female', 'ava', 'jenny', 'aria', 'samantha', 'victoria', 'karen', 'moira',
    'tessa', 'fiona', 'zira', 'sara', 'hazel', 'susan', 'libby', 'sonia',
    'kate', 'serena', 'natasha', 'clara', 'emma', 'michelle', 'ana', 'cora',
    'allison', 'joanna', 'kendra', 'kimberly', 'salli', 'ivy', 'amy', 'olivia',
    'google us english', 'google uk english female', 'en-us-x-sfg', 'en-us-x-tpc', 'en-us-x-iob', 'en-gb-x-gba', 'en-gb-x-gbc', 'en-au-x-aua'
  ];

  const MALE_HINTS = [
    'male', 'andrew', 'guy', 'christopher', 'eric', 'steffan', 'roger', 'brian',
    'daniel', 'alex', 'fred', 'david', 'mark', 'george', 'ryan', 'arthur',
    'oliver', 'aaron', 'rishi', 'william', 'liam', 'matthew', 'joey', 'justin',
    'google uk english male', 'en-us-x-iom', 'en-us-x-tpd', 'en-us-x-iol', 'en-gb-x-gbb', 'en-gb-x-gbd', 'en-au-x-aub'
  ];

  const QUALITY_HINTS = ['natural', 'neural', 'online', 'google', 'enhanced', 'premium', 'wavenet', 'siri'];

  function detectVoiceGender(voice) {
    const name = ((voice && voice.name) || '').toLowerCase();
    const uri = ((voice && voice.voiceURI) || '').toLowerCase();
    const hay = name + ' ' + uri;

    if (hay.includes('female') || hay.includes('woman')) return 'female';
    if (/\bmale\b/.test(hay) && !hay.includes('female')) return 'male';

    const isMale = MALE_HINTS.some((h) => h !== 'male' && hay.includes(h));
    const isFemale = FEMALE_HINTS.some((h) => h !== 'female' && hay.includes(h));
    if (isMale && !isFemale) return 'male';
    if (isFemale && !isMale) return 'female';
    return 'unknown';
  }

  function voiceQualityScore(voice, preferredLang) {
    const name = ((voice && voice.name) || '').toLowerCase();
    const vLang = ((voice && voice.lang) || '').toLowerCase().replace('_', '-');
    const pref = (preferredLang || 'en-US').toLowerCase();
    let score = 0;
    if (vLang === pref) score += 40;
    else if (vLang.startsWith(pref.split('-')[0])) score += 10;
    if (QUALITY_HINTS.some((h) => name.includes(h))) score += 25;
    if (voice && voice.localService) score += 5;
    return score;
  }

  function getEnglishVoicesSorted(preferredLang) {
    if (!cachedVoices.length) loadVoices();
    const enVoices = cachedVoices.filter((v) => ((v.lang || '').toLowerCase().replace('_', '-')).startsWith('en'));
    return [...enVoices].sort((a, b) => voiceQualityScore(b, preferredLang) - voiceQualityScore(a, preferredLang));
  }

  function findVoiceById(voiceId) {
    if (!voiceId) return null;
    if (!cachedVoices.length) loadVoices();
    return cachedVoices.find((v) => v.voiceURI === voiceId || v.name === voiceId) || null;
  }

  function pickVoice(lang, gender, slot = 1, stateObj = null) {
    const state = stateObj || window.AppStorage.load();
    const g = gender === 'male' ? 'male' : 'female';
    const s = slot === 2 ? 2 : 1;

    // 1. Respeita voz escolhida manualmente nos Ajustes
    const prefKey = g === 'male' ? (s === 2 ? 'voiceMale2' : 'voiceMale1') : (s === 2 ? 'voiceFemale2' : 'voiceFemale1');
    const otherKey = g === 'male' ? (s === 2 ? 'voiceMale1' : 'voiceMale2') : (s === 2 ? 'voiceFemale1' : 'voiceFemale2');

    const chosen = findVoiceById(state[prefKey]);
    if (chosen) {
      const otherChosen = findVoiceById(state[otherKey]);
      const sameAsOther = Boolean(s === 2 && otherChosen && otherChosen.voiceURI === chosen.voiceURI);
      return { voice: chosen, exactGender: true, distinctSlot: !sameAsOther };
    }

    // 2. Seleção automática inteligente priorizando o sotaque escolhido
    const sortedAll = getEnglishVoicesSorted(lang);
    if (!sortedAll.length) return { voice: null, exactGender: false, distinctSlot: false };

    const prefLang = (lang || 'en-US').toLowerCase();
    const sameAccent = sortedAll.filter((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith(prefLang));
    const pool = sameAccent.length ? sameAccent : sortedAll;

    const genderMatches = pool.filter((v) => detectVoiceGender(v) === g);
    const otherSlotVoice = findVoiceById(state[otherKey]);

    // Constrói lista ordenada de candidatas para o gênero
    const allGenderMatches = genderMatches.length
      ? genderMatches
      : sortedAll.filter((v) => detectVoiceGender(v) === g);

    if (allGenderMatches.length) {
      if (s === 1) {
        return { voice: allGenderMatches[0], exactGender: true, distinctSlot: true };
      }
      // Para slot 2, tenta uma voz diferente da slot 1
      const slot1Voice = otherSlotVoice || allGenderMatches[0];
      const alt = allGenderMatches.find((v) => v.voiceURI !== slot1Voice.voiceURI);
      if (alt) return { voice: alt, exactGender: true, distinctSlot: true };
      // Se só houver 1 voz desse gênero no mesmo sotaque, tenta outra voz neutra/do mesmo gênero em outro sotaque EN
      const anyOtherSameGender = sortedAll.find(
        (v) => detectVoiceGender(v) === g && v.voiceURI !== slot1Voice.voiceURI
      );
      if (anyOtherSameGender) return { voice: anyOtherSameGender, exactGender: true, distinctSlot: true };
      return { voice: slot1Voice, exactGender: true, distinctSlot: false };
    }

    // 3. Fallback se o aparelho não identificar gênero nos nomes das vozes
    if (s === 2 && pool.length > 1) {
      return { voice: pool[1], exactGender: false, distinctSlot: true };
    }
    if (g === 'male' && pool.length > 1) {
      return { voice: pool[1], exactGender: false, distinctSlot: false };
    }
    return { voice: pool[0], exactGender: false, distinctSlot: false };
  }

  function stopCurrentAudio() {
    if (currentAudio) {
      try {
        currentAudio.onended = null;
        currentAudio.onerror = null;
        currentAudio.pause();
        currentAudio.src = '';
      } catch {}
      currentAudio = null;
    }
  }

  function playMp3Candidates(urls, rate, onEnd, onAllFailed) {
    const queue = urls.filter((u) => u && !missingAudioUrls.has(u));
    if (!queue.length) {
      onAllFailed();
      return;
    }

    const tryIndex = (idx) => {
      if (idx >= queue.length) {
        onAllFailed();
        return;
      }
      const url = queue[idx];
      stopCurrentAudio();
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = url;
      try {
        audio.playbackRate = Math.max(0.5, Math.min(2.0, Number(rate) || 1.0));
      } catch {}
      currentAudio = audio;

      let settled = false;
      const fail = () => {
        if (settled) return;
        settled = true;
        missingAudioUrls.add(url);
        if (currentAudio === audio) currentAudio = null;
        tryIndex(idx + 1);
      };

      audio.onerror = fail;
      audio.onended = () => {
        if (settled) return;
        settled = true;
        if (currentAudio === audio) currentAudio = null;
        if (onEnd) onEnd();
      };

      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          // NotAllowedError pode ocorrer em autoplay bloqueado; nesse caso não marca o MP3 como inexistente
          if (err && err.name === 'NotAllowedError') {
            if (!settled) {
              settled = true;
              if (currentAudio === audio) currentAudio = null;
              onAllFailed();
            }
            return;
          }
          fail();
        });
      }
    };

    tryIndex(0);
  }

  window.AppSpeech = {
    onVoicesUpdated(cb) {
      if (typeof cb === 'function') voiceUpdateListeners.push(cb);
    },

    refreshVoices() {
      loadVoices();
      return getEnglishVoicesSorted((window.AppStorage.load().accent) || 'en-US');
    },

    getAvailableVoices(lang) {
      const all = getEnglishVoicesSorted(lang);
      const female = all.filter((v) => detectVoiceGender(v) !== 'male');
      const male = all.filter((v) => detectVoiceGender(v) !== 'female');
      return {
        all,
        female: female.length ? female : all,
        male: male.length ? male : all
      };
    },

    speak(text, options = {}) {
      stopCurrentAudio();
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const state = window.AppStorage.load();
      const lang = options.lang || state.accent || 'en-US';
      const gender = options.gender || state.voiceGender || 'female';
      const slot = options.slot === 2 ? 2 : 1;

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      utter.rate = options.rate || state.rate || 0.95;

      let voice = null;
      let exactGender = false;
      let distinctSlot = true;

      if (options.voiceId) {
        voice = findVoiceById(options.voiceId);
        exactGender = true;
      }
      if (!voice) {
        const picked = pickVoice(lang, gender, slot, state);
        voice = picked.voice;
        exactGender = picked.exactGender;
        distinctSlot = picked.distinctSlot;
      }

      if (voice) {
        utter.voice = voice;
        if (voice.lang) utter.lang = voice.lang;
      }

      // Ajuste suave de tom apenas quando o aparelho não possui 2 vozes distintas
      if (!exactGender) {
        if (slot === 2) {
          utter.pitch = gender === 'male' ? 0.76 : 1.18;
        } else {
          utter.pitch = gender === 'male' ? 0.85 : 1.08;
        }
      } else if (slot === 2 && !distinctSlot) {
        utter.pitch = gender === 'male' ? 0.88 : 1.1;
      } else {
        utter.pitch = 1.0;
      }

      if (options.onEnd) utter.onend = options.onEnd;
      window.speechSynthesis.speak(utter);
    },

    // Motor híbrido dos diálogos: tenta MP3 Neural (Opção 2) e cai instantaneamente na Opção 1 se indisponível
    speakDialogue(text, options = {}) {
      stopCurrentAudio();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();

      const state = window.AppStorage.load();
      const lang = options.lang || state.accent || 'en-US';
      const gender = options.gender || state.voiceGender || 'female';
      const slot = options.slot === 2 ? 2 : 1;
      const rate = options.rate || state.rate || 0.95;
      const useStudioMp3 = state.dialogueAudioEnabled !== false && lang === 'en-US' && Boolean(options.audioKey);

      const fallbackSpeak = () => {
        this.speak(text, { lang, gender, slot, rate, onEnd: options.onEnd });
      };

      if (!useStudioMp3) {
        fallbackSpeak();
        return;
      }

      const key = options.audioKey;
      const gTag = gender === 'male' ? 'm' : 'f';
      const candidates = options.role === 'user'
        ? [`/audio/dialogues/${key}-usr-${gTag}.mp3`, `/audio/dialogues/${key}-usr.mp3`]
        : [`/audio/dialogues/${key}-npc.mp3`];

      playMp3Candidates(candidates, rate, options.onEnd, fallbackSpeak);
    },

    speakPt(text, options = {}) {
      stopCurrentAudio();
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'pt-BR';
      utter.rate = options.rate || 1.0;
      const voices = window.speechSynthesis.getVoices() || [];
      const ptVoice = voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
      if (ptVoice) utter.voice = ptVoice;
      if (options.onEnd) utter.onend = options.onEnd;
      window.speechSynthesis.speak(utter);
    },

    stop() {
      stopCurrentAudio();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    },

    listen(lang, onResult, onError) {
      stopCurrentAudio();
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        onError('Seu navegador não suporta reconhecimento de voz. Use Chrome ou Edge no celular/PC.');
        return null;
      }
      const rec = new SpeechRec();
      rec.lang = lang || 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        onResult(transcript);
      };
      rec.onerror = (event) => {
        onError('Não foi possível captar sua voz (' + event.error + '). Verifique sua internet ou microfone.');
      };
      rec.start();
      return rec;
    },

    similarity(target, spoken) {
      const clean = (s) =>
        (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().split(/\s+/).filter(Boolean);
      const tWords = clean(target);
      const sWords = clean(spoken);
      if (!tWords.length) return 0;
      let hits = 0;
      tWords.forEach((w) => {
        if (sWords.includes(w)) hits++;
      });
      return Math.round((hits / tWords.length) * 100);
    }
  };
})();
