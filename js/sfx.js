// FalaFácil v11.0 — Efeitos Sonoros de Moedas e Máquina de Cassino (100% Offline via Web Audio API)
(function () {
  let ctx = null;

  function getCtx() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function isEnabled() {
    try {
      const s = window.AppStorage ? window.AppStorage.load() : { sfxEnabled: true };
      return s.sfxEnabled !== false;
    } catch {
      return true;
    }
  }

  // Sintetiza um toque metálico de moeda / sino de caça-níquel
  function scheduleMetallicCoin(audioCtx, startTime, baseFreq, volume = 0.22, dur = 0.26) {
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';

    osc1.frequency.setValueAtTime(baseFreq, startTime);
    osc2.frequency.setValueAtTime(baseFreq * 2.02, startTime); // brilho metálico

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + dur + 0.02);
    osc2.stop(startTime + dur + 0.02);
  }

  window.AppSfx = {
    // Som de moeda / cassino a cada resposta correta
    playCoin() {
      if (!isEnabled()) return;
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + 0.01;
      // Clássico "plim-PLIM!" metálico de moeda (B5 -> E6)
      scheduleMetallicCoin(c, now, 987.77, 0.22, 0.14);
      scheduleMetallicCoin(c, now + 0.075, 1318.51, 0.26, 0.30);
    },

    // Cascata de várias moedas ao finalizar qualquer uma das 5 fases
    playCoinShower() {
      if (!isEnabled()) return;
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + 0.02;

      // Arpejo alegre de máquina de cassino (C5 -> E5 -> G5 -> C6)
      const fanfare = [523.25, 659.25, 783.99, 1046.50];
      fanfare.forEach((freq, i) => {
        scheduleMetallicCoin(c, now + i * 0.09, freq, 0.18, 0.26);
      });

      // Chuva de 14 moedas metálicas caindo na bandeja
      const coinFreqs = [1760, 2093, 1975, 2349, 2637, 2217, 2489, 2793, 2093, 2637, 2960, 2349, 2637, 3136];
      coinFreqs.forEach((freq, i) => {
        const t = now + 0.14 + i * 0.072 + (i % 3) * 0.012;
        const vol = 0.16 + (i % 2) * 0.05;
        scheduleMetallicCoin(c, t, freq, vol, 0.19);
      });
    },

    // Jackpot especial ao completar todas as 5 estrelas do cenário ou passar no Checkpoint
    playJackpot() {
      if (!isEnabled()) return;
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + 0.02;

      const melody = [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50, 1318.51];
      melody.forEach((freq, i) => {
        scheduleMetallicCoin(c, now + i * 0.085, freq, 0.20, 0.30);
      });

      // Cascata longa de 22 moedas de cassino
      const pool = [1975, 2093, 2349, 2637, 2793, 3136, 2489, 2217];
      for (let i = 0; i < 22; i++) {
        const freq = pool[(i * 3) % pool.length];
        const t = now + 0.16 + i * 0.062;
        scheduleMetallicCoin(c, t, freq, 0.17, 0.20);
      }
    },

    // Som suave para erro
    playError() {
      if (!isEnabled()) return;
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + 0.01;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.18);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  };
})();
