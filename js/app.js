// FalaFácil v9 — 3 Módulos, 7 Níveis, 35 Cenários, Palavras-Chave, Checkpoints, Mãos Livres, Backup e Sem Travamento
(function () {
  let state = window.AppStorage.load();
  let currentModule = 'iniciante';
  let currentLevel = 1;
  let loadedScenarios = [];
  let allPhrases = [];
  let shadowIndex = 0;
  let writeIndex = 0;
  let playlistRunning = false;
  let handsFreeRunning = false;
  let handsFreePaused = false;
  let handsFreeIdx = 0;
  let handsFreeList = [];
  let handsFreeDelay = 3000;
  let handsFreeTimer = null;
  let quickListenAnswer = null;
  let hideDialoguePt = false;
  let authBubbleDismissed = false;
  let homeAuthMode = 'signup';

  // v13.6: nova tela inicial
  let dailyPhrase = null;
  let dailyPhraseKey = '';
  let dailyHeard = false;
  let dailyTranslationShown = false;
  let rankingPeekTimer = null;
  let rankingPeekCountdown = null;
  let rankingPeekDone = false;

  // v13.8: navegação entre telas — tela principal nova separada da trilha
  let trailCurrentEl = null; // cartão da lição atual na trilha (onde a pessoa parou)

  // Estado da Lição ou Checkpoint Ativo
  let lesson = null;

  const PHASE_INFO = {
    1: { emoji: '🔑', title: 'Palavras Aprendidas' },
    2: { emoji: '📖', title: 'Frases Prontas' },
    3: { emoji: '🧩', title: 'Montagem de Frases' },
    4: { emoji: '💬', title: 'Mini-Diálogo' },
    5: { emoji: '⚡', title: 'Exercício Final' }
  };

  function sfxCoin() {
    if (window.AppSfx) window.AppSfx.playCoin();
  }
  function sfxShower() {
    if (window.AppSfx) window.AppSfx.playCoinShower();
  }
  function sfxJackpot() {
    if (window.AppSfx) window.AppSfx.playJackpot();
  }
  function sfxError() {
    if (window.AppSfx) window.AppSfx.playError();
  }

  // ==================== CARTÃO COMPARTILHÁVEL ESTILO CARTA COLECIONÁVEL + TROFÉU + QR CODE (v13.3) ====================
  const FALAFACIL_QR_URL = 'https://falafacil.app';
  const FALAFACIL_CARD_TEMPLATE_URL = '/assets/card-template.webp';
  const FALAFACIL_QR_MATRIX = ["11111110001110100001001111111", "10000010100101000101001000001", "10111010001100010011001011101", "10111010011111001010001011101", "10111010101011001011101011101", "10000010001110111101001000001", "11111110101010101010101111111", "00000000010010010111100000000", "10101010010010001100000010010", "10010000011011011100111001001", "00101011011010111100011110111", "11001100101111101111011100010", "11101011100010110100011001011", "11010100000100110100111001001", "01001111011001000000001011011", "10000001110110010110000011010", "00000111000100001100111001011", "01011001000011011110111001101", "10111010000100111110001110011", "01101001000101101111101101010", "10010010011000111111111110000", "00000000101100110001100010111", "11111110010011001101101011011", "10000010001000001101100011001", "10111010110010000100111110010", "10111010011010001101000110100", "10111010101001000001000111001", "10000010010000111101111110010", "11111110110110101101111110011"];

  const LEVEL_CARD_META = {
    '1': { title: 'NÍVEL 1 — Sobrevivente', scene: '/assets/scene-01.webp', bias: 0.45 },
    '2': { title: 'NÍVEL 2 — Viajante', scene: '/assets/scene-09.webp', bias: 0.46 },
    '3': { title: 'NÍVEL 3 — Explorador Urbano', scene: '/assets/scene-17.webp', bias: 0.46 },
    '4': { title: 'NÍVEL 4 — Comunicador', scene: '/assets/scene-27.webp', bias: 0.56 },
    '5': { title: 'NÍVEL 5 — Profissional', scene: '/assets/scene-34.webp', bias: 0.40 },
    '6': { title: 'NÍVEL 6 — Cidadão Global', scene: '/assets/scene-43.webp', bias: 0.52 },
    '7': { title: 'NÍVEL 7 — Phrasal Verbs', scene: '/assets/scene-49.webp', bias: 0.36 },
    '8': { title: 'NÍVEL 8 — Fala Natural', scene: '/assets/scene-54.webp', bias: 0.56 },
    '9': { title: 'NÍVEL 9 — Estrategista Global', scene: '/assets/scene-38.webp', bias: 0.62 },
    '10': { title: 'NÍVEL 10 — Fluência Real', scene: '/assets/scene-46.webp', bias: 0.58 },
    'progresso': { title: 'FALAFÁCIL — Meu Progresso', scene: '/assets/scene-05.webp', bias: 0.54 }
  };

  function drawCardRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loadShareAssetImage(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url + '?v=14.2';
    });
  }

  function fitCardFont(ctx, text, maxW, maxFontSize, minFontSize = 16, weight = '900') {
    let size = maxFontSize;
    while (size > minFontSize) {
      ctx.font = `${weight} ${size}px system-ui, -apple-system, Segoe UI, sans-serif`;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 2;
    }
    ctx.font = `${weight} ${size}px system-ui, -apple-system, Segoe UI, sans-serif`;
    return size;
  }

  function drawOutlinedText(ctx, text, x, y, fillColor, strokeColor, lineWidth) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fillColor;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawCurvedRibbonName(ctx, rawName, cx = 722, baseY = 486, archPx = 13, maxW = 192) {
    const txt = ((rawName || '').trim() || 'ALUNO').toUpperCase();
    ctx.save();
    fitCardFont(ctx, txt, maxW, 34, 16, '900');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const chars = Array.from(txt);
    const widths = chars.map((ch) => Math.max(8, ctx.measureText(ch).width + 1));
    const totalW = widths.reduce((a, b) => a + b, 0);
    let curX = cx - totalW / 2;

    chars.forEach((ch, idx) => {
      const cw = widths[idx];
      const charCx = curX + cw / 2;
      const t = (charCx - cx) / 105;
      const charY = baseY + archPx * (t * t);
      const angleRad = (t * 10.5 * Math.PI) / 180;

      ctx.save();
      ctx.translate(charCx, charY);
      ctx.rotate(angleRad);
      drawOutlinedText(ctx, ch, 0, 0, '#ffffff', '#0b0e14', 6);
      ctx.restore();

      curX += cw;
    });
    ctx.restore();
  }

  function parseStat1Percent(stat1Value, fallbackPct) {
    if (typeof fallbackPct === 'number' && Number.isFinite(fallbackPct)) {
      return Math.max(0.08, Math.min(1, fallbackPct));
    }
    const str = String(stat1Value || '');
    const pctMatch = str.match(/(\d+(?:\.\d+)?)\s*%/);
    if (pctMatch) return Math.max(0.08, Math.min(1, Number(pctMatch[1]) / 100));
    const fracMatch = str.match(/(\d+)\s*\/\s*(\d+)/);
    if (fracMatch && Number(fracMatch[2]) > 0) {
      return Math.max(0.08, Math.min(1, Number(fracMatch[1]) / Number(fracMatch[2])));
    }
    return 0.85;
  }

  function buildShareCardCanvas(opts, templateImg, sceneImg) {
    const W = 928;
    const H = 1152;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const ink = '#0b0e14';

    ctx.clearRect(0, 0, W, H);

    const key = String(opts.levelNum || 'progresso');
    const meta = LEVEL_CARD_META[key] || LEVEL_CARD_META.progresso;
    const headerTitle = opts.cardTitle || meta.title;
    const starText = typeof opts.levelNum === 'number' ? String(opts.levelNum) : '★';
    const studentName = (opts.userName || '').trim() || 'Aluno';

    // 1. Base dourada estilo carta colecionável + troféu clássico (template limpo com cantos transparentes)
    if (templateImg && templateImg.width && templateImg.height) {
      ctx.drawImage(templateImg, 0, 0, W, H);
    } else {
      // Fallback caso o template ainda não esteja em cache
      drawCardRoundedRect(ctx, 3, 3, W - 6, H - 6, 26);
      ctx.fillStyle = '#f6c636';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = ink;
      ctx.stroke();

      drawCardRoundedRect(ctx, 22, 22, W - 44, H - 44, 18);
      ctx.fillStyle = '#28323b';
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2570d0';
      ctx.fillRect(24, 664, W - 48, 86);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 44px system-ui, -apple-system, Segoe UI, sans-serif';
      drawOutlinedText(ctx, 'PROGRESSO GERAL', W / 2, 707, '#ffffff', ink, 7);

      drawCardRoundedRect(ctx, 604, 780, 258, 265, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }

    // 2. Título no cabeçalho superior (ex.: "NÍVEL 3 — Explorador Urbano")
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitCardFont(ctx, headerTitle, 730, 46, 24, '900');
    drawOutlinedText(ctx, headerTitle, 464, 126, '#ffffff', ink, 8);

    // 3. Cena em quadrinhos do nível no quadro dourado à esquerda (x: 89, y: 230, w: 454, h: 388)
    const sx = 89;
    const sy = 230;
    const sw = 454;
    const sh = 388;
    ctx.save();
    drawCardRoundedRect(ctx, sx, sy, sw, sh, 16);
    ctx.clip();
    if (sceneImg && sceneImg.width && sceneImg.height) {
      const scaleS = Math.max(sw / sceneImg.width, sh / sceneImg.height);
      const drawW = sceneImg.width * scaleS;
      const drawH = sceneImg.height * scaleS;
      const dx = sx + (sw - drawW) / 2;
      const bias = typeof meta.bias === 'number' ? meta.bias : 0.5;
      const dy = sy - Math.max(0, (drawH - sh) * bias);
      ctx.drawImage(sceneImg, dx, dy, drawW, drawH);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.font = '120px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(opts.medalIcon || '🏆', sx + sw / 2, sy + sh / 2);
    }
    ctx.restore();

    drawCardRoundedRect(ctx, sx, sy, sw, sh, 16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();

    // 4. Número do nível (ou ★) centralizado na estrela do troféu
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${starText.length === 1 ? 42 : 34}px system-ui, -apple-system, Segoe UI, sans-serif`;
    drawOutlinedText(ctx, starText, 720, 334, '#0b0e14', '#fef08a', 5);

    // 5. Nome do aluno curvado na faixa vermelha do troféu
    drawCurvedRibbonName(ctx, studentName, 722, 486, 13, 192);

    // 6. 3 Barras de estatísticas empilhadas à esquerda (abaixo de "PROGRESSO GERAL")
    const bx = 76;
    const bw = 500;
    const bh = 76;
    const bgap = 18;
    const by0 = 782;

    const s1Pct = parseStat1Percent(opts.stat1Value, opts.stat1Pct);
    const streakDays = Number(opts.streak) || 0;
    const totalStars = Number(opts.totalStars) || 0;
    const maxStars = (window.TOTAL_SCENARIOS || 65) * 5;

    const bars = [
      { label: `${opts.stat1Label || 'PRECISÃO'}: ${opts.stat1Value || '100%'}`, pct: s1Pct, fill: '#27c462' },
      { label: `OFENSIVA: ${streakDays} dias`, pct: Math.min(1, Math.max(0.28, streakDays / 30)), fill: '#ec6226' },
      { label: `ESTRELAS: ${totalStars}`, pct: Math.min(1, Math.max(0.28, totalStars / maxStars)), fill: '#a855d4' }
    ];

    bars.forEach((bar, idx) => {
      const y = by0 + idx * (bh + bgap);

      // Sombra sutil
      drawCardRoundedRect(ctx, bx + 4, y + 4, bw, bh, 22);
      ctx.fillStyle = 'rgba(11, 14, 20, 0.58)';
      ctx.fill();

      // Trilha escura + preenchimento proporcional recortado na pílula
      ctx.save();
      drawCardRoundedRect(ctx, bx, y, bw, bh, 22);
      ctx.clip();
      ctx.fillStyle = '#303c4a';
      ctx.fillRect(bx, y, bw, bh);

      const fillW = Math.max(44, Math.round(bw * bar.pct));
      ctx.fillStyle = bar.fill;
      ctx.fillRect(bx, y, fillW, bh);

      // Brilho suave no topo da barra colorida
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(bx, y, fillW, 12);
      ctx.restore();

      // Contorno preto nítido
      drawCardRoundedRect(ctx, bx, y, bw, bh, 22);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.stroke();

      // Texto alinhado à esquerda com contorno escuro
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      fitCardFont(ctx, bar.label, bw - 44, 34, 20, '900');
      drawOutlinedText(ctx, bar.label, bx + 22, y + bh / 2 + 1, '#ffffff', ink, 6);
    });

    // 7. QR Code real e escaneável (https://falafacil.app) no quadro branco inferior direito
    const N = FALAFACIL_QR_MATRIX.length;
    const modPx = 7;
    const qpx = N * modPx;
    const ox = 604 + Math.floor((258 - qpx) / 2);
    const oy = 780 + Math.floor((265 - qpx) / 2);

    ctx.fillStyle = ink;
    for (let r = 0; r < N; r++) {
      const row = FALAFACIL_QR_MATRIX[r];
      for (let c = 0; c < N; c++) {
        if (row[c] === '1') {
          ctx.fillRect(ox + c * modPx, oy + r * modPx, modPx, modPx);
        }
      }
    }

    return canvas;
  }

  async function openAchievementShareCard(opts) {
    const modal = document.getElementById('share-modal');
    const imgEl = document.getElementById('share-card-preview');
    const statusEl = document.getElementById('share-card-status');
    const btnShare = document.getElementById('btn-share-native');
    const btnDownload = document.getElementById('btn-share-download');
    const btnClose = document.getElementById('btn-close-share');
    if (!modal || !imgEl) return;

    const sceneKey = String(opts.levelNum || 'progresso');
    const meta = LEVEL_CARD_META[sceneKey] || LEVEL_CARD_META.progresso;
    const sceneUrl = opts.sceneUrl || meta.scene;

    const [templateImg, sceneImg] = await Promise.all([
      loadShareAssetImage(FALAFACIL_CARD_TEMPLATE_URL),
      loadShareAssetImage(sceneUrl)
    ]);

    const canvas = buildShareCardCanvas(opts, templateImg, sceneImg);
    const dataUrl = canvas.toDataURL('image/png');
    imgEl.src = dataUrl;
    if (statusEl) statusEl.textContent = '';
    modal.classList.remove('hidden');

    const fileName = `falafacil-conquista-${opts.levelNum || 'progresso'}.png`;

    btnDownload.onclick = () => {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (statusEl) {
        statusEl.style.color = '#86efac';
        statusEl.textContent = '✅ Imagem PNG salva no aparelho!';
      }
    };

    btnShare.onclick = async () => {
      const shareText = opts.shareText || `🏆 Conquista no FalaFácil! ⭐ ${opts.totalStars || 0} estrelas • 🔥 ${opts.streak || 0} dias seguidos! Pratique em ${FALAFACIL_QR_URL}`;
      try {
        const blob = await new Promise((resolve) => {
          if (canvas.toBlob) canvas.toBlob(resolve, 'image/png');
          else resolve(null);
        });
        if (blob && typeof File === 'function') {
          const file = new File([blob], fileName, { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: 'Conquista no FalaFácil', text: shareText, files: [file] });
            if (statusEl) {
              statusEl.style.color = '#86efac';
              statusEl.textContent = '✅ Cartão compartilhado!';
            }
            return;
          }
        }
        if (navigator.share) {
          await navigator.share({ title: 'Conquista no FalaFácil', text: shareText });
          if (statusEl) {
            statusEl.style.color = '#86efac';
            statusEl.textContent = '✅ Compartilhado! Toque em Baixar PNG se quiser enviar a imagem.';
          }
          return;
        }
        btnDownload.click();
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        btnDownload.click();
      }
    };

    btnClose.onclick = () => modal.classList.add('hidden');
  }

  function openProgressOrLatestMedalCard() {
    let bestLvl = null;
    let bestScore = 0;
    for (let lvl = window.TOTAL_LEVELS; lvl >= 1; lvl--) {
      const sc = (state.completedCheckpoints && state.completedCheckpoints[lvl]) || 0;
      if (sc >= 75) {
        bestLvl = lvl;
        bestScore = sc;
        break;
      }
    }
    const userName = window.AppCloud ? window.AppCloud.getUserName(state) : state.userName;
    const totalStars = window.AppStorage.getTotalStars(state);
    if (bestLvl) {
      const m = window.MEDALS_META[bestLvl];
      openAchievementShareCard({
        medalIcon: m.icon,
        stat1Label: 'PRECISÃO',
        stat1Value: `${bestScore}%`,
        stat1Pct: bestScore / 100,
        levelNum: bestLvl,
        streak: state.streak,
        totalStars,
        userName,
        shareText: `🏆 Conquistei o Troféu Nível ${bestLvl} (${m.name}) com ${bestScore}% de acerto no FalaFácil! 🔥 ${FALAFACIL_QR_URL}`
      });
    } else {
      const completed = Object.values(state.completedLessons || {}).filter((v) => v >= 5).length;
      openAchievementShareCard({
        medalIcon: '🏆',
        stat1Label: 'CENÁRIOS',
        stat1Value: `${completed}/${window.TOTAL_SCENARIOS}`,
        stat1Pct: completed / window.TOTAL_SCENARIOS,
        levelNum: 'progresso',
        streak: state.streak,
        totalStars,
        userName,
        shareText: `🚀 Já conquistei ⭐ ${totalStars} estrelas e 🔥 ${state.streak} dias seguidos estudando inglês no FalaFácil! ${FALAFACIL_QR_URL}`
      });
    }
  }

  // ==================== NOTIFICAÇÕES DIÁRIAS EMBUTIDAS ====================
  function notifUrlBase64ToUint8(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  async function fireDeviceNotification(title, body) {
    if (!('Notification' in window)) return { ok: false, reason: 'Este navegador não suporta notificações.' };
    if (Notification.permission !== 'granted') return { ok: false, reason: 'Permissão de notificação ainda não autorizada.' };

    const opts = {
      body,
      icon: '/assets/icon-192.png',
      badge: '/assets/icon-192.png',
      vibrate: [140, 60, 140],
      tag: 'falafacil-daily-reminder',
      renotify: true,
      data: { url: '/' }
    };

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.showNotification) {
          await reg.showNotification(title, opts);
          return { ok: true };
        }
      }
    } catch {}

    try {
      new Notification(title, opts);
      return { ok: true };
    } catch {
      return { ok: false, reason: 'Ative as notificações do FalaFácil nas configurações do Android.' };
    }
  }

  async function requestAndSyncNotifications(silentIfDenied = false) {
    if (!('Notification' in window)) return { ok: false, perm: 'unsupported' };
    let perm = Notification.permission;
    if (perm === 'default') {
      try {
        perm = await Notification.requestPermission();
      } catch {
        perm = 'denied';
      }
    }
    if (perm !== 'granted') {
      if (!silentIfDenied) showToast('⚠️ Permissão de notificação bloqueada nas configurações do Android.');
      return { ok: false, perm };
    }

    // Salva preferências no Supabase se logado
    if (window.AppCloud && window.AppCloud.isConfigured() && window.AppCloud.getUser()) {
      let subJson = null;
      const vapid = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.vapidPublicKey || '').trim();
      if (state.notifEnabled !== false && vapid && 'serviceWorker' in navigator && 'PushManager' in window) {
        try {
          const reg = await navigator.serviceWorker.ready;
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: notifUrlBase64ToUint8(vapid)
            });
          }
          subJson = sub.toJSON ? sub.toJSON() : JSON.parse(JSON.stringify(sub));
        } catch {}
      }
      await window.AppCloud.savePushPreferences({
        enabled: state.notifEnabled !== false,
        times: Array.isArray(state.notifTimes) ? state.notifTimes : ['08:00', '20:00'],
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Maputo',
        subscription_json: subJson
      });
    }
    return { ok: true, perm };
  }

  function renderHomeNotifPrompt() {
    const btn = document.getElementById('btn-home-notif-auth');
    if (!btn) return;
    const supported = 'Notification' in window;
    if (state.notifEnabled !== false && supported && Notification.permission === 'default') {
      const times = (state.notifTimes || ['08:00', '20:00']).filter(Boolean).join(' e ');
      btn.textContent = `🔔 Toque para autorizar lembretes diários (${times})`;
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
  }

  function checkDueDailyReminder() {
    if (state.notifEnabled === false) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const today = window.AppStorage.getTodayISO();
    if (state.lastStudyDate === today && state.todayMinutes > 0) return;

    const times = Array.isArray(state.notifTimes) ? state.notifTimes.filter(Boolean) : ['08:00', '20:00'];
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    for (const t of times) {
      const parts = String(t).split(':');
      if (parts.length !== 2) continue;
      const targetMins = Number(parts[0]) * 60 + Number(parts[1]);
      const slotKey = `${today}_${t}`;
      if (nowMins >= targetMins && nowMins <= targetMins + 90 && state.notifLastLocalShownKey !== slotKey) {
        state.notifLastLocalShownKey = slotKey;
        window.AppStorage.save(state, true);
        const name = state.userName ? `${state.userName}, ` : '';
        const msg = state.streak > 0
          ? `${name}faltam poucos minutos para proteger sua ofensiva de 🔥 ${state.streak} dias!`
          : `${name}reserve 5 minutos hoje para conquistar mais estrelas no FalaFácil!`;
        fireDeviceNotification('⏰ Hora do seu inglês no FalaFácil!', msg);
        break;
      }
    }
  }

  function notifyStreakBonusIfAny() {
    if (state._lastStreakReward && state._lastStreakReward.stars > 0) {
      const rw = state._lastStreakReward;
      state._lastStreakReward = null;
      setTimeout(() => {
        showToast(`🔥 ${rw.days} dias seguidos! Você ganhou +${rw.stars} ⭐ bônus!`);
      }, 650);
    }
  }

  function getDueReviewScenarios() {
    if (state.spacedReviewEnabled === false) return [];
    return loadedScenarios.filter(
      (s) => (state.completedLessons[s.id] || 0) >= 5 && window.AppStorage.isScenarioDueForReview(state, s.id)
    );
  }

  function renderDueReviewsBanner() {
    const btn = document.getElementById('btn-due-reviews');
    const countEl = document.getElementById('home-review-count');
    const subEl = document.getElementById('home-review-sub');
    const due = getDueReviewScenarios();
    if (countEl) {
      countEl.textContent = String(due.length);
      countEl.classList.toggle('zero', due.length === 0);
      countEl.setAttribute('aria-label', due.length === 1 ? '1 revisão para hoje' : `${due.length} revisões para hoje`);
    }
    if (subEl) {
      subEl.textContent = due.length === 0
        ? 'Nenhuma revisão vencendo hoje. Tudo em dia! 🎉'
        : due.length === 1
          ? `1 cenário para revisar: ${due[0].title}`
          : `${due.length} cenários para revisar hoje`;
    }
    if (!btn) return;
    btn.disabled = due.length === 0;
    btn.textContent = due.length === 0 ? 'Tudo em dia ✓' : 'Revisar agora';
  }

  /* ==================== v13.6: FRASE DO DIA / CONTINUAR ==================== */
  function getDailyPhrase() {
    if (!allPhrases.length) return null;
    const pool = allPhrases.filter((p) => {
      const words = String(p.en || '').trim().split(/\s+/).filter(Boolean);
      return words.length >= 3 && words.length <= 11 && p.pt;
    });
    const list = pool.length ? pool : allPhrases;
    const today = window.AppStorage.getTodayISO();
    // Semente estável pelo dia: a frase só muda quando o dia muda.
    let seed = 0;
    for (let i = 0; i < today.length; i++) seed = (seed * 31 + today.charCodeAt(i)) >>> 0;
    return list[seed % list.length];
  }

  function renderDailyPhrase() {
    const enEl = document.getElementById('daily-phrase-en');
    if (!enEl) return;
    const phrase = getDailyPhrase();
    const key = phrase ? `${window.AppStorage.getTodayISO()}|${phrase.en}` : '';
    if (key === dailyPhraseKey && dailyPhrase) return; // preserva ouvir/tradução/pronúncia
    dailyPhrase = phrase;
    dailyPhraseKey = key;
    dailyHeard = false;
    dailyTranslationShown = false;
    enEl.textContent = phrase ? `“${phrase.en}”` : 'Baixe o Nível 1 para ver a frase de hoje.';
    const transBtn = document.getElementById('btn-daily-translation');
    const transLabel = document.getElementById('daily-translation-label');
    const transText = document.getElementById('daily-translation-text');
    if (transBtn) {
      transBtn.classList.remove('revealed');
      transBtn.setAttribute('aria-expanded', 'false');
    }
    if (transLabel) transLabel.textContent = 'toque para ver a tradução';
    if (transText) {
      transText.textContent = '';
      transText.classList.add('hidden');
    }
    const pronEl = document.getElementById('daily-pronunciation');
    if (pronEl) {
      pronEl.classList.add('hidden');
      pronEl.innerHTML = '';
    }
    const statusEl = document.getElementById('daily-phrase-status');
    if (statusEl) statusEl.textContent = '';
  }

  function cleanWordForMatch(word) {
    return String(word || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9']/g, '')
      .replace(/^'+|'+$/g, '');
  }

  function wordsCloseEnough(target, spokenWords) {
    if (spokenWords.includes(target)) return true;
    // Contração x forma longa (ex.: "couldn't" ouvido como "could not")
    const expanded = {
      "i'm": ['i', 'am'], "you're": ['you', 'are'], "it's": ['it', 'is'],
      "don't": ['do', 'not'], "can't": ['can', 'not'], "couldn't": ['could', 'not'],
      "won't": ['will', 'not'], "i'd": ['i', 'would'], "i'll": ['i', 'will'],
      "what's": ['what', 'is'], "where's": ['where', 'is'], "that's": ['that', 'is']
    };
    if (expanded[target] && expanded[target].every((w) => spokenWords.includes(w))) return true;
    // Tolerância de 1 letra em palavras longas (reconhecimento nem sempre é exato)
    if (target.length < 5) return false;
    return spokenWords.some((w) => {
      if (Math.abs(w.length - target.length) > 1) return false;
      let diff = 0;
      const max = Math.max(w.length, target.length);
      for (let i = 0; i < max; i++) {
        if (w[i] !== target[i]) diff++;
        if (diff > 1) return false;
      }
      return true;
    });
  }

  function renderDailyPronunciation(transcript) {
    const pronEl = document.getElementById('daily-pronunciation');
    const statusEl = document.getElementById('daily-phrase-status');
    if (!pronEl || !dailyPhrase) return;
    const spokenWords = String(transcript || '').split(/\s+/).map(cleanWordForMatch).filter(Boolean);
    const targetWords = String(dailyPhrase.en || '').trim().split(/\s+/).filter(Boolean);
    let hits = 0;
    const chips = targetWords.map((word) => {
      const clean = cleanWordForMatch(word);
      const good = clean ? wordsCloseEnough(clean, spokenWords) : true;
      if (good) hits++;
      const label = word.replace(/[.,!?;:"“”]/g, '');
      return `<span class="pron-word ${good ? 'good' : 'improve'}" title="${good ? 'Boa!' : 'Tente de novo esta palavra'}">${label}</span>`;
    }).join(' ');
    const pct = targetWords.length ? Math.round((hits / targetWords.length) * 100) : 0;
    pronEl.innerHTML = `<span class="pron-label">Sua pronúncia:</span> ${chips}`;
    pronEl.classList.remove('hidden');
    if (statusEl) {
      statusEl.textContent = pct >= 80
        ? `🎉 ${pct}% das palavras — muito bem! Ouvi: “${transcript}”`
        : `${pct}% das palavras. As laranjas são para treinar — ouça de novo e repita. Ouvi: “${transcript}”`;
    }
  }

  function bindDailyPhrase() {
    const listenBtn = document.getElementById('btn-daily-listen');
    const repeatBtn = document.getElementById('btn-daily-repeat');
    const transBtn = document.getElementById('btn-daily-translation');
    const transLabel = document.getElementById('daily-translation-label');
    const transText = document.getElementById('daily-translation-text');
    const statusEl = document.getElementById('daily-phrase-status');

    if (listenBtn) {
      listenBtn.addEventListener('click', () => {
        if (!dailyPhrase) return;
        dailyHeard = true;
        window.AppSpeech.speak(dailyPhrase.en, { rate: 0.95 });
        if (statusEl && !dailyTranslationShown) {
          statusEl.textContent = 'Agora toque em Repetir e fale a frase em voz alta.';
        }
        if (transLabel && !dailyTranslationShown) {
          transLabel.textContent = 'toque para ver a tradução';
        }
      });
    }

    if (transBtn) {
      transBtn.addEventListener('click', () => {
        if (!dailyPhrase) return;
        if (!dailyHeard && !dailyTranslationShown) {
          if (statusEl) statusEl.textContent = '👂 Ouça a frase primeiro — depois a tradução aparece aqui.';
          return;
        }
        dailyTranslationShown = !dailyTranslationShown;
        transBtn.classList.toggle('revealed', dailyTranslationShown);
        transBtn.setAttribute('aria-expanded', String(dailyTranslationShown));
        if (transLabel) {
          transLabel.textContent = dailyTranslationShown
            ? 'ocultar tradução'
            : 'toque para ver a tradução';
        }
        if (transText) {
          transText.textContent = dailyTranslationShown ? dailyPhrase.pt : '';
          transText.classList.toggle('hidden', !dailyTranslationShown);
        }
      });
    }

    if (repeatBtn) {
      repeatBtn.addEventListener('click', () => {
        if (!dailyPhrase) return;
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRec) {
          if (statusEl) {
            statusEl.textContent = '🎙️ Este navegador não reconhece voz. Ouça a frase e repita em voz alta mesmo assim — no Chrome ou Edge eu marco palavra por palavra.';
          }
          return;
        }
        repeatBtn.disabled = true;
        repeatBtn.textContent = '🎙️ Ouvindo… fale agora';
        if (statusEl) statusEl.textContent = 'Estou ouvindo… fale a frase em inglês.';
        window.AppSpeech.listen(
          state.accent || 'en-US',
          (transcript) => {
            repeatBtn.disabled = false;
            repeatBtn.textContent = '🎙️ Repetir';
            renderDailyPronunciation(transcript);
          },
          (errMsg) => {
            repeatBtn.disabled = false;
            repeatBtn.textContent = '🎙️ Repetir';
            if (statusEl) statusEl.textContent = '⚠️ ' + errMsg + ' Toque em Repetir para tentar de novo.';
          }
        );
      });
    }
  }

  function getContinueTarget() {
    // Primeiro cenário desbloqueado e ainda não dominado, na ordem da trilha.
    const total = window.TOTAL_SCENARIOS || 65;
    for (let id = 1; id <= total; id++) {
      const stars = Math.min(5, state.completedLessons[id] || 0);
      if (stars >= 5) continue;
      if (!isScenarioUnlocked(id)) continue;
      const scenario = loadedScenarios.find((s) => s.id === id) || null;
      return { id, stars, level: getLevelOfScenario(id), scenario };
    }
    return null;
  }

  function renderHomeContinue() {
    const levelEl = document.getElementById('home-continue-level');
    const titleEl = document.getElementById('home-continue-title');
    const fillEl = document.getElementById('home-continue-fill');
    const pctEl = document.getElementById('home-continue-pct');
    if (!levelEl || !titleEl) return;
    const target = getContinueTarget();
    if (!target) {
      levelEl.textContent = '🏆';
      titleEl.textContent = 'Você concluiu todos os cenários! Toque para revisar.';
      if (fillEl) fillEl.style.width = '100%';
      if (pctEl) pctEl.textContent = '100%';
      return;
    }
    const pct = Math.round((target.stars / 5) * 100);
    levelEl.textContent = `N${target.level}`;
    titleEl.textContent = target.scenario
      ? `Nível ${target.level} • ${target.scenario.title}`
      : `Nível ${target.level} • Cenário ${target.id} (toque para baixar e continuar)`;
    if (fillEl) fillEl.style.width = pct + '%';
    if (pctEl) pctEl.textContent = pct + '%';
  }

  function bindHomeContinue() {
    const btn = document.getElementById('btn-home-continue');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const target = getContinueTarget();
      if (!target) {
        const due = getDueReviewScenarios();
        if (due.length) startSpacedReview(due[0]);
        else showToast('🏆 Todos os cenários concluídos! Use o Treino de 5 minutos para manter o ritmo.');
        return;
      }
      if (target.scenario) {
        // Abre a segunda tela (trilha) já direcionada para onde a pessoa
        // parou e, por cima dela, a lição do cenário na etapa seguinte —
        // como o sistema já fazia. Ao fechar a lição, a pessoa cai na
        // trilha, no cenário em que estava.
        currentLevel = target.level;
        const mod = (window.MODULES_META || []).find((m) => m.levels.includes(target.level));
        if (mod) {
          currentModule = mod.id;
          document.querySelectorAll('.module-pill').forEach((pill) =>
            pill.classList.toggle('active', pill.dataset.module === currentModule));
        }
        renderTrail();
        enterTrail();
        startLesson(target.scenario, Math.min(5, target.stars + 1));
        return;
      }
      // Nível ainda não baixado: leva para a trilha desse nível para baixar.
      currentLevel = target.level;
      const mod = (window.MODULES_META || []).find((m) => m.levels.includes(target.level));
      if (mod) {
        currentModule = mod.id;
        document.querySelectorAll('.module-pill').forEach((p) =>
          p.classList.toggle('active', p.dataset.module === currentModule));
      }
      renderTrail();
      // Segunda tela (trilha desse nível), para baixar e continuar.
      enterTrail();
    });
  }


  function rebuildLoadedData() {
    loadedScenarios = [];
    for (let lvl = 1; lvl <= window.TOTAL_LEVELS; lvl++) {
      const data = window.AppStorage.getLevelData(lvl);
      if (Array.isArray(data)) loadedScenarios.push(...data);
    }
    allPhrases = [];
    loadedScenarios.forEach((s) => {
      s.phrases.forEach((p) => {
        allPhrases.push({ ...p, scenarioId: s.id, level: s.level, category: s.category });
      });
    });
  }

  async function downloadLevel(levelNum, silent = false, force = false) {
    if (!force && window.AppStorage.isLevelDownloaded(levelNum)) {
      rebuildLoadedData();
      return true;
    }
    try {
      const resp = await fetch(`/data/level-${levelNum}.json?v=14.2`, { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      window.AppStorage.saveLevelData(levelNum, data);
      rebuildLoadedData();
      if (!silent) showToast(`✅ Nível ${levelNum} baixado para uso offline!`);
      renderTopBar();
      renderTrail();
      renderPhrasebook();
      if (allPhrases.length && !quickListenAnswer) {
        renderShadowCard();
        loadQuickListening();
        loadQuickWriting();
      }
      return true;
    } catch (err) {
      if (!silent) showToast(`⚠️ Sem conexão para baixar o Nível ${levelNum}.`);
      return false;
    }
  }

  async function init() {
    rebuildLoadedData();

    const shieldRes = window.AppStorage.checkStreakShield(state);
    if (shieldRes && shieldRes.saved) {
      setTimeout(() => {
        showToast(`🛡️ Seu Escudo de Ofensiva salvou sua sequência de 🔥 ${state.streak} dias!`);
      }, 800);
    }

    bindNavigation();
    bindModuleTabs();
    bindHomeAuthBubble();
    bindRankingModal();
    bindDailyPhrase();
    bindHomeContinue();
    bindPractice();
    bindPhrasebook();
    bindSettings();
    bindLessonModal();
    bindGuidesAndSceneModals();
    bindChallenge();
    bindErrorNotebook();
    setupSettingsSheets();
    updateGuidesNavBadge();

    // Baixa automaticamente apenas o Nível 1 na primeira vez
    if (!window.AppStorage.isLevelDownloaded(1)) {
      await downloadLevel(1, true, true);
      window.AppStorage.setDataVersion();
    } else if (navigator.onLine && window.AppStorage.needsDataRefresh()) {
      // Atualiza silenciosamente os níveis já baixados quando há nova versão (sem perder o progresso)
      let allOk = true;
      for (let lvl = 1; lvl <= window.TOTAL_LEVELS; lvl++) {
        if (window.AppStorage.isLevelDownloaded(lvl)) {
          const ok = await downloadLevel(lvl, true, true);
          if (!ok) allOk = false;
        }
      }
      if (allOk) window.AppStorage.setDataVersion();
    }

    renderTopBar();
    renderTrail();
    if (allPhrases.length) {
      renderShadowCard();
      loadQuickListening();
      loadQuickWriting();
    }
    renderErrorsList();
    renderPhrasebook();
    renderSettings();
    syncWeeklyChallenge();
    renderErrorNotebookBadges();

    // v13.7: balão do ranking abre sozinho ao entrar e fecha em 3s
    scheduleRankingPeek();

    checkDueDailyReminder();
    setInterval(checkDueDailyReminder, 60000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkDueDailyReminder();
        renderHomeNotifPrompt();
      }
    });

    // Sincroniza silenciosamente com o Supabase se já houver login ativo
    if (window.AppCloud && window.AppCloud.isConfigured() && window.AppCloud.getUser() && navigator.onLine) {
      window.AppCloud.syncNow(state)
        .then((merged) => {
          state = merged;
          const resolvedName = window.AppCloud.getUserName(state);
          if (resolvedName && !state.userName) state.userName = resolvedName;
          window.AppStorage.save(state, true);
          renderTopBar();
          renderTrail();
          renderSettings();
        })
        .catch(() => {});
    }
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isMicMuted() {
    return state.micMutedUntil && Date.now() < state.micMutedUntil;
  }

  function isLevelUnlocked(levelNum) {
    if (state.unlockAll || levelNum <= 1) return true;
    // Para desbloquear o nível N, precisa ter concluído o Checkpoint do nível N-1
    return Boolean(state.completedCheckpoints && state.completedCheckpoints[levelNum - 1]);
  }

  function getLevelOfScenario(scenarioId) {
    if (window.LEVEL_RANGES) {
      for (let lvl = 1; lvl <= window.TOTAL_LEVELS; lvl++) {
        const r = window.LEVEL_RANGES[String(lvl)];
        if (r && scenarioId >= r.firstId && scenarioId <= r.lastId) return lvl;
      }
    }
    return 1;
  }

  function isScenarioUnlocked(scenarioId) {
    if (state.unlockAll || scenarioId <= 1) return true;
    const lvl = getLevelOfScenario(scenarioId);
    if (!isLevelUnlocked(lvl)) return false;
    const range = window.LEVEL_RANGES[String(lvl)];
    if (range && scenarioId === range.firstId) return true;
    return (state.completedLessons[scenarioId - 1] || 0) >= 5;
  }

  function isCheckpointUnlocked(levelNum) {
    if (state.unlockAll) return true;
    const range = window.LEVEL_RANGES[String(levelNum)];
    if (!range) return false;
    return (state.completedLessons[range.lastId] || 0) >= 5;
  }

  function getPronunciationHints(enText) {
    if (!window.PRONUNCIATION_GUIDE || !enText) return '';
    const lower = enText.toLowerCase();
    const matches = [];
    window.PRONUNCIATION_GUIDE.forEach((g) => {
      const re = new RegExp('\\b' + g.word + '\\b', 'i');
      if (re.test(lower)) {
        matches.push(`<strong>${g.word}</strong> → <em>${g.read}</em> (${g.note})`);
      }
    });
    if (!matches.length) return '';
    return `<div class="pron-pill-box">🗣️ Como se lê: ${matches.join(' • ')}</div>`;
  }

  function showToast(msg) {
    const existing = document.querySelector('.lock-toast');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.className = 'lock-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  function normalizeText(str) {
    return (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[—–]/g, ' ')
      .replace(/[.,!?;:'"’`-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function makeHint(en) {
    return en
      .split(' ')
      .map((w) => (w.length <= 2 ? w : w[0] + '_'.repeat(Math.min(w.length - 1, 5))))
      .join(' ');
  }


  /* ==================== v14.2: ESCRITA COM PEDACINHOS ====================
     Frases médias e grandes: parte da frase já vem escrita e o aluno
     completa só os pedacinhos. Frases pequenas continuam como estavam
     (um campo só). Iniciante (níveis 1-2) com mais parte escrita,
     intermediário (3-6) com menos, final (7-10) com quase nada escrito
     e a dica mostrando a letra inicial de cada palavra, como antes. */
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function writingStageForLevel(level) {
    const lvl = Number(level) || 1;
    if (lvl <= 2) return 'iniciante';
    if (lvl <= 6) return 'intermediario';
    return 'final';
  }

  // Decide quais palavras viram pedacinho em branco. Retorna null para
  // frase pequena (<= 5 palavras), que mantém o campo único de sempre.
  function planFillBlanks(en, level) {
    const tokens = String(en || '').trim().split(/\s+/).filter(Boolean);
    if (tokens.length <= 5) return null;
    const stage = writingStageForLevel(level);
    let blankCount;
    if (stage === 'iniciante') blankCount = Math.min(3, Math.ceil(tokens.length / 4));
    else if (stage === 'intermediario') blankCount = Math.min(5, Math.ceil(tokens.length / 2.5));
    else blankCount = tokens.length - 1; // final: só a primeira palavra vem escrita
    blankCount = Math.max(1, Math.min(blankCount, tokens.length - 1));

    const parts = tokens.map((tok) => {
      const m = tok.match(/^([^A-Za-z0-9']*)([A-Za-z0-9']+)([^A-Za-z0-9']*)$/);
      return m
        ? { raw: tok, prefix: m[1], core: m[2], suffix: m[3] }
        : { raw: tok, prefix: '', core: tok, suffix: '' };
    });

    const blanks = new Set();
    if (stage === 'final') {
      for (let i = 1; i < parts.length; i++) blanks.add(i);
    } else {
      // Pedacinhos espalhados pela frase, preferindo palavras de conteúdo
      // (3+ letras) e nunca a primeira palavra, que abre a frase escrita.
      const candidates = parts
        .map((part, idx) => ({ idx, len: part.core.length }))
        .filter((c) => c.idx > 0);
      // Prefere palavras de conteúdo (4+ letras), espalhadas pela frase;
      // palavrinhas curtas só entram se faltar palavra de conteúdo.
      const content = candidates.filter((c) => c.len >= 4);
      const pool = content.length >= blankCount ? content : candidates;
      const step = pool.length / blankCount;
      for (let k = 0; k < blankCount; k++) {
        let pos = Math.min(pool.length - 1, Math.floor(k * step + step / 2));
        let guard = 0;
        while (blanks.has(pool[pos].idx) && guard < pool.length) {
          pos = (pos + 1) % pool.length;
          guard++;
        }
        blanks.add(pool[pos].idx);
      }
    }
    return { stage, parts, blanks };
  }

  // Monta a frase com pedacinhos dentro de `container`.
  // onEnterLast: chamado ao apertar Enter no último pedacinho (Verificar).
  function buildFillWriting(container, en, level, onEnterLast) {
    const plan = planFillBlanks(en, level);
    if (!plan || !container) return null;
    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'fill-writing';
    const inputs = [];

    plan.parts.forEach((part, idx) => {
      if (idx > 0) wrap.appendChild(document.createTextNode(' '));
      if (!plan.blanks.has(idx)) {
        const span = document.createElement('span');
        span.className = 'fill-written';
        span.textContent = part.raw;
        wrap.appendChild(span);
        return;
      }
      if (part.prefix) wrap.appendChild(document.createTextNode(part.prefix));
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'fill-blank';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.setAttribute('aria-label', 'Complete a palavra que falta');
      input.style.width = `${Math.max(3, part.core.length + 1)}ch`;
      input.dataset.expected = part.core;
      inputs.push(input);
      wrap.appendChild(input);
      if (part.suffix) {
        const suf = document.createElement('span');
        suf.className = 'fill-written';
        suf.textContent = part.suffix;
        wrap.appendChild(suf);
      }
    });
    container.appendChild(wrap);

    inputs.forEach((input, i) => {
      input.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          // Terminou o pedacinho: o cursor pula sozinho para o próximo.
          e.preventDefault();
          const next = inputs[i + 1];
          if (next) {
            next.focus();
            next.select();
          } else if (e.key === 'Enter' && typeof onEnterLast === 'function') {
            onEnterLast();
          }
        } else if (e.key === 'Backspace' && !input.value && inputs[i - 1]) {
          e.preventDefault();
          inputs[i - 1].focus();
        }
      });
      input.addEventListener('input', () => {
        // Colou ou digitou com espaço: distribui e avança.
        if (/\s/.test(input.value)) {
          const pieces = input.value.trim().split(/\s+/).filter(Boolean);
          input.value = pieces[0] || '';
          let target = i + 1;
          pieces.slice(1).forEach((piece) => {
            if (inputs[target]) inputs[target].value = piece;
            target++;
          });
          const next = inputs[Math.min(target, inputs.length - 1)];
          if (next && pieces.length > 1) {
            next.focus();
            next.select();
          }
        }
        input.classList.remove('fill-ok', 'fill-wrong');
      });
    });

    return {
      stage: plan.stage,
      inputs,
      focusFirst() {
        if (inputs[0]) inputs[0].focus();
      },
      getValue() {
        let n = 0;
        return plan.parts.map((part, idx) => {
          if (!plan.blanks.has(idx)) return part.raw;
          const val = (inputs[n] ? inputs[n].value : '').trim();
          n++;
          return part.prefix + val + part.suffix;
        }).join(' ');
      },
      // Confere pedacinho por pedacinho e marca cada um.
      check() {
        let allOk = true;
        inputs.forEach((input) => {
          const ok = normalizeText(input.value) === normalizeText(input.dataset.expected);
          input.classList.toggle('fill-ok', ok);
          input.classList.toggle('fill-wrong', !ok);
          if (!ok) allOk = false;
        });
        return allOk;
      },
      setDisabled(disabled) {
        inputs.forEach((input) => { input.disabled = disabled; });
      },
      hintText() {
        if (plan.stage === 'final') return 'Dica: ' + makeHint(en);
        let n = 0;
        const shown = plan.parts.map((part, idx) => {
          if (!plan.blanks.has(idx)) return part.raw;
          n++;
          return part.prefix + '____' + part.suffix;
        }).join(' ');
        return `Dica: complete os ${n} pedacinhos — ${shown}`;
      }
    };
  }

  /* ==================== v14.2: CADERNO DE ERROS ==================== */
  function errorNotebookCount() {
    return Array.isArray(state.frequentErrors) ? state.frequentErrors.length : 0;
  }

  function renderErrorNotebookBadges() {
    const count = errorNotebookCount();
    const homeCount = document.getElementById('home-errors-count');
    const homeSub = document.getElementById('home-errors-sub');
    const practiceCount = document.getElementById('practice-errors-count');
    const practiceSub = document.getElementById('practice-errors-sub');
    if (homeCount) homeCount.textContent = String(count);
    if (practiceCount) practiceCount.textContent = String(count);
    const sub = count === 0
      ? 'Nenhuma frase guardada 🎉'
      : count === 1
        ? '1 frase para revisar'
        : `${count} frases para revisar`;
    if (homeSub) homeSub.textContent = sub;
    if (practiceSub) practiceSub.textContent = count === 0
      ? 'Frases que você errou, para revisar até dominar'
      : sub + ' — toque para revisar';
  }

  function openErrorNotebook() {
    stopAllAudioModes();
    closeHomeRankingBubble();
    showView('practice');
    const btn = document.querySelector('.mode-btn[data-mode="errors"]');
    if (btn) btn.click();
    window.scrollTo(0, 0);
  }

  // Acerto/erro numa frase que está no caderno: 3 acertos seguidos e sai.
  function noteNotebookResult(phrase, ok) {
    if (!phrase || !phrase.en) return;
    if (ok) {
      const res = window.AppStorage.recordErrorCorrect(state, phrase.en);
      if (res.tracked && res.removed) {
        showToast('📕 Muito bem! Essa frase saiu do seu caderno de erros 🎉');
      }
    }
    renderErrorNotebookBadges();
  }

  function startErrorReview() {
    const errs = (state.frequentErrors || []).slice();
    if (!errs.length) {
      showToast('📕 Seu caderno de erros está vazio. Continue estudando! 🎉');
      return;
    }
    const methods = isMicMuted() ? ['writing', 'blocks', 'listening'] : ['writing', 'listening', 'blocks', 'shadowing'];
    const selected = shuffle(errs).slice(0, Math.min(10, errs.length));
    const queue = selected.map((e, idx) => ({
      phrase: {
        en: e.en,
        pt: e.pt,
        tip: e.tip || '',
        category: e.category || 'Caderno de erros',
        level: e.level || 1,
        emoji: '📕'
      },
      method: methods[idx % methods.length],
      isReview: true,
      isRetry: false,
      reviewFrom: 'Caderno de erros'
    }));
    lesson = {
      mode: 'errors',
      levelNum: currentLevel,
      practiceQueue: queue,
      subIndex: 0,
      errors: 0,
      totalChecks: 0,
      builtChunks: [],
      notebookBefore: errs.length
    };
    updateLessonVoiceButton();
    document.getElementById('lesson-modal').classList.remove('hidden');
    renderErrorReviewStep();
  }

  function renderErrorReviewStep() {
    const total = lesson.practiceQueue.length;
    const pct = Math.round((lesson.subIndex / total) * 100);
    document.getElementById('lesson-progress-fill').style.width = pct + '%';
    document.getElementById('lesson-step-label').textContent = `Caderno ${lesson.subIndex + 1}/${total}`;
    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = '';
    footer.innerHTML = '';
    renderPracticeTask(body, footer, 'errors');
  }

  function finishErrorReview() {
    const accuracy = lesson.totalChecks > 0 ? Math.round((1 - lesson.errors / lesson.totalChecks) * 100) : 100;
    const remaining = errorNotebookCount();
    const removed = Math.max(0, (lesson.notebookBefore || 0) - remaining);
    state = window.AppStorage.recordStudy(state, 2);
    notifyStreakBonusIfAny();
    sfxShower();
    document.getElementById('lesson-progress-fill').style.width = '100%';
    document.getElementById('lesson-step-label').textContent = 'Caderno revisado! 📕';
    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = `
      <div class="complete-screen">
        <div style="font-size:3.6rem;">📕</div>
        <h2 style="margin-top:10px;">Revisão do caderno concluída!</h2>
        <p class="muted" style="margin-top:8px;">Precisão: <strong>${accuracy}%</strong></p>
        <p style="margin-top:10px;font-size:0.92rem;">${remaining === 0
          ? '🎉 Seu caderno ficou vazio. Você dominou todas as frases!'
          : `Faltam <strong>${remaining}</strong> ${remaining === 1 ? 'frase' : 'frases'} no caderno. Acerte 3 vezes seguidas e cada uma sai.`}</p>
        ${removed > 0 ? `<div class="phase-saved-pill">✅ ${removed} ${removed === 1 ? 'frase saiu' : 'frases saíram'} do caderno</div>` : ''}
      </div>
    `;
    footer.innerHTML = `<button class="btn-green" id="btn-errors-close">Voltar</button>`;
    document.getElementById('btn-errors-close').addEventListener('click', () => {
      document.getElementById('lesson-modal').classList.add('hidden');
      lesson = null;
      renderTopBar();
      renderErrorsList();
      openErrorNotebook();
    });
  }

  /* ==================== v14.2: DESAFIOS SEMANAIS POR TEMA ====================
     Tema novo toda semana, metas curtas conforme o nível de quem chegou:
     quem acabou de chegar (níveis 1-2) recebe metas do tamanho dele, e
     quem entra no meio da semana conta a partir do dia em que entrou
     (contadores zerados na entrada; meta de dias limitada aos dias que
     restam na semana). Cada meta vale +5 ⭐ extras no ranking semanal
     (3 metas = +15 ⭐) e completar as 3 rende a medalha da semana. */
  const CHALLENGE_THEMES = [
    { name: 'Viagem', emoji: '🧭', motto: 'Viaje sem travar no inglês' },
    { name: 'Restaurante', emoji: '🍽️', motto: 'Peça sua comida com confiança' },
    { name: 'Trabalho', emoji: '💼', motto: 'Inglês para o seu dia de trabalho' },
    { name: 'Compras', emoji: '🛍️', motto: 'Compre sem medo de errar' },
    { name: 'Saúde', emoji: '🩺', motto: 'Explique o que você sente' },
    { name: 'Conversa', emoji: '💬', motto: 'Bata papo sem travar' },
    { name: 'Hotel e Transporte', emoji: '🏨', motto: 'Chegue a qualquer lugar' },
    { name: 'Dia a Dia', emoji: '☀️', motto: 'O inglês da sua rotina' }
  ];
  const CHALLENGE_GOAL_STARS = 5;

  function challengeThemeForWeek(weekKey) {
    const m = String(weekKey || '').match(/W(\d+)$/);
    const weekNo = m ? Number(m[1]) : 1;
    return CHALLENGE_THEMES[(weekNo - 1) % CHALLENGE_THEMES.length];
  }

  function challengeTier() {
    const target = getContinueTarget();
    const lvl = target ? target.level : 10;
    if (lvl <= 2) return 'iniciante';
    if (lvl <= 6) return 'intermediario';
    return 'avancado';
  }

  function ensureWeeklyChallenge() {
    const weekKey = window.AppStorage.getISOWeekKey();
    if (!Array.isArray(state.challengeMedals)) state.challengeMedals = [];
    let ch = state.weeklyChallenge;
    if (!ch || ch.weekKey !== weekKey) {
      ch = {
        weekKey,
        joinedAt: window.AppStorage.getTodayISO(),
        tier: challengeTier(),
        scenarioIds: [],
        phraseCount: 0,
        studyDays: [],
        claimed: [],
        medalAwarded: false
      };
      state.weeklyChallenge = ch;
      window.AppStorage.save(state);
    }
    if (!Array.isArray(ch.scenarioIds)) ch.scenarioIds = [];
    if (!Array.isArray(ch.studyDays)) ch.studyDays = [];
    if (!Array.isArray(ch.claimed)) ch.claimed = [];
    return ch;
  }

  function challengeGoals(ch) {
    const targets = {
      iniciante: { scenarios: 2, phrases: 10, days: 3 },
      intermediario: { scenarios: 3, phrases: 20, days: 5 },
      avancado: { scenarios: 4, phrases: 30, days: 5 }
    }[ch.tier] || { scenarios: 2, phrases: 10, days: 3 };
    // Quem entra no meio da semana: a meta de dias não passa dos dias que
    // restam até domingo, contando hoje.
    const today = new Date();
    const dow = today.getDay() || 7; // 1=segunda ... 7=domingo
    const daysLeft = 7 - dow + 1;
    const theme = challengeThemeForWeek(ch.weekKey);
    return [
      {
        id: 'scenarios',
        icon: '🎯',
        label: `Completar ${targets.scenarios} cenários`,
        progress: Math.min(ch.scenarioIds.length, targets.scenarios),
        target: targets.scenarios
      },
      {
        id: 'phrases',
        icon: '📖',
        label: `Praticar ${targets.phrases} frases`,
        progress: Math.min(Number(ch.phraseCount) || 0, targets.phrases),
        target: targets.phrases
      },
      {
        id: 'days',
        icon: '📅',
        label: `Treinar ${Math.min(targets.days, daysLeft)} ${Math.min(targets.days, daysLeft) === 1 ? 'dia' : 'dias'} na semana`,
        progress: Math.min(ch.studyDays.length, Math.min(targets.days, daysLeft)),
        target: Math.min(targets.days, daysLeft)
      }
    ].map((g) => ({ ...g, done: g.progress >= g.target, theme: theme.name }));
  }

  // Atualiza o desafio (dia de estudo de hoje, metas cumpridas, medalha)
  // e o cartão fino da tela inicial. Retorna as metas.
  function syncWeeklyChallenge() {
    const ch = ensureWeeklyChallenge();
    const today = window.AppStorage.getTodayISO();
    let changed = false;
    if (state.lastStudyDate === today && today >= ch.joinedAt && !ch.studyDays.includes(today)) {
      ch.studyDays.push(today);
      changed = true;
    }
    const goals = challengeGoals(ch);
    let awarded = 0;
    goals.forEach((g) => {
      if (g.done && !ch.claimed.includes(g.id)) {
        ch.claimed.push(g.id);
        awarded += CHALLENGE_GOAL_STARS;
        changed = true;
      }
    });
    if (awarded > 0) {
      window.AppStorage.addWeeklyStars(state, awarded);
      showToast(`🧭 Meta do desafio cumprida! +${awarded} ⭐ no ranking semanal`);
    }
    if (goals.every((g) => g.done) && !ch.medalAwarded) {
      ch.medalAwarded = true;
      if (!state.challengeMedals.includes(ch.weekKey)) state.challengeMedals.push(ch.weekKey);
      changed = true;
      setTimeout(() => showToast('🏅 Você ganhou a medalha do desafio da semana!'), awarded > 0 ? 2700 : 400);
    }
    if (changed) window.AppStorage.save(state);
    renderChallengeCard(goals);
    return goals;
  }

  function renderChallengeCard(goals) {
    const titleEl = document.getElementById('home-challenge-title');
    if (!titleEl) return;
    const ch = ensureWeeklyChallenge();
    const list = goals || challengeGoals(ch);
    const theme = challengeThemeForWeek(ch.weekKey);
    const doneCount = list.filter((g) => g.done).length;
    titleEl.textContent = `${theme.name} • ${doneCount} de ${list.length} metas`;
    const fill = document.getElementById('home-challenge-fill');
    if (fill) fill.style.width = `${Math.round((doneCount / list.length) * 100)}%`;
    const pts = document.getElementById('home-challenge-pts');
    if (pts) pts.textContent = ch.medalAwarded ? '🏅 Ganhou!' : `+${CHALLENGE_GOAL_STARS * list.length} ⭐`;
    const icon = document.querySelector('.home-challenge-icon');
    if (icon) icon.textContent = theme.emoji;
  }

  function recordChallengePhrase() {
    const ch = ensureWeeklyChallenge();
    ch.phraseCount = (Number(ch.phraseCount) || 0) + 1;
    window.AppStorage.save(state);
    syncWeeklyChallenge();
  }

  function recordChallengeScenario(scenarioId) {
    const ch = ensureWeeklyChallenge();
    if (scenarioId && !ch.scenarioIds.includes(scenarioId)) {
      ch.scenarioIds.push(scenarioId);
      window.AppStorage.save(state);
    }
    syncWeeklyChallenge();
  }

  function openChallengeModal() {
    const modal = document.getElementById('challenge-modal');
    const body = document.getElementById('challenge-modal-body');
    if (!modal || !body) return;
    const goals = syncWeeklyChallenge();
    const ch = ensureWeeklyChallenge();
    const theme = challengeThemeForWeek(ch.weekKey);
    const tierLabel = { iniciante: 'metas do seu tamanho, para quem está começando', intermediario: 'metas de nível intermediário', avancado: 'metas de nível avançado' }[ch.tier] || '';
    const medals = (state.challengeMedals || []).length;
    body.innerHTML = `
      <div class="challenge-hero">
        <span class="challenge-hero-tag">SEMANA ${escapeHtml(theme.name.toUpperCase())}</span>
        <strong>${theme.emoji} ${escapeHtml(theme.motto)}</strong>
        <span>Termina domingo • ${escapeHtml(tierLabel)}</span>
      </div>
      ${goals.map((g) => `
        <div class="challenge-goal ${g.done ? 'done' : ''}">
          <span class="challenge-goal-icon" aria-hidden="true">${g.icon}</span>
          <span class="challenge-goal-main">
            <strong>${escapeHtml(g.label)}</strong>
            <span class="challenge-goal-sub">${g.progress} de ${g.target}</span>
            <span class="challenge-goal-track"><span class="challenge-goal-fill" style="width:${Math.round((g.progress / g.target) * 100)}%"></span></span>
          </span>
          <span class="challenge-goal-side">
            <span class="challenge-goal-check">${g.done ? '✅' : '⬜'}</span>
            <span class="challenge-goal-stars">+${CHALLENGE_GOAL_STARS} ⭐</span>
          </span>
        </div>`).join('')}
      <div class="challenge-reward">
        🏅 <strong>Ao completar as ${goals.length} metas:</strong>
        medalha da semana + ${CHALLENGE_GOAL_STARS * goals.length} ⭐ extras no ranking semanal.
        ${ch.medalAwarded ? '<br>✅ Medalha desta semana já é sua!' : ''}
        ${medals > 0 ? `<br>Você já tem ${medals} ${medals === 1 ? 'medalha' : 'medalhas'} de desafio.` : ''}
      </div>
      <button type="button" class="btn-secondary" id="btn-challenge-ranking" style="width:100%;margin-bottom:10px;">🏆 Ver ranking semanal</button>
      <button type="button" class="btn-green" id="btn-challenge-continue" style="width:100%;">▶ Continuar o desafio</button>
    `;
    modal.classList.remove('hidden');
    document.getElementById('btn-challenge-ranking').addEventListener('click', () => {
      modal.classList.add('hidden');
      openRankingModal();
    });
    document.getElementById('btn-challenge-continue').addEventListener('click', () => {
      modal.classList.add('hidden');
      const btn = document.getElementById('btn-home-continue');
      if (btn) btn.click();
    });
  }

  function bindErrorNotebook() {
    const homeBtn = document.getElementById('btn-home-errors');
    if (homeBtn) homeBtn.addEventListener('click', openErrorNotebook);
    const practiceBtn = document.getElementById('btn-practice-errors');
    if (practiceBtn) practiceBtn.addEventListener('click', openErrorNotebook);
    const reviewBtn = document.getElementById('btn-errors-review');
    if (reviewBtn) reviewBtn.addEventListener('click', startErrorReview);
  }

  function bindChallenge() {
    const card = document.getElementById('btn-home-challenge');
    if (card) card.addEventListener('click', openChallengeModal);
    const close = document.getElementById('btn-close-challenge');
    if (close) close.addEventListener('click', () => {
      document.getElementById('challenge-modal').classList.add('hidden');
    });
  }

  /* ==================== v14.2: AJUSTES COM BOTÕES E BALÃO ====================
     Ranking e Escudo ficam em dois cartões compactos lado a lado, como
     na prévia aprovada. Das medalhas para baixo, cada assunto também vira
     um botão limpo. Ao tocar, abre um balão grande com os controles que
     já existiam (mesmos ids e ligações, só mudaram de lugar). */
  const SETTINGS_GROUPS = [
    { id: 'ranking', icon: '🏆', title: 'Ranking semanal', compact: true },
    { id: 'shield', icon: '🛡️', title: 'Escudo e bônus', compact: true },
    { id: 'medals', icon: '🏆', title: 'Medalhas e cartão de conquista' },
    { id: 'review', icon: '🧠', title: 'Revisão espaçada' },
    { id: 'notif', icon: '🔔', title: 'Notificações diárias' },
    { id: 'accent', icon: '🗣️', title: 'Sotaque do áudio' },
    { id: 'voices', icon: '🎙️', title: 'Vozes e áudio' },
    { id: 'goal', icon: '🎯', title: 'Meta diária' },
    { id: 'speed', icon: '⏩', title: 'Velocidade e efeitos' },
    { id: 'account', icon: '☁️', title: 'Conta e backup' }
  ];
  let settingsSheetsReady = false;
  let openSettingsSheetId = null;

  function settingsGroupStatus(id) {
    const accentNames = { 'en-US': 'Inglês (EUA)', 'en-GB': 'Inglês (Reino Unido)', 'en-AU': 'Inglês (Austrália)', 'en-CA': 'Inglês (Canadá)' };
    switch (id) {
      case 'ranking':
        return state.rankingOptIn === false ? 'Desativado' : `Ativado • ⭐ ${Number(state.weeklyStars) || 0}`;
      case 'shield': {
        if (state.shieldEnabled === false) return 'Desativado';
        const shields = Number(state.streakShields) || 0;
        return shields > 0 ? `${shields} escudo ativo` : 'Usado nesta semana';
      }
      case 'medals': {
        const done = Object.values(state.completedLessons || {}).filter((v) => v >= 5).length;
        return `${done} de ${window.TOTAL_SCENARIOS} cenários dominados`;
      }
      case 'review':
        return state.spacedReviewEnabled === false ? 'Desativada' : 'Ativada • ciclo 3 → 7 → 15 → 30 dias';
      case 'notif': {
        if (state.notifEnabled === false) return 'Desativadas';
        const times = Array.isArray(state.notifTimes) ? state.notifTimes.filter(Boolean) : [];
        return times.length ? times.join(' e ') : 'Ativadas';
      }
      case 'accent':
        return accentNames[state.accent] || 'Inglês (EUA)';
      case 'voices':
        return `${state.voiceGender === 'male' ? 'Voz masculina' : 'Voz feminina'} • áudio neural ${state.dialogueAudioEnabled === false ? 'desligado' : 'ligado'}`;
      case 'goal':
        return `${Number(state.dailyGoal) || 15} min por dia`;
      case 'speed':
        return `${Number(state.rate) || 0.95}x • efeitos ${state.sfxEnabled === false ? 'silenciosos' : 'ligados'}`;
      case 'account':
        return window.AppCloud && window.AppCloud.getUser && window.AppCloud.getUser()
          ? 'Conectado à nuvem'
          : 'Backup, atualização e conta';
      default:
        return '';
    }
  }

  function renderSettingsDuoStatus() {
    const rankingStatus = document.getElementById('ranking-compact-status');
    if (rankingStatus) {
      rankingStatus.textContent = settingsGroupStatus('ranking');
      rankingStatus.classList.toggle('is-off', state.rankingOptIn === false);
    }
    const shieldStatus = document.getElementById('shield-compact-status');
    if (shieldStatus) {
      shieldStatus.textContent = settingsGroupStatus('shield');
      shieldStatus.classList.toggle('is-off', state.shieldEnabled === false);
    }
  }

  function renderSettingsButtons() {
    renderSettingsDuoStatus();
    const holder = document.getElementById('settings-buttons');
    if (!holder) return;
    holder.innerHTML = '';
    SETTINGS_GROUPS.filter((group) => !group.compact).forEach((group) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'settings-menu-btn';
      btn.dataset.settingsGroup = group.id;
      btn.innerHTML = `
        <span class="settings-menu-icon" aria-hidden="true">${group.icon}</span>
        <span class="settings-menu-main">
          <strong>${escapeHtml(group.title)}</strong>
          <span class="settings-menu-status">${escapeHtml(settingsGroupStatus(group.id))}</span>
        </span>
        <span class="settings-menu-arrow" aria-hidden="true">›</span>
      `;
      btn.addEventListener('click', () => openSettingsSheet(group.id));
      holder.appendChild(btn);
    });
  }

  // Move os cartões que já existiam para dentro de folhas (uma por assunto),
  // guardadas escondidas. Abrir um botão leva a folha para o balão grande.
  function setupSettingsSheets() {
    if (settingsSheetsReady) return;
    const view = document.getElementById('view-settings');
    const holder = document.getElementById('settings-sheets-holder');
    if (!view || !holder) return;

    const cards = Array.from(view.querySelectorAll(':scope > .card'));
    const byChildId = (id) => {
      const el = document.getElementById(id);
      return el ? el.closest('.card') : null;
    };
    const rankingCard = byChildId('select-ranking-optin');
    const shieldCard = byChildId('select-shield-enabled');
    const medalsCard = byChildId('medals-grid');
    const reviewCard = byChildId('select-review-enabled');
    const notifCard = byChildId('select-notif-enabled');
    const settingsCard = byChildId('select-accent');
    const cloudCard = document.getElementById('cloud-sync-card');
    const updateCard = byChildId('btn-force-update');
    const backupCard = byChildId('btn-copy-code');
    const dangerCard = byChildId('btn-reset-progress');

    const sheets = {};
    SETTINGS_GROUPS.forEach((group) => {
      const sheet = document.createElement('div');
      sheet.className = 'settings-sheet';
      sheet.dataset.sheet = group.id;
      holder.appendChild(sheet);
      sheets[group.id] = sheet;
    });

    if (rankingCard) sheets.ranking.appendChild(rankingCard);
    if (shieldCard) sheets.shield.appendChild(shieldCard);
    if (medalsCard) sheets.medals.appendChild(medalsCard);
    if (reviewCard) sheets.review.appendChild(reviewCard);
    if (notifCard) sheets.notif.appendChild(notifCard);

    if (settingsCard) {
      const itemOf = (id) => {
        const el = document.getElementById(id);
        return el ? el.closest('.setting-item') : null;
      };
      const wrapInCard = (nodes) => {
        const card = document.createElement('div');
        card.className = 'card settings-card';
        nodes.filter(Boolean).forEach((n) => card.appendChild(n));
        return card;
      };
      const accentItem = itemOf('select-accent');
      const accentCard = wrapInCard([accentItem]);
      const exampleBtn = document.createElement('button');
      exampleBtn.type = 'button';
      exampleBtn.className = 'btn-secondary';
      exampleBtn.style.width = '100%';
      exampleBtn.style.marginTop = '10px';
      exampleBtn.textContent = '🔊 Ouvir exemplo';
      exampleBtn.addEventListener('click', () => {
        window.AppSpeech.speak('Hello! This is how I sound. Nice to meet you!', { lang: state.accent || 'en-US' });
      });
      accentCard.appendChild(exampleBtn);
      sheets.accent.appendChild(accentCard);

      const voiceBox = settingsCard.querySelector('.voice-studio-box');
      sheets.voices.appendChild(wrapInCard([itemOf('select-voice-gender'), itemOf('select-dialogue-audio'), voiceBox]));
      sheets.goal.appendChild(wrapInCard([itemOf('select-goal')]));
      sheets.speed.appendChild(wrapInCard([itemOf('select-rate'), itemOf('select-sfx')]));
      settingsCard.remove();
    }

    [cloudCard, updateCard, backupCard, dangerCard].filter(Boolean)
      .forEach((card) => sheets.account.appendChild(card));

    // Botão Pronto no fim de cada balão.
    Object.values(sheets).forEach((sheet) => {
      const done = document.createElement('button');
      done.type = 'button';
      done.className = 'btn-green settings-sheet-done';
      done.textContent = 'Pronto';
      done.addEventListener('click', closeSettingsSheet);
      sheet.appendChild(done);
    });

    document.querySelectorAll('[data-settings-group="ranking"], [data-settings-group="shield"]')
      .forEach((btn) => btn.addEventListener('click', () => openSettingsSheet(btn.dataset.settingsGroup)));

    const closeBtn = document.getElementById('btn-close-settings-sheet');
    if (closeBtn) closeBtn.addEventListener('click', closeSettingsSheet);
    settingsSheetsReady = true;
    renderSettingsButtons();
  }

  function openSettingsSheet(id) {
    setupSettingsSheets();
    const modal = document.getElementById('settings-sheet-modal');
    const body = document.getElementById('settings-sheet-body');
    const holder = document.getElementById('settings-sheets-holder');
    const group = SETTINGS_GROUPS.find((g) => g.id === id);
    if (!modal || !body || !holder || !group) return;
    // Devolve a folha aberta anterior ao esconderijo.
    Array.from(body.children).forEach((child) => holder.appendChild(child));
    const sheet = holder.querySelector(`[data-sheet="${id}"]`);
    if (!sheet) return;
    body.appendChild(sheet);
    body.scrollTop = 0;
    const title = document.getElementById('settings-sheet-title');
    if (title) title.textContent = `${group.icon} ${group.title}`;
    openSettingsSheetId = id;
    renderSettings();
    modal.classList.remove('hidden');
  }

  function closeSettingsSheet() {
    const modal = document.getElementById('settings-sheet-modal');
    const body = document.getElementById('settings-sheet-body');
    const holder = document.getElementById('settings-sheets-holder');
    if (body && holder) Array.from(body.children).forEach((child) => holder.appendChild(child));
    if (modal) modal.classList.add('hidden');
    openSettingsSheetId = null;
    renderSettingsButtons();
  }

  function getDistractor(item) {
    if (item.distractor && item.distractor.trim()) return item.distractor;
    const candidates = allPhrases.filter((p) => p.pt !== item.pt);
    if (!candidates.length) return 'Outra opção';
    return candidates[Math.floor(Math.random() * candidates.length)].pt;
  }

  function getKeywordDistractor(kwItem, pool) {
    const others = pool.filter((k) => k.pt !== kwItem.pt);
    if (others.length) return others[Math.floor(Math.random() * others.length)].pt;
    return 'Outro significado';
  }

  function detectFalseFriend(enText) {
    if (!window.FALSE_FRIENDS) return null;
    const lower = (enText || '').toLowerCase();
    for (const ff of window.FALSE_FRIENDS) {
      const re = new RegExp('\\b' + ff.word + '\\b', 'i');
      if (re.test(lower)) return ff.warn;
    }
    return null;
  }

  function splitIntoChunks(sentence) {
    const words = sentence.trim().split(/\s+/);
    if (words.length <= 5) return words;
    const targetBlocks = words.length <= 8 ? 4 : 5;
    const chunks = [];
    const baseSize = Math.floor(words.length / targetBlocks);
    let rem = words.length % targetBlocks;
    let idx = 0;
    for (let i = 0; i < targetBlocks; i++) {
      const size = baseSize + (rem > 0 ? 1 : 0);
      rem--;
      chunks.push(words.slice(idx, idx + size).join(' '));
      idx += size;
    }
    return chunks;
  }

  function createFinalPracticeQueue(scenario) {
    const methods = isMicMuted()
      ? ['writing', 'blocks', 'listening']
      : ['shadowing', 'writing', 'blocks', 'listening'];
    const queue = [];
    const phrases = shuffle(scenario.phrases);

    phrases.forEach((phrase, idx) => {
      const method = methods[idx % methods.length];
      queue.push({ phrase, method, isReview: false, isRetry: false });
    });

    const matchCount = Math.max(1, Math.min(3, Math.floor(phrases.length / 4)));
    for (let m = 0; m < matchCount; m++) {
      const slice = shuffle(scenario.phrases).slice(0, Math.min(4, scenario.phrases.length));
      queue.push({ method: 'match', phrases: slice, isReview: false, isRetry: false });
    }

    if (phrases.length < 8) {
      shuffle(scenario.phrases).forEach((phrase) => {
        const prevEntry = queue.find((q) => q.phrase && q.phrase.en === phrase.en);
        const otherMethods = methods.filter((m) => !prevEntry || m !== prevEntry.method);
        const chosenMethod = otherMethods[Math.floor(Math.random() * otherMethods.length)];
        queue.push({ phrase, method: chosenMethod, isReview: false, isRetry: false });
      });
    }

    const completedIds = Object.keys(state.completedLessons)
      .map(Number)
      .filter((id) => id !== scenario.id);

    const prevScenarios = loadedScenarios.filter(
      (s) => s.id !== scenario.id && (completedIds.includes(s.id) || s.id < scenario.id)
    );

    if (prevScenarios.length > 0) {
      const reviewPool = [];
      prevScenarios.forEach((ps) => {
        ps.phrases.forEach((p) => reviewPool.push({ phrase: p, fromTitle: ps.title }));
      });
      shuffle(reviewPool)
        .slice(0, Math.min(3, reviewPool.length))
        .forEach((rev, i) => {
          queue.push({
            phrase: rev.phrase,
            method: methods[(i + 1) % methods.length],
            isReview: true,
            isRetry: false,
            reviewFrom: rev.fromTitle
          });
        });
    }

    if (Array.isArray(scenario.quiz) && scenario.quiz.length) {
      scenario.quiz.forEach((q) => {
        queue.push({ method: 'quiz', quiz: q, isReview: false, isRetry: false });
      });
    }

    return shuffle(queue);
  }

  /* ==================== TOP BAR & NAV ==================== */
  function renderTopBar() {
    const completedCount = Object.values(state.completedLessons).filter((v) => v >= 5).length;
    const pct = Math.round((completedCount / window.TOTAL_SCENARIOS) * 100);
    document.getElementById('mastery-pct').textContent = pct + '%';
    document.getElementById('streak-count').textContent = state.streak;
    const heroStreakEl = document.getElementById('hero-streak');
    if (heroStreakEl) heroStreakEl.textContent = state.streak;

    const shieldMini = document.getElementById('shield-mini');
    if (shieldMini) {
      if (state.shieldEnabled === false) {
        shieldMini.classList.add('hidden');
      } else {
        shieldMini.classList.remove('hidden');
        const shields = Number(state.streakShields) || 0;
        shieldMini.textContent = `🛡️${shields}`;
        shieldMini.classList.toggle('empty', shields <= 0);
      }
    }

    renderErrorNotebookBadges();
    syncWeeklyChallenge();
    const goal = Number(state.dailyGoal) || 15;
    const mins = Math.min(state.todayMinutes, goal);
    document.getElementById('goal-label').textContent = `${state.todayMinutes} / ${goal} min`;
    document.getElementById('goal-fill').style.width = `${Math.round((mins / goal) * 100)}%`;
  }

  function stopAllAudioModes() {
    window.AppSpeech.stop();
    playlistRunning = false;
    handsFreeRunning = false;
    clearTimeout(handsFreeTimer);
    const playBtn = document.getElementById('btn-playlist');
    const hfBtn = document.getElementById('btn-handsfree');
    const hfBanner = document.getElementById('handsfree-banner');
    if (playBtn) playBtn.textContent = '▶ EN';
    if (hfBtn) hfBtn.textContent = '🎧 Mãos Livres';
    if (hfBanner) hfBanner.classList.add('hidden');
  }

  /* v13.8: DUAS TELAS SEPARADAS.
     Tela 1 = tela principal nova (view-dashboard): do "Olá" até
     "Continue de onde parou". Tela 2 = sistema existente (view-home:
     trilha de cenários), com a rolagem funcionando como antes.
     Nada de tela principal empilhada acima da trilha na mesma rolagem:
     clicar num cartão/botão navega para a segunda tela, onde a pessoa
     parou; o menu "Início" e o botão "← Tela inicial" voltam para a
     tela principal. */
  function showView(view) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const el = document.getElementById('view-' + view);
    if (el) el.classList.add('active');
    // A trilha (view-home) faz parte da área "Início" do menu inferior.
    const navView = view === 'home' ? 'dashboard' : view;
    document.querySelectorAll('.nav-btn').forEach((b) =>
      b.classList.toggle('active', b.dataset.view === navView));
    if (view === 'practice') renderErrorsList();
    if (view === 'phrasebook') renderPhrasebook();
    if (view === 'guides') renderGuides();
    if (view === 'settings') renderSettings();
  }

  function enterDashboard() {
    closeHomeRankingBubble();
    // Cartões da tela principal sempre atualizados ao voltar.
    renderHomeAuthAndGreeting();
    renderDailyPhrase();
    renderDueReviewsBanner();
    renderHomeContinue();
    renderHomeNotifPrompt();
    syncWeeklyChallenge();
    renderErrorNotebookBadges();
    showView('dashboard');
    window.scrollTo(0, 0);
  }

  function enterTrail() {
    closeHomeRankingBubble();
    showView('home');
    // Leva a pessoa para onde ela parou na trilha (lição atual).
    // Dentro desta segunda tela a rolagem se movimenta normalmente,
    // como sempre foi — inclusive se ela estiver lá no final.
    requestAnimationFrame(() => {
      if (trailCurrentEl && document.contains(trailCurrentEl) && trailCurrentEl.scrollIntoView) {
        trailCurrentEl.scrollIntoView({ block: 'center' });
      } else {
        window.scrollTo(0, 0);
      }
    });
  }

  function bindNavigation() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopAllAudioModes();
        const view = btn.dataset.view;
        if (view === 'dashboard') {
          enterDashboard();
          return;
        }
        closeHomeRankingBubble();
        showView(view);
        window.scrollTo(0, 0);
      });
    });

    // Tela principal -> segunda tela (trilha de cenários)
    const scenariosBtn = document.getElementById('btn-home-scenarios');
    if (scenariosBtn) {
      scenariosBtn.addEventListener('click', () => {
        stopAllAudioModes();
        enterTrail();
      });
    }

    // Segunda tela -> volta para a tela principal
    const backBtn = document.getElementById('btn-back-dashboard');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        stopAllAudioModes();
        enterDashboard();
      });
    }
  }

  /* ==================== TAB 1: MÓDULOS, NÍVEIS E TRILHA ==================== */
  function bindModuleTabs() {
    const qwBtn = document.getElementById('btn-quick-workout');
    if (qwBtn) {
      qwBtn.addEventListener('click', startQuickWorkout);
    }
    const dueBtn = document.getElementById('btn-due-reviews');
    if (dueBtn) {
      dueBtn.addEventListener('click', () => {
        const due = getDueReviewScenarios();
        if (due.length) startSpacedReview(due[0]);
      });
    }
    const homeNotifBtn = document.getElementById('btn-home-notif-auth');
    if (homeNotifBtn) {
      homeNotifBtn.addEventListener('click', async () => {
        const res = await requestAndSyncNotifications(false);
        renderHomeNotifPrompt();
        if (res.ok) {
          sfxCoin();
          await fireDeviceNotification('🔔 Lembretes ativados no FalaFácil!', 'Você receberá avisos nos horários configurados.');
          showToast('✅ Notificações diárias autorizadas!');
        }
      });
    }
    const rankBtn = document.getElementById('btn-open-ranking');
    if (rankBtn) {
      rankBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleHomeRankingBubble();
      });
    }
    const homeRankClose = document.getElementById('btn-home-ranking-close');
    if (homeRankClose) {
      homeRankClose.addEventListener('click', closeHomeRankingBubble);
    }
    const homeRankRefresh = document.getElementById('btn-home-ranking-refresh');
    if (homeRankRefresh) {
      homeRankRefresh.addEventListener('click', () => loadHomeRankingBubble());
    }
    const homeRankFull = document.getElementById('btn-home-ranking-full');
    if (homeRankFull) {
      homeRankFull.addEventListener('click', () => {
        closeHomeRankingBubble();
        openRankingModal();
      });
    }
    document.addEventListener('click', (e) => {
      const bubble = document.getElementById('home-ranking-bubble');
      const btn = document.getElementById('btn-open-ranking');
      if (!bubble || bubble.classList.contains('hidden')) return;
      if (!bubble.contains(e.target) && (!btn || !btn.contains(e.target))) {
        closeHomeRankingBubble();
      }
    });
    const streakInfoBtn = document.getElementById('btn-streak-info');
    if (streakInfoBtn) {
      streakInfoBtn.addEventListener('click', () => {
        const shields = state.shieldEnabled === false ? 'Desativado' : `${Number(state.streakShields) || 0} ativo`;
        const nextM = window.AppStorage.getNextStreakMilestone(state.streak);
        const left = Math.max(1, nextM.days - (Number(state.streak) || 0));
        showToast(`🔥 ${state.streak}d • 🛡️ Escudo: ${shields} • Faltam ${left}d para +${nextM.stars}⭐`);
      });
    }
    document.querySelectorAll('.module-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const modId = pill.dataset.module;
        const mod = window.MODULES_META.find((m) => m.id === modId);
        if (!mod) return;
        currentModule = modId;
        if (!mod.levels.includes(currentLevel)) {
          currentLevel = mod.levels[0];
        }
        document.querySelectorAll('.module-pill').forEach((p) => p.classList.toggle('active', p.dataset.module === currentModule));
        renderTrail();
      });
    });
  }

  function renderHomeAuthAndGreeting() {
    const bubble = document.getElementById('home-auth-bubble');
    const greeting = document.getElementById('home-greeting');
    const isConfigured = window.AppCloud && window.AppCloud.isConfigured();
    const user = isConfigured ? window.AppCloud.getUser() : null;

    if (bubble) {
      if (isConfigured && !user && !authBubbleDismissed) {
        bubble.classList.remove('hidden');
      } else {
        bubble.classList.add('hidden');
      }
    }

    if (greeting) {
      const displayName = window.AppCloud ? window.AppCloud.getUserName(state) : (state.userName || '');
      if (displayName) {
        greeting.classList.remove('hidden');
        greeting.innerHTML = `
          <span>👋 Olá, ${displayName}!</span>
          ${user ? '<span class="home-greeting-cloud">☁️ Salvo na nuvem</span>' : ''}
        `;
      } else if (user) {
        greeting.classList.remove('hidden');
        greeting.innerHTML = `
          <span>👋 Olá!</span>
          <span class="home-greeting-cloud">☁️ Salvo na nuvem</span>
        `;
      } else {
        // Primeira entrada: o balão de cadastro sai daqui, do lugar do nome.
        const authVisible = bubble && !bubble.classList.contains('hidden');
        greeting.classList.remove('hidden');
        greeting.innerHTML = authVisible
          ? '<span>👋 Olá! Qual é o seu nome?</span>'
          : '<span>👋 Olá!</span>';
      }
    }
  }

  function bindHomeAuthBubble() {
    const tabs = document.querySelectorAll('.home-auth-tab');
    const nameInput = document.getElementById('home-auth-name');
    const emailInput = document.getElementById('home-auth-email');
    const passInput = document.getElementById('home-auth-password');
    const submitBtn = document.getElementById('btn-home-auth-submit');
    const skipBtn = document.getElementById('btn-home-auth-skip');
    const msgEl = document.getElementById('home-auth-msg');

    function updateModeUI() {
      tabs.forEach((t) => t.classList.toggle('active', t.dataset.authMode === homeAuthMode));
      if (nameInput) nameInput.classList.toggle('hidden', homeAuthMode !== 'signup');
      if (passInput) {
        passInput.placeholder = homeAuthMode === 'signup'
          ? 'Crie uma senha (mín. 6 caracteres)...'
          : 'Sua senha...';
      }
      if (submitBtn) {
        submitBtn.textContent = homeAuthMode === 'signup'
          ? 'Criar conta e salvar'
          : 'Entrar na minha conta';
      }
      if (msgEl) msgEl.textContent = '';
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        homeAuthMode = tab.dataset.authMode;
        updateModeUI();
      });
    });

    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        authBubbleDismissed = true;
        renderHomeAuthAndGreeting();
        scheduleRankingPeek();
      });
    }

    async function submitHomeAuth() {
      const name = nameInput ? (nameInput.value || '').trim() : '';
      const email = emailInput ? (emailInput.value || '').trim() : '';
      const pass = passInput ? (passInput.value || '') : '';

      if (homeAuthMode === 'signup' && !name) {
        msgEl.style.color = '#fca5a5';
        msgEl.textContent = 'Digite seu nome para aparecer no aplicativo.';
        return;
      }
      if (!email || pass.length < 6) {
        msgEl.style.color = '#fca5a5';
        msgEl.textContent = 'Informe um e-mail válido e senha de pelo menos 6 caracteres.';
        return;
      }

      submitBtn.disabled = true;
      msgEl.style.color = '#fde68a';
      msgEl.textContent = homeAuthMode === 'signup' ? 'Criando sua conta...' : 'Entrando...';

      try {
        if (homeAuthMode === 'signup') {
          await window.AppCloud.signUp(email, pass, name);
          state.userName = name;
        } else {
          await window.AppCloud.signIn(email, pass);
        }

        if (passInput) passInput.value = '';
        msgEl.textContent = 'Sincronizando seu progresso...';
        state = await window.AppCloud.syncNow(state);
        const resolvedName = window.AppCloud.getUserName(state);
        if (resolvedName) state.userName = resolvedName;
        window.AppStorage.save(state, true);

        sfxShower();
        showToast(state.userName ? `🎉 Bem-vindo(a), ${state.userName}!` : '✅ Conta conectada na nuvem!');
        renderTopBar();
        renderTrail();
        renderSettings();
        scheduleRankingPeek();
      } catch (err) {
        msgEl.style.color = '#fca5a5';
        msgEl.textContent = '❌ ' + (err.message || 'Erro ao conectar.');
      } finally {
        submitBtn.disabled = false;
      }
    }

    if (submitBtn) submitBtn.addEventListener('click', submitHomeAuth);
    if (passInput) {
      passInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submitHomeAuth();
      });
    }
    updateModeUI();
  }

  function renderLevelTabs() {
    const mod = window.MODULES_META.find((m) => m.id === currentModule) || window.MODULES_META[0];
    const container = document.getElementById('level-tabs');
    container.innerHTML = '';

    mod.levels.forEach((lvl) => {
      const unlocked = isLevelUnlocked(lvl);
      const btn = document.createElement('button');
      btn.className = 'level-pill' + (lvl === currentLevel ? ' active' : '') + (!unlocked ? ' locked' : '');
      btn.textContent = unlocked ? `Nível ${lvl}` : `🔒 Nível ${lvl}`;
      btn.addEventListener('click', () => {
        if (!unlocked) {
          showToast(`Conclua o 🏆 Checkpoint do Nível ${lvl - 1} para liberar o Nível ${lvl}!`);
          return;
        }
        currentLevel = lvl;
        renderTrail();
      });
      container.appendChild(btn);
    });
  }

  function renderTrail() {
    // v13.7: guarda onde a pessoa está rolando; re-renderizar não pode
    // puxar a tela para cima (o innerHTML='' da trilha colapsa a altura
    // por um instante e o navegador cortava a posição de rolagem).
    const scrollYBefore = window.scrollY || 0;
    const restoreScroll = () => {
      // Só dentro da segunda tela (trilha). Re-renderizar a trilha com a
      // tela principal aberta não pode mover a tela principal.
      const trailView = document.getElementById('view-home');
      if (!trailView || !trailView.classList.contains('active')) return;
      if (scrollYBefore > 0 && Math.abs((window.scrollY || 0) - scrollYBefore) > 1) {
        window.scrollTo(0, scrollYBefore);
      }
    };
    renderHomeAuthAndGreeting();
    renderDailyPhrase();
    renderDueReviewsBanner();
    renderHomeContinue();
    renderHomeNotifPrompt();
    renderLevelTabs();
    document.getElementById('level-subtitle').textContent = window.LEVELS_META[currentLevel];
    const container = document.getElementById('trail-container');
    container.innerHTML = '';
    container.classList.remove('has-bubbles');

    const offlineBar = document.getElementById('level-offline-bar');
    const levelUnlocked = isLevelUnlocked(currentLevel);

    if (!levelUnlocked) {
      offlineBar.innerHTML = '';
      const lockCard = document.createElement('div');
      lockCard.className = 'download-level-card';
      lockCard.style.borderColor = 'var(--border)';
      lockCard.innerHTML = `
        <div style="font-size:2.6rem;margin-bottom:10px;">🔒</div>
        <h3 style="margin-bottom:6px;">Nível ${currentLevel} Bloqueado</h3>
        <p class="muted">Conclua o <strong>🏆 Checkpoint do Nível ${currentLevel - 1}</strong> (com 75%+) para desbloquear este nível.</p>
      `;
      container.appendChild(lockCard);
      restoreScroll();
      return;
    }

    const isDownloaded = window.AppStorage.isLevelDownloaded(currentLevel);
    if (!isDownloaded) {
      offlineBar.innerHTML = '';
      const dlCard = document.createElement('div');
      dlCard.className = 'download-level-card';
      dlCard.innerHTML = `
        <div style="font-size:2.6rem;margin-bottom:10px;">⬇️</div>
        <h3 style="margin-bottom:6px;">Nível ${currentLevel} pronto para baixar</h3>
        <p class="muted" style="margin-bottom:16px;">Baixe apenas este nível (~25 KB) para estudar todas as lições offline.</p>
        <button class="btn-primary" id="btn-dl-current-level" style="width:100%;">⬇️ Baixar Nível ${currentLevel} Offline</button>
      `;
      dlCard.querySelector('#btn-dl-current-level').addEventListener('click', async (e) => {
        e.target.disabled = true;
        e.target.textContent = 'Baixando...';
        const ok = await downloadLevel(currentLevel, false);
        if (!ok) {
          e.target.disabled = false;
          e.target.textContent = `⬇️ Tentar baixar Nível ${currentLevel}`;
        }
      });
      container.appendChild(dlCard);
      restoreScroll();
      return;
    }

    offlineBar.innerHTML = `<span class="offline-pill-ok">✅ Nível ${currentLevel} salvo offline</span>`;
    container.classList.add('has-bubbles');

    const items = loadedScenarios.filter((s) => s.level === currentLevel);
    let activeBubbleEl = null;
    trailCurrentEl = null;
    let completedInLevel = 0;

    items.forEach((s, idx) => {
      const stars = Math.min(5, state.completedLessons[s.id] || 0);
      const unlocked = isScenarioUnlocked(s.id);
      const isCompleted = stars >= 5;
      const isInProgress = unlocked && stars > 0 && stars < 5;
      const isCurrent = unlocked && !isCompleted;
      if (isCompleted) completedInLevel++;

      const sideClass = idx % 2 === 0 ? 'bubble-left' : 'bubble-right';
      const stateClass = !unlocked ? 'locked' : isCompleted ? 'completed' : 'current';

      const card = document.createElement('div');
      card.className = `lesson-bubble-card ${sideClass} ${stateClass}`;

      let starsHtml = '';
      for (let i = 1; i <= 5; i++) {
        starsHtml += `<span class="${i <= stars ? '' : 'star-off'}">⭐</span>`;
      }

      let actionsHtml = '';
      if (!unlocked) {
        actionsHtml = `<button class="btn-bubble-locked">🔒 Bloqueado</button>`;
      } else if (isCompleted) {
        const isDue = window.AppStorage.isScenarioDueForReview(state, s.id);
        actionsHtml = `
          <button class="btn-bubble-repeat">Repetir</button>
          <button class="btn-bubble-practice" data-review-mode="${isDue ? '1' : '0'}" title="${isDue ? 'Fazer revisão espaçada de 1 min' : 'Ir direto para o Exercício Final'}">${isDue ? '🔄 Revisar' : '⚡ Prática'}</button>
        `;
      } else if (isInProgress) {
        const nextPhase = stars + 1;
        actionsHtml = `
          <button class="btn-bubble-start" data-resume-step="${nextPhase}">Continuar (${nextPhase}/5)</button>
          <button class="btn-bubble-restart" title="Recomeçar da Fase 1">↺</button>
        `;
      } else {
        actionsHtml = `
          <button class="btn-bubble-start" data-resume-step="1">Começar</button>
          ${state.unlockAll ? '<button class="btn-bubble-practice" style="flex:0 0 auto;padding:10px 14px;" title="Ir direto para o Exercício Final">⚡</button>' : ''}
        `;
      }

      const revEnabled = state.spacedReviewEnabled !== false;
      const reviewDue = isCompleted && revEnabled && window.AppStorage.isScenarioDueForReview(state, s.id);
      const reviewMastered = isCompleted && revEnabled && window.AppStorage.isScenarioMastered(state, s.id);
      const daysUntil = isCompleted && revEnabled && !reviewDue && !reviewMastered
        ? window.AppStorage.getDaysUntilReview(state, s.id)
        : null;
      const reviewBadgeHtml = reviewDue
        ? '<span class="review-due-badge">🔄 Revisar hoje</span>'
        : reviewMastered
          ? '<span class="review-mastered-badge">🧠 Fixado</span>'
          : (daysUntil !== null ? `<span class="review-soon-badge">🧠 Revisão em ${daysUntil}d</span>` : '');

      card.innerHTML = `
        <div class="bubble-meta">
          ${!unlocked ? '<span>🔒</span>' : ''}
          <span>Cenário ${s.id} • ${s.phrases.length} frases</span>
          ${reviewBadgeHtml}
        </div>
        <div class="bubble-title-row">
          ${unlocked ? `<span class="bubble-emoji">${s.emoji}</span>` : ''}
          <h3 class="bubble-title">${s.title}</h3>
        </div>
        ${unlocked ? `<div class="bubble-stars">${starsHtml}</div>` : ''}
        <div class="bubble-actions">${actionsHtml}</div>
      `;

      if (unlocked) {
        const startBtn = card.querySelector('.btn-bubble-start');
        if (startBtn) {
          const targetStep = Number(startBtn.dataset.resumeStep) || 1;
          startBtn.addEventListener('click', () => startLesson(s, targetStep));
        }
        const repeatBtn = card.querySelector('.btn-bubble-repeat');
        if (repeatBtn) repeatBtn.addEventListener('click', () => startLesson(s, 1));
        const restartBtn = card.querySelector('.btn-bubble-restart');
        if (restartBtn) restartBtn.addEventListener('click', () => startLesson(s, 1));
        const quickBtn = card.querySelector('.btn-bubble-practice');
        if (quickBtn) {
          quickBtn.addEventListener('click', () => {
            if (quickBtn.dataset.reviewMode === '1') startSpacedReview(s);
            else startLesson(s, 5);
          });
        }
        if (isCurrent && !activeBubbleEl) activeBubbleEl = card;
      } else {
        card.querySelector('.btn-bubble-locked').addEventListener('click', () => {
          showToast(`Conclua as 5 fases do Cenário ${s.id - 1} para desbloquear!`);
        });
      }
      container.appendChild(card);
    });

    // v13.8: renderTrail() NÃO rola a tela sozinho (abrir o app, sincronizar
    // a nuvem, baixar nível). A rolagem até onde a pessoa parou acontece só
    // ao ENTRAR na segunda tela (enterTrail), por clique dela. Dentro da
    // trilha, a rolagem se movimenta normalmente, como antes.
    trailCurrentEl = activeBubbleEl;

    // CARD DE CHECKPOINT AO FINAL DO NÍVEL
    const cpUnlocked = isCheckpointUnlocked(currentLevel);
    const cpScore = (state.completedCheckpoints && state.completedCheckpoints[currentLevel]) || 0;
    const medal = window.MEDALS_META[currentLevel];

    const cpCard = document.createElement('div');
    cpCard.className = 'checkpoint-card' + (cpScore >= 75 ? ' completed' : '') + (!cpUnlocked ? ' locked' : '');
    cpCard.innerHTML = `
      <div style="font-size:2.4rem;margin-bottom:6px;">${cpUnlocked ? medal.icon : '🔒'}</div>
      <span class="lesson-num">Desafio Final do Nível ${currentLevel}</span>
      <h3 style="margin:6px 0;">🏆 Checkpoint: ${medal.name}</h3>
      <p class="muted" style="margin-bottom:14px;">
        ${cpScore >= 75 ? `Concluído com ${cpScore}% de acerto!` : 'Acerte 75%+ no teste do nível para ganhar a medalha e liberar o próximo nível.'}
      </p>
      <button class="${cpUnlocked ? 'btn-start-circle' : 'btn-locked-circle'}" id="btn-start-cp">
        ${cpUnlocked ? (cpScore >= 75 ? 'Refazer Checkpoint' : 'Iniciar Checkpoint') : '🔒 Conclua as lições do nível'}
      </button>
    `;
    cpCard.querySelector('#btn-start-cp').addEventListener('click', () => {
      if (!cpUnlocked) {
        showToast(`Conclua todas as lições do Nível ${currentLevel} primeiro!`);
        return;
      }
      startCheckpoint(currentLevel);
    });
    container.appendChild(cpCard);
    restoreScroll();
  }

  /* ==================== MOTOR DA LIÇÃO (5 ETAPAS) + CHECKPOINT ==================== */
  function updateLessonVoiceButton() {
    const btn = document.getElementById('btn-lesson-voice');
    if (btn) btn.textContent = state.voiceGender === 'male' ? '👨' : '👩';
  }

  function bindLessonModal() {
    document.getElementById('btn-close-lesson').addEventListener('click', () => {
      window.AppSpeech.stop();
      document.getElementById('lesson-modal').classList.add('hidden');
      lesson = null;
    });

    document.getElementById('btn-lesson-voice').addEventListener('click', () => {
      state.voiceGender = state.voiceGender === 'male' ? 'female' : 'male';
      window.AppStorage.save(state);
      updateLessonVoiceButton();
      const sel = document.getElementById('select-voice-gender');
      if (sel) sel.value = state.voiceGender;
      showToast(state.voiceGender === 'male' ? '👨 Voz masculina ativada' : '👩 Voz feminina ativada');
    });
  }

  function startLesson(scenario, initialStep = 1) {
    const keywordQueue = (scenario.keywords || []).map((k) => ({ ...k, isRetry: false }));
    const vocabQueue = scenario.phrases.map((p) => ({ ...p, isRetry: false }));
    const builderQueue = scenario.builder.map((b) => ({ ...b, isRetry: false }));
    const dialogueQueue = scenario.dialogue.map((d) => ({ ...d, isRetry: false }));
    const practiceQueue = createFinalPracticeQueue(scenario);

    let startStep = initialStep;
    if (startStep === 1 && !keywordQueue.length) startStep = 2;

    lesson = {
      mode: 'lesson',
      scenario,
      keywordQueue,
      vocabQueue,
      builderQueue,
      dialogueQueue,
      practiceQueue,
      step: startStep, // 1=Palavras-Chave, 2=Frases, 3=Moldes, 4=Diálogo, 5=Prática Final
      subIndex: 0,
      errors: 0,
      totalChecks: 0,
      builtChunks: [],
      chatHistory: []
    };
    updateLessonVoiceButton();
    document.getElementById('lesson-modal').classList.remove('hidden');
    renderLessonStep();
  }

  function startCheckpoint(levelNum) {
    const lvlScenarios = loadedScenarios.filter((s) => s.level === levelNum);
    const pool = [];
    lvlScenarios.forEach((s) => {
      s.phrases.forEach((p) => pool.push({ ...p, category: s.category, level: s.level }));
    });
    const selected = shuffle(pool).slice(0, Math.min(10, pool.length));
    const methods = ['listening', 'writing', 'blocks'];
    const queue = selected.map((phrase, idx) => ({
      phrase,
      method: methods[idx % methods.length],
      isReview: false,
      isRetry: false
    }));

    lesson = {
      mode: 'checkpoint',
      levelNum,
      practiceQueue: queue,
      subIndex: 0,
      errors: 0,
      totalChecks: 0,
      builtChunks: []
    };
    updateLessonVoiceButton();
    document.getElementById('lesson-modal').classList.remove('hidden');
    renderCheckpointStep();
  }


  function startQuickWorkout() {
    if (allPhrases.length < 3) {
      showToast('Baixe o Nível 1 primeiro para iniciar o Treino de 5 minutos!');
      return;
    }
    // v13.6: treino de 5 minutos — 10 exercícios misturando ouvir, falar, escrever e montar.
    // Frases de erros frequentes entram primeiro, para o treino atacar o ponto fraco.
    const errorSet = new Set((state.frequentErrors || []).map((e) => e.en));
    const priority = shuffle(allPhrases.filter((p) => errorSet.has(p.en)));
    const rest = shuffle(allPhrases.filter((p) => !errorSet.has(p.en)));
    const selected = [...priority, ...rest].slice(0, Math.min(10, allPhrases.length));
    const methods = ['listening', 'shadowing', 'writing', 'blocks'];
    const queue = selected.map((phrase, idx) => ({
      phrase,
      method: methods[idx % methods.length],
      isReview: false,
      isRetry: false
    }));

    lesson = {
      mode: 'quick',
      levelNum: currentLevel,
      practiceQueue: queue,
      subIndex: 0,
      errors: 0,
      totalChecks: 0,
      builtChunks: []
    };
    updateLessonVoiceButton();
    document.getElementById('lesson-modal').classList.remove('hidden');
    renderQuickWorkoutStep();
  }

  function renderQuickWorkoutStep() {
    const total = lesson.practiceQueue.length;
    const pct = Math.round((lesson.subIndex / total) * 100);
    document.getElementById('lesson-progress-fill').style.width = pct + '%';
    document.getElementById('lesson-step-label').textContent = `Treino ${lesson.subIndex + 1}/${total}`;

    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = '';
    footer.innerHTML = '';
    renderPracticeTask(body, footer, 'quick');
  }

  function finishQuickWorkout() {
    const accuracy = lesson.totalChecks > 0 ? Math.round((1 - lesson.errors / lesson.totalChecks) * 100) : 100;
    state = window.AppStorage.recordStudy(state, 5);
    notifyStreakBonusIfAny();
    sfxShower();
    document.getElementById('lesson-progress-fill').style.width = '100%';
    document.getElementById('lesson-step-label').textContent = 'Concluído!';

    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = `
      <div class="complete-screen">
        <div style="font-size:3.6rem;">⚡</div>
        <h2 style="margin-top:10px;">Treino de 5 minutos concluído!</h2>
        <p class="muted" style="margin-top:8px;">Precisão: <strong>${accuracy}%</strong> • +5 min na sua meta diária!</p>
        <p style="margin-top:10px;font-size:0.92rem;">🔥 Sua ofensiva está garantida hoje!</p>
      </div>
    `;
    footer.innerHTML = `<button class="btn-green" id="btn-qw-close">Voltar à Trilha</button>`;
    document.getElementById('btn-qw-close').addEventListener('click', () => {
      document.getElementById('lesson-modal').classList.add('hidden');
      lesson = null;
      renderTopBar();
      renderTrail();
      renderSettings();
      enterTrail();
    });
  }


  // ==================== REVISÃO ESPAÇADA (1 MIN • 5 QUESTÕES) ====================
  function startSpacedReview(scenario) {
    if (!scenario || !scenario.phrases || !scenario.phrases.length) return;
    const errorSet = new Set((state.frequentErrors || []).map((e) => e.en));
    const priority = scenario.phrases.filter((p) => errorSet.has(p.en));
    const rest = shuffle(scenario.phrases.filter((p) => !errorSet.has(p.en)));
    const selected = [...shuffle(priority), ...rest].slice(0, Math.min(5, scenario.phrases.length));
    const methods = ['listening', 'blocks', 'writing'];
    const queue = selected.map((phrase, idx) => ({
      phrase,
      method: methods[idx % methods.length],
      isReview: true,
      isRetry: false,
      reviewFrom: scenario.title
    }));

    lesson = {
      mode: 'review',
      scenario,
      levelNum: scenario.level,
      practiceQueue: queue,
      subIndex: 0,
      errors: 0,
      totalChecks: 0,
      builtChunks: []
    };
    updateLessonVoiceButton();
    document.getElementById('lesson-modal').classList.remove('hidden');
    renderSpacedReviewStep();
  }

  function renderSpacedReviewStep() {
    const total = lesson.practiceQueue.length;
    const pct = Math.round((lesson.subIndex / total) * 100);
    document.getElementById('lesson-progress-fill').style.width = pct + '%';
    document.getElementById('lesson-step-label').textContent = `Revisão ${lesson.subIndex + 1}/${total}`;

    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = '';
    footer.innerHTML = '';
    renderPracticeTask(body, footer, 'review');
  }

  function finishSpacedReview() {
    const accuracy = lesson.totalChecks > 0 ? Math.round((1 - lesson.errors / lesson.totalChecks) * 100) : 100;
    const passed = accuracy >= 80;
    const scen = lesson.scenario;
    const res = window.AppStorage.updateScenarioReviewResult(state, scen.id, passed);
    if (passed) {
      window.AppStorage.addWeeklyStars(state, 1);
      sfxShower();
    }
    state = window.AppStorage.recordStudy(state, 2);
    notifyStreakBonusIfAny();

    document.getElementById('lesson-progress-fill').style.width = '100%';
    document.getElementById('lesson-step-label').textContent = passed ? 'Revisado! 🧠' : 'Reforço';

    const nextText = res.mastered
      ? '🧠 Memória de longo prazo consolidada! Cenário marcado como Fixado.'
      : passed
        ? `📅 Próxima revisão agendada para daqui a <strong>${res.nextDays} dias</strong>.`
        : `🔁 Precisão abaixo de 80% — manteremos a revisão para daqui a <strong>${res.nextDays} dias</strong> (suas 5 estrelas continuam intactas!).`;

    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = `
      <div class="complete-screen">
        <div class="phase-big-star">${res.mastered ? '🧠' : passed ? '⭐' : '💪'}</div>
        <h2 style="margin-top:8px;">${passed ? 'Revisão Concluída!' : 'Continue Praticando!'}</h2>
        <p class="muted" style="margin-top:6px;">${scen.emoji} ${scen.title} • Precisão: <strong>${accuracy}%</strong></p>
        <p style="margin-top:12px;font-size:0.92rem;">${nextText}</p>
        ${passed ? '<div class="phase-saved-pill">+1 ⭐ no Ranking Semanal • +2 min na meta</div>' : ''}
      </div>
    `;
    footer.innerHTML = `<button class="btn-green" id="btn-rev-close">Voltar à Trilha</button>`;
    document.getElementById('btn-rev-close').addEventListener('click', () => {
      document.getElementById('lesson-modal').classList.add('hidden');
      lesson = null;
      renderTopBar();
      renderTrail();
      renderSettings();
      enterTrail();
    });
  }

  function renderCheckpointStep() {
    const total = lesson.practiceQueue.length;
    const pct = Math.round((lesson.subIndex / total) * 100);
    document.getElementById('lesson-progress-fill').style.width = pct + '%';
    document.getElementById('lesson-step-label').textContent = `Checkpoint ${lesson.subIndex + 1}/${total}`;

    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = '';
    footer.innerHTML = '';

    renderPracticeTask(body, footer, true);
  }

  function finishCheckpoint() {
    const accuracy = lesson.totalChecks > 0 ? Math.round((1 - lesson.errors / lesson.totalChecks) * 100) : 100;
    const passed = accuracy >= 75;
    const lvl = lesson.levelNum;
    const medal = window.MEDALS_META[lvl];

    if (passed) {
      sfxJackpot();
      if (!state.completedCheckpoints) state.completedCheckpoints = {};
      state.completedCheckpoints[lvl] = Math.max(state.completedCheckpoints[lvl] || 0, accuracy);
      window.AppStorage.addWeeklyStars(state, 2);
      state = window.AppStorage.recordStudy(state, 5);
      notifyStreakBonusIfAny();
      const nextLvl = lvl + 1;
      if (nextLvl <= window.TOTAL_LEVELS && !window.AppStorage.isLevelDownloaded(nextLvl)) {
        downloadLevel(nextLvl, false);
      }
    }

    document.getElementById('lesson-progress-fill').style.width = '100%';
    document.getElementById('lesson-step-label').textContent = passed ? 'Aprovado!' : 'Tente de novo';

    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = `
      <div class="complete-screen">
        <div style="font-size:3.8rem;">${passed ? medal.icon : '💪'}</div>
        <h2 style="margin-top:10px;">${passed ? `Medalha ${medal.name} Desbloqueada!` : 'Quase lá!'}</h2>
        <p class="muted" style="margin-top:8px;">Sua pontuação no Checkpoint do Nível ${lvl}: <strong>${accuracy}%</strong> (meta: 75%)</p>
        <p style="margin-top:10px;font-size:0.92rem;">
          ${passed ? (lvl < window.TOTAL_LEVELS ? `🎉 O Nível ${lvl + 1} foi desbloqueado!` : '🎉 Você concluiu todos os níveis disponíveis!') : 'Revise as frases do nível e tente o Checkpoint novamente.'}
        </p>
      </div>
    `;
    const allowShare = passed && state.shareCardEnabled !== false;
    footer.innerHTML = allowShare
      ? `<div class="complete-actions">
           <button class="btn-primary" id="btn-cp-share" style="width:100%;">📲 Compartilhar Conquista</button>
           <button class="btn-green" id="btn-cp-close">Voltar à Trilha</button>
         </div>`
      : `<button class="btn-green" id="btn-cp-close">Voltar à Trilha</button>`;

    const shareBtn = document.getElementById('btn-cp-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        openAchievementShareCard({
          medalIcon: medal.icon,
          badgeLabel: 'CHECKPOINT DESBLOQUEADO!',
          headline: `Medalha ${medal.name}`,
          subtitle: `Nível ${lvl} — ${window.LEVELS_META[lvl] || ''}`,
          stat1Label: 'PRECISÃO',
          stat1Value: `${accuracy}%`,
          levelNum: lvl,
          streak: state.streak,
          totalStars: window.AppStorage.getTotalStars(state),
          userName: window.AppCloud ? window.AppCloud.getUserName(state) : state.userName,
          shareText: `🏆 Desbloqueei a medalha ${medal.name} (Nível ${lvl}) com ${accuracy}% de acerto no FalaFácil! 🔥`
        });
      });
    }

    document.getElementById('btn-cp-close').addEventListener('click', () => {
      document.getElementById('lesson-modal').classList.add('hidden');
      lesson = null;
      renderTopBar();
      renderTrail();
      renderSettings();
      enterTrail();
    });
  }

  function updateLessonProgress() {
    const base = (lesson.step - 1) * 20;
    let subPct = 0;
    if (lesson.step === 1) subPct = (lesson.subIndex / Math.max(1, lesson.keywordQueue.length)) * 20;
    if (lesson.step === 2) subPct = (lesson.subIndex / lesson.vocabQueue.length) * 20;
    if (lesson.step === 3) subPct = (lesson.subIndex / lesson.builderQueue.length) * 20;
    if (lesson.step === 4) subPct = (lesson.subIndex / lesson.dialogueQueue.length) * 20;
    if (lesson.step === 5) subPct = (lesson.subIndex / lesson.practiceQueue.length) * 20;

    document.getElementById('lesson-progress-fill').style.width = Math.min(100, Math.round(base + subPct)) + '%';
    document.getElementById('lesson-step-label').textContent = `Etapa ${lesson.step}/5`;
  }

  function renderLessonStep() {
    updateLessonProgress();
    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = '';
    footer.innerHTML = '';

    if (lesson.step === 1) renderStepKeywords(body, footer);
    else if (lesson.step === 2) renderStepVocab(body, footer);
    else if (lesson.step === 3) renderStepBuilder(body, footer);
    else if (lesson.step === 4) renderStepDialogue(body, footer);
    else if (lesson.step === 5) renderPracticeTask(body, footer, false);
  }

  // Salva progresso ao concluir cada fase (1 a 4), toca cascata de moedas e exibe +1 estrela
  function completePhase(completedStep) {
    const scen = lesson.scenario;
    const prevTotalStars = window.AppStorage.getTotalStars(state);
    const prevStars = state.completedLessons[scen.id] || 0;
    const newStars = Math.min(5, Math.max(prevStars, completedStep));
    const gained = Math.max(0, newStars - prevStars);
    state.completedLessons[scen.id] = newStars;
    if (gained > 0) window.AppStorage.addWeeklyStars(state, gained);
    state = window.AppStorage.recordStudy(state, 1);
    notifyStreakBonusIfAny();
    checkNewGuideUnlocks(prevTotalStars);

    renderTopBar();
    renderTrail();
    renderSettings();
    updateGuidesNavBadge();

    window.AppSpeech.stop();
    sfxShower();

    const pct = Math.min(100, completedStep * 20);
    document.getElementById('lesson-progress-fill').style.width = pct + '%';
    document.getElementById('lesson-step-label').textContent = `Fase ${completedStep}/5 ⭐`;

    const info = PHASE_INFO[completedStep] || { emoji: '⭐', title: `Fase ${completedStep}` };
    const nextStep = completedStep + 1;
    const nextInfo = PHASE_INFO[nextStep] || { emoji: '➡️', title: `Fase ${nextStep}` };

    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      const cls = i === completedStep ? 'star-new' : i <= newStars ? '' : 'star-off';
      starsHtml += `<span class="${cls}">⭐</span>`;
    }

    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    body.innerHTML = `
      <div class="phase-complete-screen">
        <div class="phase-big-star">⭐</div>
        <span class="method-badge">${info.emoji} Fase ${completedStep} de 5 concluída!</span>
        <h2 style="margin-top:6px;">${info.title}</h2>
        <div class="phase-stars-row">${starsHtml}</div>
        <p style="font-size:0.98rem;font-weight:800;color:var(--yellow);">+1 Estrela conquistada!</p>
        <div class="phase-saved-pill">✅ Progresso salvo automaticamente (${newStars}/5 ⭐)</div>
        <p class="muted" style="margin-top:14px;">Próxima etapa: <strong>${nextInfo.emoji} ${nextInfo.title}</strong></p>
      </div>
    `;
    footer.innerHTML = `
      <div class="complete-actions">
        <button class="btn-green" id="btn-go-next-phase">Continuar para Fase ${nextStep}/5 →</button>
        <button class="btn-secondary" id="btn-pause-to-trail">Voltar à Trilha (já está salvo)</button>
      </div>
    `;

    document.getElementById('btn-go-next-phase').addEventListener('click', () => {
      lesson.step = nextStep;
      lesson.subIndex = 0;
      if (nextStep === 4) lesson.chatHistory = [];
      renderLessonStep();
    });

    document.getElementById('btn-pause-to-trail').addEventListener('click', () => {
      window.AppSpeech.stop();
      document.getElementById('lesson-modal').classList.add('hidden');
      lesson = null;
      renderTopBar();
      renderTrail();
      renderSettings();
      enterTrail();
    });
  }

  // ETAPA 1: Aquecimento de Palavras-Chave (Novo!)
  function renderStepKeywords(body, footer) {
    const item = lesson.keywordQueue[lesson.subIndex];
    const options = shuffle([
      { text: item.pt, correct: true },
      { text: getKeywordDistractor(item, lesson.scenario.keywords || []), correct: false }
    ]);
    const retryBadge = item.isRetry
      ? `<div class="tag" style="background:rgba(239,68,68,0.18);color:#fca5a5;margin-bottom:8px;">🔁 Refazendo palavra</div>`
      : '';

    body.innerHTML = `
      <span class="method-badge">🔑 Palavra-Chave ${lesson.subIndex + 1} de ${lesson.keywordQueue.length}</span>
      ${retryBadge}
      <h2 class="lesson-prompt-title">Aprenda esta palavra antes das frases</h2>
      <div class="visual-card">
        <div class="visual-emoji">${item.emoji}</div>
        <div class="visual-phrase-row">
          <button class="icon-btn" id="btn-play-kw">🔊</button>
          <span class="visual-phrase">${item.en}</span>
        </div>
        ${item.note ? `<div class="muted" style="font-size:0.8rem;margin-top:6px;">${item.note}</div>` : ''}
        ${getPronunciationHints(item.en)}
      </div>
      ${lesson.subIndex === 0 && lesson.scenario.proTip ? `<div class="pron-pill-box" style="margin-bottom:12px;">💡 <strong>Dica Pro:</strong> ${lesson.scenario.proTip}</div>` : ''}
      <div class="options-grid" id="kw-options"></div>
    `;

    const kwSpeakText = item.speak || item.en;
    window.AppSpeech.speak(kwSpeakText);
    document.getElementById('btn-play-kw').addEventListener('click', () => window.AppSpeech.speak(kwSpeakText));

    const optContainer = document.getElementById('kw-options');
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
        if (optContainer.dataset.locked) return;
        optContainer.dataset.locked = '1';
        lesson.totalChecks++;

        if (opt.correct) {
          btn.classList.add('correct');
          sfxCoin();
        } else {
          btn.classList.add('wrong');
          sfxError();
          lesson.errors++;
          lesson.keywordQueue.push({ ...item, isRetry: true });
        }

        footer.innerHTML = `
          <div class="feedback-banner ${opt.correct ? 'ok' : 'err'}">
            <strong>${opt.correct ? 'Boa! 🔑' : 'Quase! Esta palavra voltará no fim.'}</strong>
            <p style="margin-top:4px;">${item.en} — ${item.pt}</p>
          </div>
          <button class="btn-green" id="btn-next-kw">Próximo</button>
        `;
        document.getElementById('btn-next-kw').addEventListener('click', () => {
          lesson.subIndex++;
          if (lesson.subIndex >= lesson.keywordQueue.length) {
            completePhase(1);
          } else {
            renderLessonStep();
          }
        });
      });
      optContainer.appendChild(btn);
    });
  }

  // ETAPA 2: Frases Prontas com Contexto + Alerta de Falsos Cognatos
  function renderStepVocab(body, footer) {
    const item = lesson.vocabQueue[lesson.subIndex];
    const options = shuffle([
      { text: item.pt, correct: true },
      { text: getDistractor(item), correct: false }
    ]);
    const retryBadge = item.isRetry
      ? `<div class="tag" style="background:rgba(239,68,68,0.18);color:#fca5a5;margin-bottom:8px;">🔁 Refazendo frase errada</div>`
      : '';
    const ffWarn = detectFalseFriend(item.en);

    body.innerHTML = `
      <span class="method-badge">📖 Frase ${lesson.subIndex + 1} de ${lesson.vocabQueue.length}</span>
      ${retryBadge}
      <h2 class="lesson-prompt-title">Escolha a tradução</h2>
      <div class="visual-card">
        <div class="visual-emoji">${item.emoji}</div>
        <div class="visual-phrase-row">
          <button class="icon-btn" id="btn-play-vocab">🔊</button>
          <span class="visual-phrase">${item.en}</span>
        </div>
        ${getPronunciationHints(item.en)}
        ${ffWarn ? `<div class="false-friend-box">⚠️ ${ffWarn}</div>` : ''}
      </div>
      <div class="options-grid" id="vocab-options"></div>
    `;

    window.AppSpeech.speak(item.en);
    document.getElementById('btn-play-vocab').addEventListener('click', () => window.AppSpeech.speak(item.en));

    const optContainer = document.getElementById('vocab-options');
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
        if (optContainer.dataset.locked) return;
        optContainer.dataset.locked = '1';
        lesson.totalChecks++;

        if (opt.correct) {
          btn.classList.add('correct');
          sfxCoin();
        } else {
          btn.classList.add('wrong');
          sfxError();
          lesson.errors++;
          lesson.vocabQueue.push({ ...item, isRetry: true });
          window.AppStorage.recordErrorPhrase(state, item, lesson.scenario);
        }

        footer.innerHTML = `
          <div class="feedback-banner ${opt.correct ? 'ok' : 'err'}">
            <strong>${opt.correct ? 'Certo!' : 'Quase lá! Esta frase voltará no fim da fila.'}</strong>
            <p style="margin-top:4px;font-size:0.86rem;">${item.en} — ${item.pt}</p>
            <p style="margin-top:4px;font-size:0.78rem;opacity:0.85;">💡 ${item.tip}</p>
          </div>
          <button class="btn-green" id="btn-next-step">Próximo</button>
        `;
        document.getElementById('btn-next-step').addEventListener('click', () => {
          lesson.subIndex++;
          if (lesson.subIndex >= lesson.vocabQueue.length) {
            completePhase(2);
          } else {
            renderLessonStep();
          }
        });
      });
      optContainer.appendChild(btn);
    });
  }

  // ETAPA 3: Moldes de Conversa
  function renderStepBuilder(body, footer) {
    const item = lesson.builderQueue[lesson.subIndex];
    const targetParts = [
      { text: item.fixed, type: 'chunk-fixed' },
      { text: item.variable, type: 'chunk-var' }
    ];
    if (item.extra) targetParts.push({ text: item.extra, type: 'chunk-extra' });

    const bankParts = shuffle([
      ...targetParts,
      ...item.distractors.map((d) => ({ text: d, type: 'chunk-extra' }))
    ]);

    lesson.builtChunks = [];
    const retryBadge = item.isRetry
      ? `<div class="tag" style="background:rgba(239,68,68,0.18);color:#fca5a5;margin-bottom:8px;">🔁 Refazendo molde errado</div>`
      : '';

    body.innerHTML = `
      <span class="method-badge">🧩 Molde ${lesson.subIndex + 1} de ${lesson.builderQueue.length}</span>
      ${retryBadge}
      <h2 class="lesson-prompt-title">Monte a frase pronta</h2>
      <div class="pattern-box">
        Use este molde de conversação:
        <div class="pattern-pills">
          <span class="chunk-pill chunk-fixed">Bloco Fixo</span> +
          <span class="chunk-pill chunk-var">Variável</span>
          ${item.extra ? '+ <span class="chunk-pill chunk-extra">Final</span>' : ''}
        </div>
      </div>
      <p style="font-size:1.1rem;font-weight:700;">🇧🇷 ${item.pt}</p>
      <div class="builder-dropzone" id="builder-dropzone"></div>
      <div class="builder-bank" id="builder-bank"></div>
    `;

    const dropzone = document.getElementById('builder-dropzone');
    const bank = document.getElementById('builder-bank');

    function redrawBuilder() {
      dropzone.innerHTML = '';
      lesson.builtChunks.forEach((part, i) => {
        const pill = document.createElement('button');
        pill.className = 'chunk-pill ' + part.type;
        pill.textContent = part.text;
        pill.addEventListener('click', () => {
          lesson.builtChunks.splice(i, 1);
          bankParts.push(part);
          redrawBuilder();
        });
        dropzone.appendChild(pill);
      });

      bank.innerHTML = '';
      bankParts.forEach((part, i) => {
        const pill = document.createElement('button');
        pill.className = 'chunk-pill ' + part.type;
        pill.textContent = part.text;
        pill.addEventListener('click', () => {
          bankParts.splice(i, 1);
          lesson.builtChunks.push(part);
          redrawBuilder();
        });
        bank.appendChild(pill);
      });
    }

    redrawBuilder();

    footer.innerHTML = `<button class="btn-primary" style="width:100%" id="btn-verify-builder">Verificar</button>`;
    document.getElementById('btn-verify-builder').addEventListener('click', () => {
      const userSentence = lesson.builtChunks.map((p) => p.text).join(' ');
      const expected = targetParts.map((p) => p.text).join(' ');
      const ok = userSentence === expected;
      lesson.totalChecks++;
      if (ok) {
        sfxCoin();
      } else {
        sfxError();
        lesson.errors++;
        lesson.builderQueue.push({ ...item, isRetry: true });
      }

      window.AppSpeech.speak(expected);

      footer.innerHTML = `
        <div class="feedback-banner ${ok ? 'ok' : 'err'}">
          <strong>${ok ? 'Perfeito!' : 'Vamos tentar de novo no fim! Resposta:'}</strong>
          <p style="margin-top:4px;">${expected}</p>
        </div>
        <button class="btn-green" id="btn-next-builder">Próximo</button>
      `;

      document.getElementById('btn-next-builder').addEventListener('click', () => {
        lesson.subIndex++;
        if (lesson.subIndex >= lesson.builderQueue.length) {
          completePhase(3);
        } else {
          renderLessonStep();
        }
      });
    });
  }

  // ETAPA 4: Mini-Diálogo Real (v13.1: Cena inteira em quadro dourado + balões translúcidos)
  function renderStepDialogue(body, footer) {
    const turn = lesson.dialogueQueue[lesson.subIndex];
    const rawScene = lesson.scenario && lesson.scenario.scene ? lesson.scenario.scene.replace('/assets/scenes/', '/assets/') : '';
    const sceneUrl = rawScene ? `${rawScene}?v=14.2` : '';
    const retryBadge = turn.isRetry
      ? `<div class="tag" style="background:rgba(239,68,68,0.18);color:#fca5a5;margin-bottom:8px;">🔁 Refazendo resposta do diálogo</div>`
      : '';

    const chatStageHtml = sceneUrl
      ? `
      <div class="dialogue-stage has-scene">
        <div class="dialogue-scene-ambient" style="background-image:url('${sceneUrl}');"></div>
        <img class="dialogue-scene-bg" src="${sceneUrl}" alt="${lesson.scenario.title}" />
        <div class="chat-box chat-overlay" id="chat-box"></div>
      </div>`
      : `<div class="chat-box" id="chat-box"></div>`;

    body.innerHTML = `
      <div class="dialogue-top-bar">
        <span class="method-badge" style="margin-bottom:0;">💬 Diálogo ${lesson.subIndex + 1}/${lesson.dialogueQueue.length}</span>
        <div class="dialogue-top-actions">
          <button type="button" class="btn-circle" id="btn-toggle-sub" style="padding:5px 10px;font-size:0.74rem;">
            ${hideDialoguePt ? '👁️ Tradução' : '🙈 Ocultar PT'}
          </button>
        </div>
      </div>
      ${retryBadge}
      <h2 class="lesson-prompt-title">Mini-Diálogo Real</h2>
      ${chatStageHtml}
      <div class="options-grid" id="dialogue-options"></div>
      <button class="btn-dialogue-mic" id="btn-dialogue-mic">🎙️ Ou responda falando no microfone</button>
      <div id="dialogue-mic-status" class="speech-result hidden"></div>
    `;

    document.getElementById('btn-toggle-sub').addEventListener('click', () => {
      hideDialoguePt = !hideDialoguePt;
      body.querySelectorAll('.chat-hint-pt').forEach((el) => el.classList.toggle('hidden', hideDialoguePt));
      const btn = document.getElementById('btn-toggle-sub');
      btn.textContent = hideDialoguePt ? '👁️ Tradução' : '🙈 Ocultar PT';
    });

    const chatBox = document.getElementById('chat-box');
    lesson.chatHistory.forEach((msg) => {
      const b = document.createElement('div');
      b.className = 'chat-bubble ' + (msg.isUser ? 'chat-user' : 'chat-npc');
      b.innerHTML = `
        <div>${msg.text}</div>
        ${msg.pt ? `<div class="chat-hint-pt ${hideDialoguePt ? 'hidden' : ''}">${msg.pt}</div>` : ''}
      `;
      chatBox.appendChild(b);
    });

    const userGender = state.voiceGender === 'male' ? 'male' : 'female';
    const npcGender = turn.speakerGender || (userGender === 'female' ? 'male' : 'female');
    const npcSlot = npcGender === userGender ? 2 : 1;
    const npcIcon = npcGender === 'female' ? '👩' : '👨';
    const audioKey = turn.audioKey || `s${String(lesson.scenario.id).padStart(2, '0')}-t${Math.min(4, lesson.subIndex + 1)}`;

    const speakNpcTurn = () => {
      window.AppSpeech.speakDialogue(turn.en, {
        audioKey,
        role: 'npc',
        gender: npcGender,
        slot: npcSlot
      });
    };

    const npcBubble = document.createElement('div');
    npcBubble.className = 'chat-bubble chat-npc';
    npcBubble.innerHTML = `
      <div class="chat-speaker">
        <span>${npcIcon} ${turn.speaker}</span>
        <button class="icon-btn" style="width:28px;height:28px;font-size:0.8rem;" id="btn-npc-speak">🔊</button>
      </div>
      <div>${turn.en}</div>
      <div id="npc-pt-hint" class="chat-hint-pt ${hideDialoguePt ? 'hidden' : ''}">${turn.pt}</div>
    `;
    chatBox.appendChild(npcBubble);
    chatBox.scrollTop = chatBox.scrollHeight;

    speakNpcTurn();
    document.getElementById('btn-npc-speak').addEventListener('click', speakNpcTurn);

    const optContainer = document.getElementById('dialogue-options');
    const shuffledOpts = shuffle(turn.options);
    const optButtons = [];

    const dlgMicBtn = document.getElementById('btn-dialogue-mic');
    const dlgMicStatus = document.getElementById('dialogue-mic-status');
    if (dlgMicBtn) {
      dlgMicBtn.addEventListener('click', () => {
        if (optContainer.dataset.locked) return;
        dlgMicBtn.classList.add('listening');
        dlgMicBtn.textContent = '🎙️ Ouvindo sua resposta... fale agora!';
        dlgMicStatus.classList.add('hidden');

        window.AppSpeech.listen(
          state.accent,
          (transcript) => {
            dlgMicBtn.classList.remove('listening');
            dlgMicBtn.textContent = '🎙️ Ou responda falando no microfone';
            dlgMicStatus.classList.remove('hidden');
            dlgMicStatus.innerHTML = `<strong>Você disse:</strong> "${transcript}"`;

            // Encontra a opção com maior similaridade e clica automaticamente
            let bestIdx = 0;
            let bestSim = -1;
            shuffledOpts.forEach((o, idx) => {
              const s = window.AppSpeech.similarity(o.en, transcript);
              if (s > bestSim) { bestSim = s; bestIdx = idx; }
            });
            if (bestSim >= 30 && optButtons[bestIdx]) {
              optButtons[bestIdx].click();
            } else {
              dlgMicStatus.innerHTML += '<br/><span style="color:#fde68a;">Não ficou claro — tente falar novamente ou toque em uma opção acima.</span>';
            }
          },
          (err) => {
            dlgMicBtn.classList.remove('listening');
            dlgMicBtn.textContent = '🎙️ Ou responda falando no microfone';
            dlgMicStatus.classList.remove('hidden');
            dlgMicStatus.textContent = err;
          }
        );
      });
    }

    shuffledOpts.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.textContent = opt.en;
      btn.addEventListener('click', () => {
        if (optContainer.dataset.locked) return;
        optContainer.dataset.locked = '1';
        lesson.totalChecks++;

        if (opt.correct) {
          btn.classList.add('correct');
          sfxCoin();
          window.AppSpeech.speakDialogue(opt.en, {
            audioKey,
            role: 'user',
            gender: userGender,
            slot: 1
          });
        } else {
          btn.classList.add('wrong');
          sfxError();
          lesson.errors++;
          lesson.dialogueQueue.push({ ...turn, isRetry: true });
        }

        const correctOpt = turn.options.find((o) => o.correct);
        if (opt.correct) {
          lesson.chatHistory.push({ isUser: false, text: turn.en, pt: turn.pt || '' });
          lesson.chatHistory.push({ isUser: true, text: correctOpt.en, pt: correctOpt.pt || '' });
          const userBubble = document.createElement('div');
          userBubble.className = 'chat-bubble chat-user';
          userBubble.innerHTML = `
            <div>${correctOpt.en}</div>
            ${correctOpt.pt ? `<div class="chat-hint-pt ${hideDialoguePt ? 'hidden' : ''}">${correctOpt.pt}</div>` : ''}
          `;
          chatBox.appendChild(userBubble);
          chatBox.scrollTop = chatBox.scrollHeight;
        }

        footer.innerHTML = `
          <div class="feedback-banner ${opt.correct ? 'ok' : 'err'}">
            <strong>${opt.correct ? 'Boa resposta!' : 'Melhor resposta (voltará no fim):'}</strong>
            <p style="margin-top:4px;">${correctOpt.en}</p>
            ${correctOpt.pt ? `<p style="margin-top:3px;font-size:0.8rem;opacity:0.86;">🇧🇷 ${correctOpt.pt}</p>` : ''}
          </div>
          <button class="btn-green" id="btn-next-dialogue">
            ${lesson.subIndex + 1 < lesson.dialogueQueue.length ? 'Continuar conversa' : 'Ir para Prática Final Aleatória ⚡'}
          </button>
        `;

        document.getElementById('btn-next-dialogue').addEventListener('click', () => {
          lesson.subIndex++;
          if (lesson.subIndex >= lesson.dialogueQueue.length) {
            completePhase(4);
          } else {
            renderLessonStep();
          }
        });
      });
      optButtons.push(btn);
      optContainer.appendChild(btn);
    });
  }

  // ETAPA 5 (e CHECKPOINT): Prática Final Aleatória
  function renderPracticeTask(body, footer, isCheckpoint) {
    const task = lesson.practiceQueue[lesson.subIndex];
    const total = lesson.practiceQueue.length;
    const num = lesson.subIndex + 1;

    // Se o microfone foi silenciado por 15 min, substitui shadowing por escrita automaticamente
    if (task.method === 'shadowing' && isMicMuted()) {
      task.method = 'writing';
    }

    const reviewTag = task.isReview
      ? `<div class="tag" style="background:rgba(34,197,94,0.18);color:#86efac;margin-bottom:8px;">🔄 Revisão: ${task.reviewFrom}</div>`
      : '';
    const retryTag = task.isRetry
      ? `<div class="tag" style="background:rgba(239,68,68,0.18);color:#fca5a5;margin-bottom:8px;">🔁 Refazendo exercício</div>`
      : '';

    function requeueTask() {
      if (!isCheckpoint) {
        lesson.practiceQueue.push({ ...task, isRetry: true });
      }
      if (task.phrase) {
        window.AppStorage.recordErrorPhrase(state, task.phrase, lesson.scenario || {});
      }
    }

    function advance() {
      if (task.phrase) recordChallengePhrase();
      lesson.subIndex++;
      if (lesson.subIndex >= lesson.practiceQueue.length) {
        if (isCheckpoint === 'quick') finishQuickWorkout();
        else if (isCheckpoint === 'review') finishSpacedReview();
        else if (isCheckpoint === 'errors') finishErrorReview();
        else if (isCheckpoint) finishCheckpoint();
        else finishLesson();
      } else {
        if (isCheckpoint === 'quick') renderQuickWorkoutStep();
        else if (isCheckpoint === 'review') renderSpacedReviewStep();
        else if (isCheckpoint === 'errors') renderErrorReviewStep();
        else if (isCheckpoint) renderCheckpointStep();
        else renderLessonStep();
      }
    }

    // DESAFIO AVANÇADO (MÚLTIPLA ESCOLHA)
    if (task.method === 'quiz' && task.quiz) {
      const q = task.quiz;
      const opts = shuffle(q.options);
      const correctOpt = q.options.find((o) => o.correct);

      body.innerHTML = `
        <span class="method-badge">🧠 Desafio Avançado • ${num}/${total}</span>
        ${retryTag}
        <h2 class="lesson-prompt-title">${q.prompt}</h2>
        <div class="options-grid" id="fp-quiz-options"></div>
      `;

      const optContainer = document.getElementById('fp-quiz-options');
      opts.forEach((opt) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = opt.text;
        btn.addEventListener('click', () => {
          if (optContainer.dataset.locked) return;
          optContainer.dataset.locked = '1';
          lesson.totalChecks++;

          if (opt.correct) {
            btn.classList.add('correct');
            sfxCoin();
          } else {
            btn.classList.add('wrong');
            sfxError();
            lesson.errors++;
            requeueTask();
          }

          footer.innerHTML = `
            <div class="feedback-banner ${opt.correct ? 'ok' : 'err'}">
              <strong>${opt.correct ? 'Mandou bem! 🎯' : 'Quase! Essa questão voltará no fim.'}</strong>
              ${!opt.correct && correctOpt ? `<p style="margin-top:4px;">Resposta certa: ${correctOpt.text}</p>` : ''}
            </div>
            <button class="btn-green" id="btn-next-quiz">Próximo</button>
          `;
          document.getElementById('btn-next-quiz').addEventListener('click', advance);
        });
        optContainer.appendChild(btn);
      });
      return;
    }

    // COMBINE O ÁUDIO
    if (task.method === 'match') {
      const roundPhrases = task.phrases.map((p, idx) => ({ ...p, idx }));
      const audioOrder = shuffle(roundPhrases);
      const ptOrder = shuffle(roundPhrases);
      let selectedAudioId = null;
      let matchedIds = [];
      let hadError = false;

      body.innerHTML = `
        <span class="method-badge">🔗 Combine o Áudio • ${num}/${total}</span>
        ${retryTag}
        <h2 class="lesson-prompt-title">Combine o áudio com o significado</h2>
        <div class="match-grid">
          <div class="match-col" id="fp-match-audio"></div>
          <div class="match-col" id="fp-match-pt"></div>
        </div>
      `;

      const audioCol = document.getElementById('fp-match-audio');
      const ptCol = document.getElementById('fp-match-pt');

      audioOrder.forEach((p) => {
        const btn = document.createElement('button');
        btn.className = 'match-card';
        btn.dataset.id = p.idx;
        btn.innerHTML = `🔊 <span style="margin-left:6px;letter-spacing:2px;color:#3b82f6;">ılııllı</span>`;
        btn.addEventListener('click', () => {
          window.AppSpeech.speak(p.en);
          audioCol.querySelectorAll('.match-card').forEach((c) => c.classList.remove('selected'));
          btn.classList.add('selected');
          selectedAudioId = p.idx;
        });
        audioCol.appendChild(btn);
      });

      ptOrder.forEach((p) => {
        const btn = document.createElement('button');
        btn.className = 'match-card';
        btn.dataset.id = p.idx;
        btn.textContent = p.pt;
        btn.addEventListener('click', () => {
          if (selectedAudioId === null) return;
          lesson.totalChecks++;
          const audioBtn = audioCol.querySelector(`[data-id="${selectedAudioId}"]`);

          if (selectedAudioId === p.idx) {
            sfxCoin();
            audioBtn.classList.remove('selected');
            audioBtn.classList.add('matched');
            btn.classList.add('matched');
            matchedIds.push(p.idx);
            selectedAudioId = null;

            if (matchedIds.length === roundPhrases.length) {
              if (hadError) requeueTask();
              footer.innerHTML = `
                ${hadError ? '<div class="feedback-banner err"><strong>Houve erro nesta rodada!</strong><p style="margin-top:4px;">Voltará no fim da fila para fixar.</p></div>' : ''}
                <button class="btn-green" id="btn-lp-next">${num < lesson.practiceQueue.length ? 'Próximo exercício →' : 'Concluir 🎉'}</button>
              `;
              document.getElementById('btn-lp-next').addEventListener('click', advance);
            }
          } else {
            sfxError();
            lesson.errors++;
            hadError = true;
            btn.classList.add('wrong-flash');
            setTimeout(() => btn.classList.remove('wrong-flash'), 450);
          }
        });
        ptCol.appendChild(btn);
      });
      return;
    }

    const phrase = task.phrase;

    // ESCRITA
    if (task.method === 'writing') {
      body.innerHTML = `
        <span class="method-badge">✍️ Escrita • ${num}/${total}</span>
        ${reviewTag}${retryTag}
        <h2 class="lesson-prompt-title">Escreva a frase em inglês</h2>
        <div class="visual-card" style="padding:20px 16px;">
          <div class="visual-emoji" style="font-size:2.4rem;">${phrase.emoji || '💬'}</div>
          <p style="font-size:1.12rem;font-weight:800;">${phrase.pt}</p>
          <div class="audio-controls" style="margin:14px 0 0;">
            <button class="btn-circle" id="btn-lp-audio">🔊 Ouvir</button>
            <button class="btn-circle" id="btn-lp-hint">💡 Dica</button>
          </div>
        </div>
        <p id="lp-hint-box" class="writing-hint-box hidden"></p>
        <div id="lp-fill-area"></div>
        <input type="text" id="lp-write-input" class="writing-input" placeholder="Digite sua resposta em inglês..." autocomplete="off" />
      `;

      const input = document.getElementById('lp-write-input');
      const hintBox = document.getElementById('lp-hint-box');
      // v14.2: frase média/grande vira pedacinhos; pequena mantém o campo único.
      const fill = buildFillWriting(
        document.getElementById('lp-fill-area'),
        phrase.en,
        (lesson.scenario && lesson.scenario.level) || phrase.level || lesson.levelNum || currentLevel,
        () => checkWritten()
      );
      if (fill) input.classList.add('hidden');
      setTimeout(() => { if (fill) fill.focusFirst(); else input.focus(); }, 100);

      document.getElementById('btn-lp-audio').addEventListener('click', () => window.AppSpeech.speak(phrase.en));
      document.getElementById('btn-lp-hint').addEventListener('click', () => {
        hintBox.textContent = fill ? fill.hintText() : 'Dica: ' + makeHint(phrase.en);
        hintBox.classList.remove('hidden');
      });

      footer.innerHTML = `<button class="btn-primary" style="width:100%" id="btn-lp-verify">Verificar escrita</button>`;

      function checkWritten() {
        const answer = fill ? fill.getValue() : input.value;
        const typed = normalizeText(answer);
        const expected = normalizeText(phrase.en);
        const sim = window.AppSpeech.similarity(phrase.en, answer);
        const ok = fill ? fill.check() : (typed === expected || sim >= 85);
        lesson.totalChecks++;
        if (ok) {
          sfxCoin();
          noteNotebookResult(phrase, true);
        } else {
          sfxError();
          lesson.errors++;
          requeueTask();
        }
        window.AppSpeech.speak(phrase.en);
        input.disabled = true;
        if (fill) fill.setDisabled(true);

        footer.innerHTML = `
          <div class="feedback-banner ${ok ? 'ok' : 'err'}">
            <strong>${ok ? 'Mandou bem! ✍️' : 'Resposta correta:'}</strong>
            <p style="margin-top:4px;">${phrase.en}</p>
          </div>
          <button class="btn-green" id="btn-lp-next">${num < lesson.practiceQueue.length ? 'Próximo exercício →' : 'Concluir 🎉'}</button>
        `;
        document.getElementById('btn-lp-next').addEventListener('click', advance);
      }

      document.getElementById('btn-lp-verify').addEventListener('click', checkWritten);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !input.disabled) checkWritten();
      });
      return;
    }

    // OUVIR E REPETIR (SHADOWING + botão "🔇 Não posso falar agora (15 min)")
    if (task.method === 'shadowing') {
      let bestScore = null;

      body.innerHTML = `
        <span class="method-badge">🎙️ Ouvir e Repetir • ${num}/${total}</span>
        ${reviewTag}${retryTag}
        <h2 class="lesson-prompt-title">Ouça e fale em voz alta</h2>
        <div class="card">
          <h2 class="shadow-en">${phrase.en}</h2>
          <p class="shadow-pt">${phrase.pt}</p>
          <p class="shadow-tip">💡 ${phrase.tip}</p>
          <div class="audio-controls">
            <button class="btn-circle" id="btn-lp-say-1">🔊 1.0x</button>
            <button class="btn-circle" id="btn-lp-say-slow">🐢 0.75x</button>
          </div>
          <div class="mic-area" style="margin-bottom:8px;">
            <button class="btn-mic" id="btn-lp-mic">
              <span class="mic-icon">🎙️</span>
              <span id="lp-mic-label">Toque e repita em voz alta</span>
            </button>
            <div id="lp-speech-res" class="speech-result hidden"></div>
          </div>
          <button class="btn-text-small" id="btn-mute-mic" style="margin-bottom:0;">🔇 Não posso falar agora (pular microfone por 15 min)</button>
        </div>
      `;

      window.AppSpeech.speak(phrase.en);
      document.getElementById('btn-lp-say-1').addEventListener('click', () => window.AppSpeech.speak(phrase.en, { rate: 1.0 }));
      document.getElementById('btn-lp-say-slow').addEventListener('click', () => window.AppSpeech.speak(phrase.en, { rate: 0.72 }));

      document.getElementById('btn-mute-mic').addEventListener('click', () => {
        state.micMutedUntil = Date.now() + 15 * 60 * 1000;
        window.AppStorage.save(state);
        showToast('🔇 Microfone pausado por 15 min. Trocando para escrita!');
        task.method = 'writing';
        renderLessonStep();
      });

      const micBtn = document.getElementById('btn-lp-mic');
      micBtn.addEventListener('click', () => {
        const label = document.getElementById('lp-mic-label');
        const resBox = document.getElementById('lp-speech-res');
        micBtn.classList.add('listening');
        label.textContent = 'Ouvindo... fale agora!';
        resBox.classList.add('hidden');

        window.AppSpeech.listen(
          state.accent,
          (transcript) => {
            micBtn.classList.remove('listening');
            label.textContent = 'Repetir novamente';
            const score = window.AppSpeech.similarity(phrase.en, transcript);
            if (score >= 60) sfxCoin();
            else sfxError();
            bestScore = bestScore === null ? score : Math.max(bestScore, score);
            resBox.classList.remove('hidden');
            resBox.innerHTML = `
              <strong>Você disse:</strong> "${transcript}"<br/>
              <strong>Precisão:</strong> <span style="color:${score >= 60 ? '#22c55e' : '#ef4444'}">${score}%</span>
              ${score >= 60 ? ' — Ótima pronúncia! 🎉' : ' — Vamos praticar esta frase novamente ao final da aula.'}
            `;
          },
          (err) => {
            micBtn.classList.remove('listening');
            label.textContent = 'Toque para falar';
            resBox.classList.remove('hidden');
            resBox.textContent = err;
          }
        );
      });

      footer.innerHTML = `<button class="btn-green" id="btn-lp-next">${num < total ? 'Próximo exercício →' : 'Concluir 🎉'}</button>`;
      document.getElementById('btn-lp-next').addEventListener('click', () => {
        if (bestScore !== null) {
          lesson.totalChecks++;
          if (bestScore < 60) {
            lesson.errors++;
            requeueTask();
          } else {
            noteNotebookResult(phrase, true);
          }
        }
        advance();
      });
      return;
    }

    // COMPLETAR BLOCOS
    if (task.method === 'blocks') {
      const rawChunks = splitIntoChunks(phrase.en);
      const targetParts = rawChunks.map((text, idx) => ({
        text,
        type: idx === 0 ? 'chunk-fixed' : idx === rawChunks.length - 1 ? 'chunk-extra' : 'chunk-var'
      }));
      const otherPool = allPhrases.filter((p) => p.en !== phrase.en);
      const extraWord = otherPool.length ? otherPool[Math.floor(Math.random() * otherPool.length)].en.split(' ')[0] : 'please';
      const bankParts = shuffle([...targetParts, { text: extraWord, type: 'chunk-extra' }]);
      lesson.builtChunks = [];

      body.innerHTML = `
        <span class="method-badge">🧩 Completar Blocos • ${num}/${total}</span>
        ${reviewTag}${retryTag}
        <h2 class="lesson-prompt-title">Organize os blocos na ordem certa</h2>
        <div class="visual-card" style="padding:16px;">
          <p style="font-size:1.05rem;font-weight:700;">🇧🇷 ${phrase.pt}</p>
          <button class="btn-circle" style="margin-top:10px;padding:7px 14px;font-size:0.82rem;" id="btn-lp-blk-audio">🔊 Ouvir frase</button>
        </div>
        <div class="builder-dropzone" id="lp-dropzone"></div>
        <div class="builder-bank" id="lp-bank"></div>
      `;

      document.getElementById('btn-lp-blk-audio').addEventListener('click', () => window.AppSpeech.speak(phrase.en));
      const dropzone = document.getElementById('lp-dropzone');
      const bank = document.getElementById('lp-bank');

      function redraw() {
        dropzone.innerHTML = '';
        lesson.builtChunks.forEach((part, i) => {
          const pill = document.createElement('button');
          pill.className = 'chunk-pill ' + part.type;
          pill.textContent = part.text;
          pill.addEventListener('click', () => {
            lesson.builtChunks.splice(i, 1);
            bankParts.push(part);
            redraw();
          });
          dropzone.appendChild(pill);
        });

        bank.innerHTML = '';
        bankParts.forEach((part, i) => {
          const pill = document.createElement('button');
          pill.className = 'chunk-pill ' + part.type;
          pill.textContent = part.text;
          pill.addEventListener('click', () => {
            bankParts.splice(i, 1);
            lesson.builtChunks.push(part);
            redraw();
          });
          bank.appendChild(pill);
        });
      }
      redraw();

      footer.innerHTML = `<button class="btn-primary" style="width:100%" id="btn-lp-verify-blk">Verificar blocos</button>`;
      document.getElementById('btn-lp-verify-blk').addEventListener('click', () => {
        const userSentence = normalizeText(lesson.builtChunks.map((p) => p.text).join(' '));
        const expected = normalizeText(phrase.en);
        const ok = userSentence === expected;
        lesson.totalChecks++;
        if (ok) {
          sfxCoin();
          noteNotebookResult(phrase, true);
        } else {
          sfxError();
          lesson.errors++;
          requeueTask();
        }
        window.AppSpeech.speak(phrase.en);
        footer.innerHTML = `
          <div class="feedback-banner ${ok ? 'ok' : 'err'}">
            <strong>${ok ? 'Perfeito! 🧩' : 'Ordem correta:'}</strong>
            <p style="margin-top:4px;">${phrase.en}</p>
          </div>
          <button class="btn-green" id="btn-lp-next">${num < lesson.practiceQueue.length ? 'Próximo exercício →' : 'Concluir 🎉'}</button>
        `;
        document.getElementById('btn-lp-next').addEventListener('click', advance);
      });
      return;
    }

    // OUVIDO RÁPIDO
    const distractors = shuffle(allPhrases.filter((p) => p.pt !== phrase.pt)).slice(0, 2);
    const choices = shuffle([
      { pt: phrase.pt, correct: true },
      { pt: distractors[0] ? distractors[0].pt : 'Outra opção 1', correct: false },
      { pt: distractors[1] ? distractors[1].pt : 'Outra opção 2', correct: false }
    ]);

    body.innerHTML = `
      <span class="method-badge">🎧 Ouvido Rápido • ${num}/${total}</span>
      ${reviewTag}${retryTag}
      <h2 class="lesson-prompt-title">O que você ouviu?</h2>
      <div class="wave-player" id="btn-lp-wave">
        <span class="play-icon">🔊</span>
        <div class="fake-waves">
          <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
        </div>
      </div>
      <button class="btn-text-small" id="btn-lp-wave-slow">🐢 Ouvir mais devagar</button>
      <div class="options-grid" id="lp-listen-opts"></div>
    `;

    window.AppSpeech.speak(phrase.en);
    document.getElementById('btn-lp-wave').addEventListener('click', () => window.AppSpeech.speak(phrase.en, { rate: 0.95 }));
    document.getElementById('btn-lp-wave-slow').addEventListener('click', () => window.AppSpeech.speak(phrase.en, { rate: 0.72 }));

    const optContainer = document.getElementById('lp-listen-opts');
    choices.forEach((c) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.textContent = c.pt;
      btn.addEventListener('click', () => {
        if (optContainer.dataset.locked) return;
        optContainer.dataset.locked = '1';
        lesson.totalChecks++;
        if (c.correct) {
          btn.classList.add('correct');
          sfxCoin();
          noteNotebookResult(phrase, true);
        } else {
          btn.classList.add('wrong');
          sfxError();
          lesson.errors++;
          requeueTask();
        }
        footer.innerHTML = `
          <div class="feedback-banner ${c.correct ? 'ok' : 'err'}">
            <strong>${c.correct ? 'Acertou no ouvido! 🎧' : 'A frase era:'}</strong>
            <p style="margin-top:4px;">${phrase.en} — ${phrase.pt}</p>
          </div>
          <button class="btn-green" id="btn-lp-next">${num < lesson.practiceQueue.length ? 'Próximo exercício →' : 'Concluir 🎉'}</button>
        `;
        document.getElementById('btn-lp-next').addEventListener('click', advance);
      });
      optContainer.appendChild(btn);
    });
  }

  function finishLesson() {
    const currentScenario = lesson.scenario;
    const stars = 5;

    const prevTotalStars = window.AppStorage.getTotalStars(state);
    const prevStars = state.completedLessons[currentScenario.id] || 0;
    const gained = Math.max(0, 5 - prevStars);
    state.completedLessons[currentScenario.id] = 5;
    if (gained > 0) window.AppStorage.addWeeklyStars(state, gained);
    window.AppStorage.scheduleScenarioReview(state, currentScenario.id);
    state = window.AppStorage.recordStudy(state, 2);
    recordChallengeScenario(currentScenario.id);
    notifyStreakBonusIfAny();
    checkNewGuideUnlocks(prevTotalStars);
    updateGuidesNavBadge();

    window.AppSpeech.stop();
    sfxJackpot();

    document.getElementById('lesson-progress-fill').style.width = '100%';
    document.getElementById('lesson-step-label').textContent = '5/5 ⭐ Concluído!';

    const body = document.getElementById('lesson-body');
    const footer = document.getElementById('lesson-footer');
    const lvlRange = window.LEVEL_RANGES[String(currentScenario.level)];
    const isLastOfLevel = lvlRange && currentScenario.id === lvlRange.lastId;

    body.innerHTML = `
      <div class="complete-screen">
        <div class="phase-big-star">⭐</div>
        <h2 style="margin-top:8px;">Cenário Dominado!</h2>
        <p class="muted" style="margin-top:4px;">${currentScenario.title} (${currentScenario.phrases.length} frases)</p>
        <div class="phase-stars-row"><span>⭐</span><span>⭐</span><span>⭐</span><span>⭐</span><span class="star-new">⭐</span></div>
        <div class="phase-saved-pill">✅ Todas as 5 fases concluídas e salvas!</div>
        <p style="font-size:0.92rem;margin-top:12px;">
          ${isLastOfLevel ? `🏆 Você liberou o <strong>Checkpoint do Nível ${currentScenario.level}</strong>!` : '🔓 Próximo cenário desbloqueado na trilha!'}
        </p>
      </div>
    `;
    footer.innerHTML = `
      <div class="complete-actions">
        <button class="btn-secondary" id="btn-repeat-random-practice">🔁 Nova rodada de prática aleatória</button>
        <button class="btn-green" id="btn-finish-close">Voltar à Trilha</button>
      </div>
    `;

    document.getElementById('btn-repeat-random-practice').addEventListener('click', () => startLesson(currentScenario, 5));
    document.getElementById('btn-finish-close').addEventListener('click', () => {
      document.getElementById('lesson-modal').classList.add('hidden');
      lesson = null;
      renderTopBar();
      renderTrail();
      renderSettings();
      enterTrail();
    });
  }

  /* ==================== TAB 2: PRÁTICA + MEUS ERROS ==================== */
  function bindPractice() {
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.practice-panel').forEach((p) => p.classList.remove('active'));
        document.getElementById('panel-' + btn.dataset.mode).classList.add('active');
        if (btn.dataset.mode === 'errors') renderErrorsList();
      });
    });

    document.getElementById('btn-shadow-normal').addEventListener('click', () => window.AppSpeech.speak(allPhrases[shadowIndex].en, { rate: 1.0 }));
    document.getElementById('btn-shadow-slow').addEventListener('click', () => window.AppSpeech.speak(allPhrases[shadowIndex].en, { rate: 0.72 }));
    document.getElementById('btn-shadow-prev').addEventListener('click', () => {
      shadowIndex = (shadowIndex - 1 + allPhrases.length) % allPhrases.length;
      renderShadowCard();
    });
    document.getElementById('btn-shadow-next').addEventListener('click', () => {
      shadowIndex = (shadowIndex + 1) % allPhrases.length;
      renderShadowCard();
    });

    const micBtn = document.getElementById('btn-mic');
    micBtn.addEventListener('click', () => {
      const target = allPhrases[shadowIndex].en;
      const resultBox = document.getElementById('speech-result');
      const label = document.getElementById('mic-label');
      micBtn.classList.add('listening');
      label.textContent = 'Ouvindo... fale agora!';
      resultBox.classList.add('hidden');

      window.AppSpeech.listen(
        state.accent,
        (transcript) => {
          micBtn.classList.remove('listening');
          label.textContent = 'Toque para repetir';
          const score = window.AppSpeech.similarity(target, transcript);
          if (score >= 60) sfxCoin(); else sfxError();
          resultBox.classList.remove('hidden');
          resultBox.innerHTML = `
            <strong>Você disse:</strong> "${transcript}"<br/>
            <strong>Precisão:</strong> <span style="color:${score >= 60 ? '#22c55e' : '#ef4444'}">${score}%</span>
            ${score >= 60 ? ' — Excelente pronúncia! 🎉' : ' — Ouça em 0.75x e tente novamente.'}
          `;
        },
        (err) => {
          micBtn.classList.remove('listening');
          label.textContent = 'Toque para falar';
          resultBox.classList.remove('hidden');
          resultBox.textContent = err;
        }
      );
    });

    document.getElementById('btn-quick-listen').addEventListener('click', () => {
      if (quickListenAnswer) window.AppSpeech.speak(quickListenAnswer.en, { rate: 0.95 });
    });
    document.getElementById('btn-quick-listen-slow').addEventListener('click', () => {
      if (quickListenAnswer) window.AppSpeech.speak(quickListenAnswer.en, { rate: 0.72 });
    });

    document.getElementById('btn-write-audio').addEventListener('click', () => window.AppSpeech.speak(allPhrases[writeIndex].en));
    document.getElementById('btn-write-hint').addEventListener('click', () => {
      const box = document.getElementById('write-hint-text');
      box.textContent = quickFill ? quickFill.hintText() : 'Dica: ' + makeHint(allPhrases[writeIndex].en);
      box.classList.remove('hidden');
    });
    document.getElementById('btn-write-next').addEventListener('click', () => {
      writeIndex = Math.floor(Math.random() * allPhrases.length);
      loadQuickWriting();
    });

    function verifyQuickWriting() {
      const p = allPhrases[writeIndex];
      const input = document.getElementById('write-input');
      const fb = document.getElementById('write-feedback');
      const answer = quickFill ? quickFill.getValue() : input.value;
      const typed = normalizeText(answer);
      const expected = normalizeText(p.en);
      const sim = window.AppSpeech.similarity(p.en, answer);
      const ok = quickFill ? quickFill.check() : (typed === expected || sim >= 85);
      if (ok) {
        sfxCoin();
        noteNotebookResult(p, true);
      } else {
        sfxError();
        window.AppStorage.recordErrorPhrase(state, p, { category: p.category, level: p.level });
        renderErrorNotebookBadges();
      }
      window.AppSpeech.speak(p.en);
      fb.classList.remove('hidden');
      fb.style.background = ok ? 'var(--green-bg)' : 'var(--red-bg)';
      fb.innerHTML = ok ? `✅ Excelente! "${p.en}"` : `❌ Resposta esperada: "${p.en}"`;
      if (ok) {
        setTimeout(() => {
          writeIndex = Math.floor(Math.random() * allPhrases.length);
          loadQuickWriting();
        }, 1600);
      }
    }
    document.getElementById('btn-write-check').addEventListener('click', verifyQuickWriting);
    document.getElementById('write-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') verifyQuickWriting();
    });
  }

  function renderErrorsList() {
    const container = document.getElementById('errors-list');
    if (!container) return;
    container.innerHTML = '';
    const errs = state.frequentErrors || [];
    const summary = document.getElementById('errors-summary');
    const reviewBtn = document.getElementById('btn-errors-review');
    if (summary) {
      summary.textContent = errs.length === 0
        ? 'Nenhum erro guardado ainda! 🎉 Continue estudando.'
        : `${errs.length} ${errs.length === 1 ? 'frase' : 'frases'} para revisar. Acerte 3 vezes seguidas e a frase sai do caderno.`;
    }
    if (reviewBtn) {
      reviewBtn.disabled = errs.length === 0;
      reviewBtn.textContent = errs.length === 0 ? '🎯 Caderno vazio' : `🎯 Revisar agora (${errs.length})`;
    }
    renderErrorNotebookBadges();
    if (!errs.length) {
      container.innerHTML = `<p class="muted" style="text-align:center;padding:20px;">Quando você errar uma frase nos treinos, ela aparece aqui automaticamente.</p>`;
      return;
    }
    errs.forEach((p) => {
      const count = Math.max(1, Number(p.count) || 1);
      const streak = Math.max(0, Number(p.correctStreak) || 0);
      const item = document.createElement('div');
      item.className = 'phrase-item';
      item.innerHTML = `
        <div class="phrase-top">
          <div>
            <span class="tag" style="margin-bottom:4px;">${escapeHtml(p.category || 'Revisão')} • Nível ${p.level || 1}</span>
            <span class="error-count-pill">errou ${count} ${count === 1 ? 'vez' : 'vezes'}</span>
            ${streak > 0 ? `<span class="error-streak-pill">✅ ${streak}/3 acertos</span>` : ''}
            <div class="phrase-en">${escapeHtml(p.en)}</div>
            <div class="phrase-pt">${escapeHtml(p.pt || '')}</div>
          </div>
          <div class="phrase-actions">
            <button class="icon-btn btn-say" title="Ouvir">🔊</button>
            <button class="icon-btn btn-done" title="Já dominei!">✅</button>
          </div>
        </div>
      `;
      item.querySelector('.btn-say').addEventListener('click', () => window.AppSpeech.speak(p.en));
      item.querySelector('.btn-done').addEventListener('click', () => {
        window.AppStorage.removeErrorPhrase(state, p.en);
        renderErrorsList();
        showToast('✅ Removida do caderno de erros!');
      });
      container.appendChild(item);
    });
  }

  function renderShadowCard() {
    if (!allPhrases.length) return;
    const p = allPhrases[shadowIndex % allPhrases.length];
    document.getElementById('shadow-category').textContent = `Nível ${p.level} • ${p.category}`;
    document.getElementById('shadow-en').textContent = p.en;
    document.getElementById('shadow-pt').textContent = p.pt;
    document.getElementById('shadow-tip').textContent = '💡 ' + p.tip;
    document.getElementById('speech-result').classList.add('hidden');
  }

  let quickFill = null;

  function loadQuickWriting() {
    if (!allPhrases.length) return;
    const p = allPhrases[writeIndex % allPhrases.length];
    document.getElementById('write-category').textContent = `Nível ${p.level} • ${p.category}`;
    document.getElementById('write-pt').textContent = p.pt;
    const input = document.getElementById('write-input');
    input.value = '';
    // v14.2: frase média/grande vira pedacinhos; pequena mantém o campo único.
    quickFill = buildFillWriting(
      document.getElementById('write-fill-area'),
      p.en,
      p.level || currentLevel,
      () => {
        const checkBtn = document.getElementById('btn-write-check');
        if (checkBtn) checkBtn.click();
      }
    );
    input.classList.toggle('hidden', Boolean(quickFill));
    document.getElementById('write-hint-text').classList.add('hidden');
    document.getElementById('write-feedback').classList.add('hidden');
  }

  function loadQuickListening() {
    if (allPhrases.length < 3) return;
    const pool = shuffle(allPhrases);
    quickListenAnswer = pool[0];
    const choices = shuffle([pool[0], pool[1], pool[2]]);
    const container = document.getElementById('quick-listen-options');
    const fb = document.getElementById('quick-listen-feedback');
    container.innerHTML = '';
    fb.classList.add('hidden');

    choices.forEach((c) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.textContent = c.pt;
      btn.addEventListener('click', () => {
        const ok = c.en === quickListenAnswer.en;
        if (ok) {
          sfxCoin();
          noteNotebookResult(quickListenAnswer, true);
        } else {
          sfxError();
          window.AppStorage.recordErrorPhrase(state, quickListenAnswer, { category: quickListenAnswer.category, level: quickListenAnswer.level });
          renderErrorNotebookBadges();
        }
        btn.classList.add(ok ? 'correct' : 'wrong');
        fb.classList.remove('hidden');
        fb.style.background = ok ? 'var(--green-bg)' : 'var(--red-bg)';
        fb.innerHTML = `${ok ? '✅ Correto!' : '❌ Era:'} "${quickListenAnswer.en}"`;
        setTimeout(() => loadQuickListening(), 1400);
      });
      container.appendChild(btn);
    });
  }

  /* ==================== TAB 3: FRASEÁRIO + MODO MÃOS LIVRES ==================== */
  let phraseFilter = 'all';

  function bindPhrasebook() {
    document.getElementById('phrase-search').addEventListener('input', renderPhrasebook);
    document.querySelectorAll('#phrase-filters .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        phraseFilter = chip.dataset.filter;
        document.querySelectorAll('#phrase-filters .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderPhrasebook();
      });
    });

    const playBtn = document.getElementById('btn-playlist');
    playBtn.addEventListener('click', () => {
      if (playlistRunning) {
        stopAllAudioModes();
        return;
      }
      stopAllAudioModes();
      const list = getFilteredPhrases();
      if (!list.length) return;
      playlistRunning = true;
      playBtn.textContent = '⏹ Parar';
      let idx = 0;
      function playNext() {
        if (!playlistRunning || idx >= list.length) {
          stopAllAudioModes();
          return;
        }
        window.AppSpeech.speak(list[idx].en, {
          onEnd: () => {
            idx++;
            handsFreeTimer = setTimeout(playNext, 700);
          }
        });
      }
      playNext();
    });

    // Filtro por cenário específico
    const scenarioSel = document.getElementById('phrase-scenario-select');
    if (scenarioSel) {
      scenarioSel.addEventListener('change', () => {
        stopAllAudioModes();
        renderPhrasebook();
      });
    }

    // Modo Mãos Livres com Pausar/Continuar, Anterior, Próxima e Tempo de Pausa (2s/3s/5s)
    const hfBtn = document.getElementById('btn-handsfree');
    const hfBanner = document.getElementById('handsfree-banner');
    const hfStatus = document.getElementById('handsfree-status');
    const hfPauseBtn = document.getElementById('btn-hf-pause');
    const hfPrevBtn = document.getElementById('btn-hf-prev');
    const hfNextBtn = document.getElementById('btn-hf-next');
    const hfDelaySel = document.getElementById('select-hf-delay');

    if (hfDelaySel) {
      hfDelaySel.addEventListener('change', (e) => {
        handsFreeDelay = Number(e.target.value) || 3000;
      });
    }

    function runHandsFreeCycle() {
      if (!handsFreeRunning || handsFreePaused) return;
      if (handsFreeIdx >= handsFreeList.length) {
        stopAllAudioModes();
        return;
      }
      const item = handsFreeList[handsFreeIdx];
      const sec = Math.round(handsFreeDelay / 1000);
      hfStatus.textContent = `(${handsFreeIdx + 1}/${handsFreeList.length}) 🇧🇷 "${item.pt}"`;

      window.AppSpeech.speakPt(item.pt, {
        onEnd: () => {
          if (!handsFreeRunning || handsFreePaused) return;
          hfStatus.textContent = `⏳ ${sec} segundos para você responder em inglês...`;
          handsFreeTimer = setTimeout(() => {
            if (!handsFreeRunning || handsFreePaused) return;
            hfStatus.textContent = `🇺🇸 "${item.en}"`;
            window.AppSpeech.speak(item.en, {
              onEnd: () => {
                if (!handsFreeRunning || handsFreePaused) return;
                handsFreeIdx++;
                handsFreeTimer = setTimeout(runHandsFreeCycle, 1200);
              }
            });
          }, handsFreeDelay);
        }
      });
    }

    hfBtn.addEventListener('click', () => {
      if (handsFreeRunning) {
        stopAllAudioModes();
        return;
      }
      stopAllAudioModes();
      handsFreeList = getFilteredPhrases();
      if (!handsFreeList.length) return;

      handsFreeRunning = true;
      handsFreePaused = false;
      handsFreeIdx = 0;
      hfBtn.textContent = '⏹ Parar';
      hfPauseBtn.textContent = '⏸ Pausar';
      hfBanner.classList.remove('hidden');
      runHandsFreeCycle();
    });

    hfPauseBtn.addEventListener('click', () => {
      if (!handsFreeRunning) return;
      if (!handsFreePaused) {
        handsFreePaused = true;
        window.AppSpeech.stop();
        clearTimeout(handsFreeTimer);
        hfPauseBtn.textContent = '▶ Continuar';
        hfStatus.textContent = `⏸ Pausado na frase ${handsFreeIdx + 1}/${handsFreeList.length}`;
      } else {
        handsFreePaused = false;
        hfPauseBtn.textContent = '⏸ Pausar';
        runHandsFreeCycle();
      }
    });

    hfPrevBtn.addEventListener('click', () => {
      if (!handsFreeRunning || !handsFreeList.length) return;
      window.AppSpeech.stop();
      clearTimeout(handsFreeTimer);
      handsFreePaused = false;
      hfPauseBtn.textContent = '⏸ Pausar';
      handsFreeIdx = (handsFreeIdx - 1 + handsFreeList.length) % handsFreeList.length;
      runHandsFreeCycle();
    });

    hfNextBtn.addEventListener('click', () => {
      if (!handsFreeRunning || !handsFreeList.length) return;
      window.AppSpeech.stop();
      clearTimeout(handsFreeTimer);
      handsFreePaused = false;
      hfPauseBtn.textContent = '⏸ Pausar';
      handsFreeIdx = (handsFreeIdx + 1) % handsFreeList.length;
      runHandsFreeCycle();
    });
  }

  function populateScenarioSelect() {
    const sel = document.getElementById('phrase-scenario-select');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = '<option value="all">📂 Todos os cenários baixados</option>';
    loadedScenarios.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = String(s.id);
      opt.textContent = `Nível ${s.level} • ${s.emoji} ${s.title}`;
      sel.appendChild(opt);
    });
    if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
  }

  function getFilteredPhrases() {
    const q = (document.getElementById('phrase-search').value || '').toLowerCase().trim();
    const scenSel = document.getElementById('phrase-scenario-select');
    const scenId = scenSel ? scenSel.value : 'all';
    return allPhrases.filter((p) => {
      if (scenId !== 'all' && String(p.scenarioId) !== scenId) return false;
      if (phraseFilter === 'fav' && !state.favorites.includes(p.en)) return false;
      if (/^\d+$/.test(phraseFilter) && String(p.level) !== phraseFilter) return false;
      if (q && !p.en.toLowerCase().includes(q) && !p.pt.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }

  function renderPhrasebook() {
    populateScenarioSelect();
    const list = getFilteredPhrases();
    const container = document.getElementById('phrase-list');
    container.innerHTML = '';

    if (!list.length) {
      container.innerHTML = `<p class="muted" style="text-align:center;padding:30px;">Nenhuma frase encontrada (baixe o nível na trilha para ver suas frases aqui).</p>`;
      return;
    }

    list.forEach((p) => {
      const isFav = state.favorites.includes(p.en);
      const item = document.createElement('div');
      item.className = 'phrase-item';
      item.innerHTML = `
        <div class="phrase-top">
          <div>
            <span class="tag" style="margin-bottom:4px;">${p.category} • Nível ${p.level}</span>
            <div class="phrase-en">${p.en}</div>
            <div class="phrase-pt">${p.pt}</div>
          </div>
          <div class="phrase-actions">
            <button class="icon-btn btn-say" title="Ouvir">🔊</button>
            <button class="icon-btn btn-fav" title="Favoritar">${isFav ? '⭐' : '☆'}</button>
          </div>
        </div>
        ${getPronunciationHints(p.en)}
        <div class="phrase-tip-box">💡 ${p.tip}</div>
      `;

      item.querySelector('.btn-say').addEventListener('click', () => window.AppSpeech.speak(p.en));
      item.querySelector('.btn-fav').addEventListener('click', () => {
        if (state.favorites.includes(p.en)) {
          state.favorites = state.favorites.filter((f) => f !== p.en);
        } else {
          state.favorites.push(p.en);
        }
        window.AppStorage.save(state);
        renderPhrasebook();
        renderSettings();
      });

      container.appendChild(item);
    });
  }

  /* ==================== TAB 4: GUIAS E APÊNDICES (A–J) ==================== */
  function bindGuidesAndSceneModals() {
    const closeGuide = document.getElementById('btn-close-guide');
    if (closeGuide) {
      closeGuide.addEventListener('click', () => {
        window.AppSpeech.stop();
        document.getElementById('guide-modal').classList.add('hidden');
      });
    }
  }

  function isGuideUnlocked(guide) {
    if (state.unlockAll) return true;
    const totalStars = window.AppStorage.getTotalStars(state);
    return totalStars >= (Number(guide.unlockStars) || 0);
  }

  function getUnseenUnlockedGuides() {
    const guides = window.GUIDES_META || [];
    const seen = Array.isArray(state.seenUnlockedGuides) ? state.seenUnlockedGuides : [];
    return guides.filter((g) => (Number(g.unlockStars) || 0) > 0 && isGuideUnlocked(g) && !seen.includes(g.id));
  }

  function updateGuidesNavBadge() {
    const dot = document.getElementById('guides-nav-dot');
    if (!dot) return;
    const unseen = getUnseenUnlockedGuides();
    dot.classList.toggle('hidden', unseen.length === 0);
  }

  function checkNewGuideUnlocks(prevTotalStars) {
    const guides = window.GUIDES_META || [];
    const curTotalStars = window.AppStorage.getTotalStars(state);
    const newlyUnlocked = guides.filter((g) => {
      const req = Number(g.unlockStars) || 0;
      return req > 0 && prevTotalStars < req && curTotalStars >= req;
    });
    if (newlyUnlocked.length > 0) {
      const g = newlyUnlocked[0];
      setTimeout(() => {
        showToast(`📚 Novo guia liberado: ${g.icon} ${g.title}! Veja na aba Guias.`);
      }, 600);
    }
  }

  function renderGuides() {
    const guides = window.GUIDES_META || [];
    const totalStars = window.AppStorage.getTotalStars(state);
    const unlockedCount = guides.filter((g) => isGuideUnlocked(g)).length;
    const nextLocked = guides.find((g) => !isGuideUnlocked(g));
    const seen = Array.isArray(state.seenUnlockedGuides) ? state.seenUnlockedGuides : [];

    const pill = document.getElementById('guides-stars-pill');
    const lbl = document.getElementById('guides-unlocked-label');
    const nextLbl = document.getElementById('guides-next-label');
    const fill = document.getElementById('guides-progress-fill');
    if (pill) pill.textContent = `⭐ ${totalStars}`;
    if (lbl) lbl.textContent = `📚 ${unlockedCount} de ${guides.length} guias liberados`;
    if (nextLbl) {
      if (nextLocked) {
        const missing = Math.max(1, (Number(nextLocked.unlockStars) || 0) - totalStars);
        nextLbl.textContent = `Próximo em +${missing} ⭐`;
      } else {
        nextLbl.textContent = '🎉 Todos liberados!';
      }
    }
    if (fill) {
      const pct = guides.length ? Math.round((unlockedCount / guides.length) * 100) : 0;
      fill.style.width = `${pct}%`;
    }

    const grid = document.getElementById('guides-grid');
    if (!grid) return;
    grid.innerHTML = '';

    guides.forEach((guide) => {
      const unlocked = isGuideUnlocked(guide);
      const isNew = unlocked && (Number(guide.unlockStars) || 0) > 0 && !seen.includes(guide.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'guide-card ' + (unlocked ? 'unlocked' : 'locked') + (isNew ? ' is-new' : '');

      const rightBadge = unlocked
        ? '<span class="guide-open-arrow">›</span>'
        : `<span class="guide-lock-pill">🔒 ${guide.unlockStars} ⭐</span>`;

      btn.innerHTML = `
        <div class="guide-card-icon">${unlocked ? guide.icon : '🔒'}</div>
        <div class="guide-card-info">
          <div class="guide-card-top">
            <span class="guide-code-pill">${guide.code}</span>
            ${isNew ? '<span class="guide-new-pill">✨ NOVO</span>' : ''}
          </div>
          <strong class="guide-card-title">${guide.title}</strong>
          <div class="guide-card-sub">${guide.subtitle}</div>
        </div>
        ${rightBadge}
      `;

      btn.addEventListener('click', () => {
        if (!unlocked) {
          const faltam = Math.max(1, (Number(guide.unlockStars) || 0) - totalStars);
          showToast(`🔒 Faltam ${faltam} ⭐ para desbloquear ${guide.code} (${guide.title}).`);
          return;
        }
        if (!seen.includes(guide.id)) {
          state.seenUnlockedGuides = [...seen, guide.id];
          window.AppStorage.save(state);
          updateGuidesNavBadge();
          renderGuides();
        }
        openGuideModal(guide);
      });

      grid.appendChild(btn);
    });
  }

  // v14.2 Guias Forma A: cada seção vira um botão grande; ao tocar, abre
  // só aquela parte num balão grande com rolagem própria. Sem frase de
  // ajuda embaixo dos botões — só os botões mesmo.
  function openGuideModal(guide) {
    const modal = document.getElementById('guide-modal');
    const titleEl = document.getElementById('guide-modal-title');
    const codeEl = document.getElementById('guide-modal-code');
    const body = document.getElementById('guide-modal-body');
    if (!modal || !body) return;

    if (titleEl) titleEl.textContent = `${guide.icon} ${guide.title}`;
    if (codeEl) codeEl.textContent = guide.code;

    if (guide.type === 'progress_map') {
      body.innerHTML = '';
      renderGuideProgressMap(body);
      body.scrollTop = 0;
      modal.classList.remove('hidden');
      return;
    }

    const sections = guide.sections || [];
    const hasTips = Boolean(guide.tips && Array.isArray(guide.tips.bullets) && guide.tips.bullets.length);

    function renderSectionButtons() {
      body.innerHTML = '';
      if (guide.intro) {
        const intro = document.createElement('div');
        intro.className = 'guide-intro-box';
        intro.textContent = guide.intro;
        body.appendChild(intro);
      }
      const list = document.createElement('div');
      list.className = 'guide-section-buttons';
      sections.forEach((sec, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'guide-section-btn';
        btn.innerHTML = `
          <span class="guide-section-btn-title">${escapeHtml(sec.title)}</span>
          <span class="guide-open-arrow" aria-hidden="true">›</span>
        `;
        btn.addEventListener('click', () => renderGuideSection(sec));
        list.appendChild(btn);
      });
      if (hasTips) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'guide-section-btn guide-section-btn-tips';
        btn.innerHTML = `
          <span class="guide-section-btn-title">⚠️ ${escapeHtml(guide.tips.title || 'Atenção')}</span>
          <span class="guide-open-arrow" aria-hidden="true">›</span>
        `;
        btn.addEventListener('click', () => renderGuideTips());
        list.appendChild(btn);
      }
      body.appendChild(list);
      body.scrollTop = 0;
    }

    function backButton() {
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn-back-dashboard guide-back-btn';
      back.textContent = '← Voltar às partes do guia';
      back.addEventListener('click', () => {
        window.AppSpeech.stop();
        renderSectionButtons();
      });
      return back;
    }

    function renderGuideSection(sec) {
      body.innerHTML = '';
      body.appendChild(backButton());
      const h = document.createElement('h3');
      h.className = 'guide-sec-title';
      h.textContent = sec.title;
      body.appendChild(h);

      if (sec.compactGrid) {
        const grid = document.createElement('div');
        grid.className = 'guide-num-grid';
        sec.rows.forEach((r) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'guide-num-item';
          item.innerHTML = `<span><strong>${escapeHtml(r[0])}</strong> • ${escapeHtml(r[1])}</span><span>🔊</span>`;
          item.addEventListener('click', () => window.AppSpeech.speak(r[1]));
          grid.appendChild(item);
        });
        body.appendChild(grid);
        body.scrollTop = 0;
        return;
      }

      const wrap = document.createElement('div');
      wrap.className = 'guide-table-wrap';
      const tbl = document.createElement('table');
      tbl.className = 'guide-table';

      const hasSpeak = typeof sec.speakCol === 'number';
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      sec.headers.forEach((hd) => {
        const th = document.createElement('th');
        th.textContent = hd;
        hr.appendChild(th);
      });
      if (hasSpeak) {
        const th = document.createElement('th');
        th.textContent = '🔊';
        th.style.width = '40px';
        hr.appendChild(th);
      }
      thead.appendChild(hr);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      sec.rows.forEach((r) => {
        const tr = document.createElement('tr');
        r.forEach((cell, cIdx) => {
          const td = document.createElement('td');
          if (cIdx === 0) {
            const strong = document.createElement('strong');
            strong.textContent = cell;
            td.appendChild(strong);
          } else {
            td.textContent = cell;
          }
          tr.appendChild(td);
        });
        if (hasSpeak) {
          const td = document.createElement('td');
          const sBtn = document.createElement('button');
          sBtn.type = 'button';
          sBtn.className = 'guide-speak-btn';
          sBtn.textContent = '🔊';
          const speakRaw = String(r[sec.speakCol] || '').split('/')[0].replace(/\(.*?\)/g, '').trim();
          sBtn.addEventListener('click', () => window.AppSpeech.speak(speakRaw));
          td.appendChild(sBtn);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      wrap.appendChild(tbl);
      body.appendChild(wrap);
      body.scrollTop = 0;
    }

    function renderGuideTips() {
      body.innerHTML = '';
      body.appendChild(backButton());
      const box = document.createElement('div');
      box.className = 'guide-tips-box';
      const title = document.createElement('strong');
      title.textContent = guide.tips.title || '💡 Dicas Práticas';
      box.appendChild(title);
      const ul = document.createElement('ul');
      guide.tips.bullets.forEach((b) => {
        const li = document.createElement('li');
        li.textContent = b;
        ul.appendChild(li);
      });
      box.appendChild(ul);
      body.appendChild(box);
      body.scrollTop = 0;
    }

    renderSectionButtons();
    modal.classList.remove('hidden');
  }

  function renderGuideProgressMap(container) {
    const catalog = window.SCENARIOS_CATALOG || [];
    const total = catalog.length || window.TOTAL_SCENARIOS;
    const completedCount = catalog.filter((s) => (state.completedLessons[s.id] || 0) >= 5).length;
    const pct = total ? Math.round((completedCount / total) * 100) : 0;

    const sum = document.createElement('div');
    sum.className = 'pmap-summary';
    sum.innerHTML = `
      <div style="font-size:1.55rem;font-weight:900;color:#fff;">${completedCount} / ${total} cenários dominados (${pct}%)</div>
      <p class="muted" style="margin-top:4px;font-size:0.78rem;">Cada cenário é marcado automaticamente ao conquistar 5 ⭐ no app.</p>
      <div class="goal-track" style="margin-top:10px;">
        <div class="goal-fill" style="width:${pct}%;background:linear-gradient(90deg,#22c55e,#3b82f6);"></div>
      </div>
    `;
    container.appendChild(sum);

    for (let lvl = 1; lvl <= window.TOTAL_LEVELS; lvl++) {
      const items = catalog.filter((s) => s.level === lvl);
      if (!items.length) continue;
      const doneInLvl = items.filter((s) => (state.completedLessons[s.id] || 0) >= 5).length;

      const block = document.createElement('div');
      block.className = 'pmap-level-block';
      block.innerHTML = `
        <div class="pmap-level-head">
          <span>Nível ${lvl} — ${window.LEVELS_META[lvl] || ''}</span>
          <span>${doneInLvl}/${items.length}</span>
        </div>
      `;

      const list = document.createElement('div');
      list.className = 'pmap-list';
      items.forEach((s) => {
        const stars = Math.min(5, Number(state.completedLessons[s.id]) || 0);
        const done = stars >= 5;
        const row = document.createElement('div');
        row.className = 'pmap-row' + (done ? ' done' : '');
        row.innerHTML = `
          <span class="pmap-check">${done ? '✅' : stars > 0 ? '🟡' : '⬜'}</span>
          <span class="pmap-title">${String(s.id).padStart(2, '0')}. ${s.emoji} ${s.title}</span>
          <span class="pmap-stars">${stars}/5 ⭐</span>
        `;
        list.appendChild(row);
      });

      block.appendChild(list);
      container.appendChild(block);
    }
  }

  /* ==================== TAB 5: AJUSTES, MEDALHAS E BACKUP ==================== */
  // ==================== RANKING SEMANAL (ATIVADO POR PADRÃO, OPCIONAL) ====================
  function bindRankingModal() {
    const closeBtn = document.getElementById('btn-close-ranking');
    const refreshBtn = document.getElementById('btn-refresh-ranking');
    const toggleBtn = document.getElementById('btn-ranking-toggle-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        document.getElementById('ranking-modal').classList.add('hidden');
      });
    }
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => loadRankingList());
    }
    if (toggleBtn) {
      toggleBtn.addEventListener('click', async () => {
        await setRankingOptIn(state.rankingOptIn === false);
        loadRankingList();
      });
    }
  }

  async function setRankingOptIn(enable) {
    const msgEl = document.getElementById('ranking-optin-msg');
    state.rankingOptIn = Boolean(enable);
    window.AppStorage.ensureWeeklyCycle(state);
    window.AppStorage.save(state);

    if (window.AppCloud && window.AppCloud.getUser() && navigator.onLine) {
      if (state.rankingOptIn) {
        const ok = await window.AppCloud.syncLeaderboard(state);
        if (msgEl) {
          msgEl.style.color = ok ? '#86efac' : '#fde68a';
          msgEl.textContent = ok
            ? '✅ Participação ativada no Ranking Semanal!'
            : '✅ Ativado no app! Rode o SQL da tabela weekly_leaderboard no Supabase para compartilhar com outros alunos.';
        }
      } else {
        await window.AppCloud.removeFromLeaderboard(state.weeklyWeekKey);
        if (msgEl) {
          msgEl.style.color = '#fde68a';
          msgEl.textContent = '🔒 Ranking desativado — seu nome ficou oculto.';
        }
      }
    } else if (msgEl) {
      msgEl.style.color = state.rankingOptIn ? '#86efac' : '#fde68a';
      msgEl.textContent = state.rankingOptIn
        ? '✅ Ranking ativado! Entre na sua conta na nuvem para disputar com outros alunos.'
        : '🔒 Ranking desativado.';
    }
    renderSettings();
    return true;
  }

  function clearRankingPeekTimers() {
    if (rankingPeekTimer) clearTimeout(rankingPeekTimer);
    if (rankingPeekCountdown) clearInterval(rankingPeekCountdown);
    rankingPeekTimer = null;
    rankingPeekCountdown = null;
    const cd = document.getElementById('home-ranking-countdown');
    if (cd) cd.classList.add('hidden');
  }

  function closeHomeRankingBubble() {
    clearRankingPeekTimers();
    const bubble = document.getElementById('home-ranking-bubble');
    const btn = document.getElementById('btn-open-ranking');
    if (bubble) bubble.classList.add('hidden');
    if (btn) {
      btn.classList.remove('active');
      btn.setAttribute('aria-expanded', 'false');
    }
  }

  function openHomeRankingBubble(maxRows = 5) {
    const bubble = document.getElementById('home-ranking-bubble');
    const btn = document.getElementById('btn-open-ranking');
    if (!bubble) return false;
    bubble.classList.remove('hidden');
    if (btn) {
      btn.classList.add('active');
      btn.setAttribute('aria-expanded', 'true');
    }
    loadHomeRankingBubble(maxRows);
    return true;
  }

  function toggleHomeRankingBubble() {
    const bubble = document.getElementById('home-ranking-bubble');
    if (!bubble) {
      openRankingModal();
      return;
    }
    // Toque manual no troféu: cancela o fechamento automático do balão.
    clearRankingPeekTimers();
    if (bubble.classList.contains('hidden')) {
      openHomeRankingBubble(5);
    } else {
      closeHomeRankingBubble();
    }
  }

  // v13.7: ao abrir o app, o balão sai do troféu, mostra o ranking por 3s e fecha sozinho.
  function scheduleRankingPeek() {
    if (rankingPeekDone) return;
    setTimeout(() => {
      const home = document.getElementById('view-dashboard');
      if (!home || !home.classList.contains('active')) return;
      // Primeira entrada: o balão de cadastro vem primeiro; o do ranking
      // aparece depois que a pessoa se cadastrar ou tocar em "Agora não".
      const authBubble = document.getElementById('home-auth-bubble');
      if (authBubble && !authBubble.classList.contains('hidden')) return;
      rankingPeekDone = true;
      if (!openHomeRankingBubble(3)) return;
      const cd = document.getElementById('home-ranking-countdown');
      let left = 3;
      if (cd) {
        cd.textContent = left + 's';
        cd.classList.remove('hidden');
      }
      rankingPeekCountdown = setInterval(() => {
        left--;
        if (cd && left > 0) cd.textContent = left + 's';
      }, 1000);
      rankingPeekTimer = setTimeout(closeHomeRankingBubble, 3000);
      // Se o aluno tocar no balão, ele fica aberto para ler com calma.
      const bubble = document.getElementById('home-ranking-bubble');
      if (bubble) {
        bubble.addEventListener('pointerdown', clearRankingPeekTimers, { once: true });
      }
    }, 700);
  }

  async function loadHomeRankingBubble(maxRows = 5) {
    await populateRankingTarget({
      weekEl: document.getElementById('home-ranking-week'),
      myEl: document.getElementById('home-ranking-mystats'),
      listEl: document.getElementById('home-ranking-list'),
      motivationEl: document.getElementById('home-ranking-motivation'),
      maxRows
    });
  }

  function openRankingModal() {
    closeHomeRankingBubble();
    window.AppStorage.ensureWeeklyCycle(state);
    document.getElementById('ranking-modal').classList.remove('hidden');
    loadRankingList();
  }

  function renderLocalRankingCard(listEl, noteText) {
    const myName = (window.AppCloud ? window.AppCloud.getUserName(state) : state.userName) || 'Você';
    const firstName = myName.split(/\s+/)[0].slice(0, 18);
    listEl.innerHTML = '';
    if (state.rankingOptIn !== false) {
      const row = document.createElement('div');
      row.className = 'ranking-row me';
      row.innerHTML = `
        <span class="ranking-rank">🥇</span>
        <span class="ranking-name">${firstName} (Você)</span>
        <span class="ranking-score">
          <span style="color:var(--yellow);">⭐ ${state.weeklyStars || 0}</span>
          <span style="color:#fb923c;">🔥 ${state.streak || 0}</span>
        </span>
      `;
      listEl.appendChild(row);
    }
    if (noteText) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.style.cssText = 'text-align:center;margin-top:10px;font-size:0.78rem;';
      p.textContent = noteText;
      listEl.appendChild(p);
    }
  }

  function setRankingMotivation(motivationEl, text) {
    if (!motivationEl) return;
    if (text) {
      motivationEl.textContent = text;
      motivationEl.classList.remove('hidden');
    } else {
      motivationEl.textContent = '';
      motivationEl.classList.add('hidden');
    }
  }

  async function populateRankingTarget({ weekEl, myEl, hintEl, listEl, toggleBtn, motivationEl, maxRows = 0 }) {
    window.AppStorage.ensureWeeklyCycle(state);
    const weekKey = state.weeklyWeekKey;
    const isOptIn = state.rankingOptIn !== false;

    if (weekEl) weekEl.textContent = `Semana ${weekKey} • Reinicia toda segunda-feira`;
    if (myEl) myEl.textContent = `⭐ ${state.weeklyStars || 0} estrelas esta semana • 🔥 ${state.streak || 0}d`;
    if (hintEl) {
      hintEl.textContent = isOptIn
        ? '🌍 Ativado: apenas seu primeiro nome e estrelas da semana aparecem.'
        : '🔒 Desativado: seu nome está oculto no ranking.';
    }
    if (toggleBtn) {
      toggleBtn.textContent = isOptIn
        ? '🔒 Desativar minha exibição no Ranking'
        : '🌍 Reativar minha participação no Ranking';
    }

    if (!listEl) return;
    listEl.innerHTML = `<p class="muted" style="text-align:center;padding:14px;">Carregando ranking da semana...</p>`;

    if (!window.AppCloud || !window.AppCloud.isConfigured() || !navigator.onLine) {
      renderLocalRankingCard(listEl, '📡 Modo offline: conecte-se à internet para ver os outros alunos.');
      setRankingMotivation(motivationEl, '⭐ Some estrelas esta semana e suba no ranking!');
      return;
    }

    const meUser = window.AppCloud.getUser();
    if (meUser && isOptIn) {
      await window.AppCloud.syncLeaderboard(state).catch(() => {});
    }

    const res = await window.AppCloud.fetchWeeklyLeaderboard(weekKey);
    if (!res.ok) {
      renderLocalRankingCard(
        listEl,
        '⚙️ Para ver outros alunos na nuvem, execute o arquivo supabase-v12-setup.sql no SQL Editor do Supabase.'
      );
      setRankingMotivation(motivationEl, '⭐ Some estrelas esta semana e suba no ranking!');
      return;
    }

    if (!res.rows.length) {
      renderLocalRankingCard(
        listEl,
        meUser ? 'Você é o primeiro desta semana! Continue somando estrelas.' : 'Entre na sua conta na nuvem para publicar sua pontuação no ranking global.'
      );
      setRankingMotivation(
        motivationEl,
        meUser
          ? '🥇 Você está em 1º lugar — continue somando estrelas!'
          : '⭐ Entre na conta e some estrelas para disputar o 1º lugar!'
      );
      return;
    }

    const myId = meUser ? meUser.id : null;
    const medals = ['🥇', '🥈', '🥉'];
    listEl.innerHTML = '';

    const rowsToShow = maxRows > 0 ? res.rows.slice(0, maxRows) : res.rows;
    rowsToShow.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = 'ranking-row' + (myId && r.user_id === myId ? ' me' : '');
      const pos = medals[idx] || `#${idx + 1}`;
      row.innerHTML = `
        <span class="ranking-rank">${pos}</span>
        <span class="ranking-name">${r.display_name || 'Aluno'}${myId && r.user_id === myId ? ' (Você)' : ''}</span>
        <span class="ranking-score">
          <span style="color:var(--yellow);">⭐ ${r.weekly_stars || 0}</span>
          <span style="color:#fb923c;">🔥 ${r.streak || 0}</span>
        </span>
      `;
      listEl.appendChild(row);
    });

    if (maxRows > 0 && myId) {
      const myIdx = res.rows.findIndex((r) => r.user_id === myId);
      if (myIdx >= maxRows) {
        const me = res.rows[myIdx];
        const row = document.createElement('div');
        row.className = 'ranking-row me';
        row.innerHTML = `
          <span class="ranking-rank">#${myIdx + 1}</span>
          <span class="ranking-name">${me.display_name || 'Você'} (Você)</span>
          <span class="ranking-score">
            <span style="color:var(--yellow);">⭐ ${me.weekly_stars || 0}</span>
            <span style="color:#fb923c;">🔥 ${me.streak || 0}</span>
          </span>
        `;
        listEl.appendChild(row);
      }
    }

    // Frase motivadora do balão (dados reais do ranking semanal)
    if (motivationEl) {
      const myIdx = myId ? res.rows.findIndex((r) => r.user_id === myId) : -1;
      if (myIdx === 0) {
        setRankingMotivation(motivationEl, '🥇 Você está em 1º lugar — defenda a liderança!');
      } else if (myIdx > 0) {
        const above = res.rows[myIdx - 1];
        const diff = Math.max(1, (Number(above.weekly_stars) || 0) - (Number(res.rows[myIdx].weekly_stars) || 0) + 1);
        const aboveName = String(above.display_name || 'o aluno acima').split(/\s+/)[0];
        setRankingMotivation(
          motivationEl,
          `🔥 Você está em ${myIdx + 1}º — faltam ${diff} ⭐ para passar ${aboveName}!`
        );
      } else {
        setRankingMotivation(motivationEl, '⭐ Some estrelas esta semana para entrar na disputa!');
      }
    }
  }

  async function loadRankingList() {
    await populateRankingTarget({
      weekEl: document.getElementById('ranking-modal-week'),
      myEl: document.getElementById('ranking-modal-mystats'),
      hintEl: document.getElementById('ranking-modal-optin-hint'),
      listEl: document.getElementById('ranking-list'),
      toggleBtn: document.getElementById('btn-ranking-toggle-modal'),
      maxRows: 0
    });
  }

  function renderMedals() {
    const grid = document.getElementById('medals-grid');
    grid.innerHTML = '';
    for (let lvl = 1; lvl <= window.TOTAL_LEVELS; lvl++) {
      const m = window.MEDALS_META[lvl];
      const score = (state.completedCheckpoints && state.completedCheckpoints[lvl]) || 0;
      const earned = score >= 75;
      const div = document.createElement('div');
      div.className = 'medal-item ' + (earned ? 'earned' : 'locked');
      div.innerHTML = `
        <span style="font-size:1.5rem;">${m.icon}</span>
        <div>
          <strong style="display:block;">${m.name}</strong>
          <span class="muted">Nível ${lvl} ${earned ? `• ${score}% • 📲` : '• Bloqueada'}</span>
        </div>
      `;
      if (earned) {
        div.addEventListener('click', () => {
          openAchievementShareCard({
            medalIcon: m.icon,
            badgeLabel: 'CHECKPOINT DESBLOQUEADO!',
            headline: `Medalha ${m.name}`,
            subtitle: `Nível ${lvl} — ${window.LEVELS_META[lvl] || ''}`,
            stat1Label: 'PRECISÃO',
            stat1Value: `${score}%`,
            levelNum: lvl,
            streak: state.streak,
            totalStars: window.AppStorage.getTotalStars(state),
            userName: window.AppCloud ? window.AppCloud.getUserName(state) : state.userName,
            shareText: `🏆 Desbloqueei a medalha ${m.name} (Nível ${lvl}) com ${score}% de acerto no FalaFácil! 🔥`
          });
        });
      }
      grid.appendChild(div);
    }
  }

  function bindSettings() {
    document.getElementById('select-accent').addEventListener('change', (e) => {
      state.accent = e.target.value;
      state.voiceFemale1 = '';
      state.voiceFemale2 = '';
      state.voiceMale1 = '';
      state.voiceMale2 = '';
      window.AppStorage.save(state);
      renderVoicePickers();
      window.AppSpeech.speak('Hello! Nice to meet you.', { gender: state.voiceGender, slot: 1 });
    });
    document.getElementById('select-voice-gender').addEventListener('change', (e) => {
      state.voiceGender = e.target.value;
      window.AppStorage.save(state);
      updateLessonVoiceButton();
      window.AppSpeech.speak('Hello! Nice to meet you.', { gender: state.voiceGender, slot: 1 });
    });

    const dlgAudioSel = document.getElementById('select-dialogue-audio');
    if (dlgAudioSel) {
      dlgAudioSel.addEventListener('change', (e) => {
        state.dialogueAudioEnabled = e.target.value === 'on';
        window.AppStorage.save(state);
        showToast(state.dialogueAudioEnabled
          ? '🎧 Áudio Neural de estúdio ativado nos diálogos!'
          : '🔊 Usando apenas vozes do aparelho nos diálogos.');
      });
    }

    const voiceSelectMap = [
      ['select-voice-f1', 'voiceFemale1', 'female', 1],
      ['select-voice-f2', 'voiceFemale2', 'female', 2],
      ['select-voice-m1', 'voiceMale1', 'male', 1],
      ['select-voice-m2', 'voiceMale2', 'male', 2]
    ];
    voiceSelectMap.forEach(([elId, stateKey, gender, slot]) => {
      const sel = document.getElementById(elId);
      if (!sel) return;
      sel.addEventListener('change', (e) => {
        state[stateKey] = e.target.value;
        window.AppStorage.save(state);
        const sample = slot === 1
          ? 'Hi! Welcome to FalaFácil. Nice to meet you!'
          : 'Great to meet you too! Let us practice English together.';
        window.AppSpeech.speak(sample, { gender, slot });
      });
    });

    document.querySelectorAll('.btn-test-voice').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gender = btn.dataset.testGender === 'male' ? 'male' : 'female';
        const slot = Number(btn.dataset.testSlot) === 2 ? 2 : 1;
        const sample = gender === 'female'
          ? (slot === 1 ? 'Hi! I am female voice one. How are you today?' : 'Hello! I am female voice two for our conversation.')
          : (slot === 1 ? 'Hi! I am male voice one. Nice to meet you!' : 'Hey there! I am male voice two for our dialogue.');
        window.AppSpeech.speak(sample, { gender, slot });
      });
    });

    const refreshVoicesBtn = document.getElementById('btn-refresh-voices');
    if (refreshVoicesBtn) {
      refreshVoicesBtn.addEventListener('click', () => {
        const list = window.AppSpeech.refreshVoices();
        renderVoicePickers();
        showToast(`🎙️ ${list.length} voz(es) em inglês detectada(s) no aparelho.`);
      });
    }

    if (window.AppSpeech && typeof window.AppSpeech.onVoicesUpdated === 'function') {
      window.AppSpeech.onVoicesUpdated(() => renderVoicePickers());
    }
    document.getElementById('select-goal').addEventListener('change', (e) => {
      state.dailyGoal = Number(e.target.value);
      window.AppStorage.save(state);
      renderTopBar();
    });
    document.getElementById('select-rate').addEventListener('change', (e) => {
      state.rate = Number(e.target.value);
      window.AppStorage.save(state);
    });

    const sfxSel = document.getElementById('select-sfx');
    if (sfxSel) {
      sfxSel.addEventListener('change', (e) => {
        state.sfxEnabled = e.target.value === 'on';
        window.AppStorage.save(state);
        if (state.sfxEnabled) sfxCoin();
      });
    }

    // ESCUDO DE OFENSIVA (ATIVADO POR PADRÃO)
    const shieldSel = document.getElementById('select-shield-enabled');
    if (shieldSel) {
      shieldSel.addEventListener('change', (e) => {
        state.shieldEnabled = e.target.value === 'on';
        window.AppStorage.save(state);
        renderTopBar();
        renderSettings();
        showToast(state.shieldEnabled ? '🛡️ Escudo de Ofensiva ativado!' : 'Escudo de Ofensiva desativado.');
      });
    }

    // CARTÃO COMPARTILHÁVEL (ATIVADO POR PADRÃO + BOTÃO DE TESTE/COMPARTILHAR)
    const shareSel = document.getElementById('select-share-enabled');
    if (shareSel) {
      shareSel.addEventListener('change', (e) => {
        state.shareCardEnabled = e.target.value === 'on';
        window.AppStorage.save(state);
        showToast(state.shareCardEnabled ? '📲 Cartão de Conquista ativado!' : 'Cartão de Conquista desativado.');
      });
    }
    const btnShareProgress = document.getElementById('btn-share-progress-card');
    if (btnShareProgress) {
      btnShareProgress.addEventListener('click', openProgressOrLatestMedalCard);
    }

    // REVISÃO ESPAÇADA (ATIVADA POR PADRÃO + BOTÃO REVISAR AGORA)
    const reviewSel = document.getElementById('select-review-enabled');
    if (reviewSel) {
      reviewSel.addEventListener('change', (e) => {
        state.spacedReviewEnabled = e.target.value === 'on';
        window.AppStorage.save(state);
        renderTrail();
        renderSettings();
        showToast(state.spacedReviewEnabled ? '🧠 Revisão Espaçada ativada!' : 'Revisão Espaçada desativada.');
      });
    }
    const btnReviewNow = document.getElementById('btn-start-review-now');
    if (btnReviewNow) {
      btnReviewNow.addEventListener('click', () => {
        const due = getDueReviewScenarios();
        if (due.length) {
          startSpacedReview(due[0]);
          return;
        }
        const completedScens = loadedScenarios.filter((s) => (state.completedLessons[s.id] || 0) >= 5);
        if (completedScens.length) {
          startSpacedReview(completedScens[0]);
        } else if (loadedScenarios.length) {
          startSpacedReview(loadedScenarios[0]);
        } else {
          showToast('Baixe o Nível 1 primeiro para revisar.');
        }
      });
    }

    // RANKING SEMANAL (ATIVADO POR PADRÃO)
    const rankOptSel = document.getElementById('select-ranking-optin');
    if (rankOptSel) {
      rankOptSel.addEventListener('change', (e) => {
        setRankingOptIn(e.target.value === 'on');
      });
    }
    const btnSettingsRank = document.getElementById('btn-settings-open-ranking');
    if (btnSettingsRank) {
      btnSettingsRank.addEventListener('click', openRankingModal);
    }

    // NOTIFICAÇÕES DIÁRIAS (ATIVADAS POR PADRÃO)
    const notifSel = document.getElementById('select-notif-enabled');
    const notifT1 = document.getElementById('input-notif-time-1');
    const notifT2 = document.getElementById('input-notif-time-2');
    const btnSaveNotif = document.getElementById('btn-save-notif');
    const btnTestNotif = document.getElementById('btn-test-notif');
    const notifMsg = document.getElementById('notif-msg');

    async function saveNotificationSettings() {
      const enabled = notifSel ? notifSel.value === 'on' : true;
      const times = [];
      if (notifT1 && notifT1.value) times.push(notifT1.value);
      if (notifT2 && notifT2.value && !times.includes(notifT2.value)) times.push(notifT2.value);
      if (!times.length) times.push('20:00');

      state.notifEnabled = enabled;
      state.notifTimes = times;
      window.AppStorage.save(state);

      if (enabled) {
        const res = await requestAndSyncNotifications(true);
        renderHomeNotifPrompt();
        if (res.ok) {
          sfxCoin();
          if (notifMsg) {
            notifMsg.style.color = '#86efac';
            notifMsg.textContent = `✅ Notificações ativadas para ${times.join(' e ')}!`;
          }
        } else if (notifMsg) {
          notifMsg.style.color = '#fde68a';
          notifMsg.textContent = `⏰ Horários (${times.join(' e ')}) salvos! Permita notificações do FalaFácil nas configurações do Android.`;
        }
      } else {
        if (window.AppCloud && window.AppCloud.getUser()) {
          window.AppCloud.savePushPreferences({ enabled: false, times, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Maputo' });
        }
        renderHomeNotifPrompt();
        if (notifMsg) {
          notifMsg.style.color = '#fde68a';
          notifMsg.textContent = '🔕 Notificações diárias desativadas.';
        }
      }
    }

    if (notifSel) notifSel.addEventListener('change', saveNotificationSettings);
    if (btnSaveNotif) btnSaveNotif.addEventListener('click', saveNotificationSettings);
    if (btnTestNotif) {
      btnTestNotif.addEventListener('click', async () => {
        const auth = await requestAndSyncNotifications(true);
        renderHomeNotifPrompt();
        const name = state.userName ? `, ${state.userName}` : '';
        const body = state.streak > 0
          ? `Hora do treino${name}! Proteja sua ofensiva de 🔥 ${state.streak} dias.`
          : `Hora de praticar 5 minutos de inglês na prática${name}!`;
        const res = auth.ok
          ? await fireDeviceNotification('🔔 FalaFácil — Lembrete Diário', body)
          : { ok: false, reason: 'Permissão de notificação bloqueada no Android.' };

        if (res.ok) {
          sfxCoin();
          if (notifMsg) {
            notifMsg.style.color = '#86efac';
            notifMsg.textContent = '✅ Notificação enviada! Confira na barra do seu celular.';
          }
        } else {
          showToast('🔔 ' + body);
          if (notifMsg) {
            notifMsg.style.color = '#fde68a';
            notifMsg.textContent = '⚠️ ' + res.reason + ' (Exibimos o aviso dentro do app como teste.)';
          }
        }
      });
    }

    // CONTA NA NUVEM (SUPABASE)
    const cloudMsg = document.getElementById('cloud-msg');
    const cloudName = document.getElementById('cloud-name');
    const cloudEmail = document.getElementById('cloud-email');
    const cloudPass = document.getElementById('cloud-password');

    async function handleCloudAuth(mode) {
      const name = cloudName ? (cloudName.value || '').trim() : '';
      const email = (cloudEmail.value || '').trim();
      const pass = cloudPass.value || '';
      if (mode === 'signup' && !name) {
        cloudMsg.style.color = '#fca5a5';
        cloudMsg.textContent = 'Digite seu nome para aparecer no aplicativo.';
        return;
      }
      if (!email || pass.length < 6) {
        cloudMsg.style.color = '#fca5a5';
        cloudMsg.textContent = 'Informe um e-mail válido e senha de pelo menos 6 caracteres.';
        return;
      }
      cloudMsg.style.color = '#fde68a';
      cloudMsg.textContent = mode === 'signup' ? 'Criando conta...' : 'Entrando...';
      try {
        if (mode === 'signup') {
          await window.AppCloud.signUp(email, pass, name);
          state.userName = name;
        } else {
          await window.AppCloud.signIn(email, pass);
          if (name) state.userName = name;
        }

        cloudPass.value = '';
        cloudMsg.style.color = '#fde68a';
        cloudMsg.textContent = 'Sincronizando seu progresso...';
        state = await window.AppCloud.syncNow(state);
        const resolvedName = window.AppCloud.getUserName(state);
        if (resolvedName) state.userName = resolvedName;
        window.AppStorage.save(state, true);
        sfxCoin();
        cloudMsg.style.color = '#86efac';
        cloudMsg.textContent = '✅ Conectado e progresso sincronizado na nuvem!';
        renderTopBar();
        renderTrail();
        renderSettings();
      } catch (err) {
        cloudMsg.style.color = '#fca5a5';
        cloudMsg.textContent = '❌ ' + (err.message || 'Erro ao conectar.');
      }
    }

    const btnSaveProfileName = document.getElementById('btn-save-profile-name');
    const profileNameInput = document.getElementById('cloud-profile-name');
    if (btnSaveProfileName && profileNameInput) {
      btnSaveProfileName.addEventListener('click', () => {
        const newName = (profileNameInput.value || '').trim();
        if (!newName) {
          cloudMsg.style.color = '#fca5a5';
          cloudMsg.textContent = 'Digite um nome antes de salvar.';
          return;
        }
        state.userName = newName;
        window.AppStorage.save(state);
        sfxCoin();
        cloudMsg.style.color = '#86efac';
        cloudMsg.textContent = `✅ Nome salvo como "${newName}"!`;
        renderTrail();
        renderCloudPanel();
      });
    }

    const btnSignIn = document.getElementById('btn-cloud-signin');
    const btnSignUp = document.getElementById('btn-cloud-signup');
    const btnSyncNow = document.getElementById('btn-cloud-sync');
    const btnSignOut = document.getElementById('btn-cloud-signout');

    if (btnSignIn) btnSignIn.addEventListener('click', () => handleCloudAuth('signin'));
    if (btnSignUp) btnSignUp.addEventListener('click', () => handleCloudAuth('signup'));

    if (btnSyncNow) {
      btnSyncNow.addEventListener('click', async () => {
        if (!navigator.onLine) {
          cloudMsg.style.color = '#fca5a5';
          cloudMsg.textContent = '⚠️ Sem internet no momento.';
          return;
        }
        cloudMsg.style.color = '#fde68a';
        cloudMsg.textContent = 'Sincronizando com o Supabase...';
        try {
          state = await window.AppCloud.syncNow(state);
          window.AppStorage.save(state, true);
          sfxCoin();
          cloudMsg.style.color = '#86efac';
          cloudMsg.textContent = `✅ Sincronizado às ${window.AppCloud.getLastSyncText()}!`;
          renderTopBar();
          renderTrail();
          renderSettings();
        } catch (err) {
          cloudMsg.style.color = '#fca5a5';
          cloudMsg.textContent = '❌ Erro ao sincronizar. Verifique sua tabela no Supabase.';
        }
      });
    }

    if (btnSignOut) {
      btnSignOut.addEventListener('click', async () => {
        await window.AppCloud.signOut();
        authBubbleDismissed = false;
        cloudMsg.style.color = '#fde68a';
        cloudMsg.textContent = 'Você saiu da conta. Seu progresso local continua salvo neste aparelho.';
        renderTrail();
        renderCloudPanel();
      });
    }

    // ATUALIZAÇÃO MANUAL SEGURA (mantém todo o progresso salvo no LocalStorage)
    const forceUpdateBtn = document.getElementById('btn-force-update');
    const updateMsg = document.getElementById('update-msg');
    if (forceUpdateBtn) {
      forceUpdateBtn.addEventListener('click', async () => {
        if (!navigator.onLine) {
          updateMsg.style.color = '#fca5a5';
          updateMsg.textContent = '⚠️ Conecte-se à internet para verificar atualizações.';
          return;
        }
        forceUpdateBtn.disabled = true;
        forceUpdateBtn.textContent = 'Atualizando...';
        updateMsg.style.color = '#fde68a';
        updateMsg.textContent = 'Limpando cache antigo e buscando a versão mais nova...';

        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const reg of regs) {
              await reg.update().catch(() => {});
              if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          }
          for (let lvl = 1; lvl <= window.TOTAL_LEVELS; lvl++) {
            if (window.AppStorage.isLevelDownloaded(lvl)) {
              await downloadLevel(lvl, true, true);
            }
          }
          window.AppStorage.setDataVersion();
          updateMsg.style.color = '#86efac';
          updateMsg.textContent = '✅ Tudo atualizado! Recarregando aplicativo...';
          setTimeout(() => {
            window.location.replace('/?updated=' + Date.now());
          }, 500);
        } catch (err) {
          forceUpdateBtn.disabled = false;
          forceUpdateBtn.textContent = '🔄 Verificar e aplicar atualização agora';
          updateMsg.style.color = '#fca5a5';
          updateMsg.textContent = '⚠️ Erro ao atualizar. Tente novamente.';
        }
      });
    }

    // BACKUP MANUAL (SOMENTE CÓDIGO)
    const backupMsg = document.getElementById('backup-msg');
    document.getElementById('btn-copy-code').addEventListener('click', async () => {
      const code = window.AppStorage.exportBackupCode(state);
      try {
        await navigator.clipboard.writeText(code);
        backupMsg.style.color = '#86efac';
        backupMsg.textContent = '✅ Código copiado! Cole no seu WhatsApp ou notas para guardar.';
      } catch {
        prompt('Copie seu código de backup:', code);
      }
    });

    document.getElementById('btn-restore-code').addEventListener('click', () => {
      const input = document.getElementById('restore-code-input');
      try {
        state = window.AppStorage.importBackupCode(input.value);
        input.value = '';
        backupMsg.style.color = '#86efac';
        backupMsg.textContent = '✅ Progresso restaurado com sucesso!';
        renderTopBar();
        renderTrail();
        renderSettings();
      } catch {
        backupMsg.style.color = '#fca5a5';
        backupMsg.textContent = '❌ Código de backup inválido.';
      }
    });

    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      if (confirm('Tem certeza que deseja apagar todo o seu progresso?')) {
        state = window.AppStorage.reset();
        currentModule = 'iniciante';
        currentLevel = 1;
        renderTopBar();
        renderTrail();
        renderPhrasebook();
        renderSettings();
      }
    });

    // Senha escondida nos Ajustes: 5 toques em "FalaFácil v9.0"
    let devTaps = 0;
    let devTapTimer = null;
    const versionTrigger = document.getElementById('app-version-trigger');
    const devPanel = document.getElementById('dev-unlock-panel');
    const devInput = document.getElementById('dev-password-input');
    const devMsg = document.getElementById('dev-msg');

    versionTrigger.addEventListener('click', () => {
      devTaps++;
      clearTimeout(devTapTimer);
      devTapTimer = setTimeout(() => { devTaps = 0; }, 2000);
      if (devTaps >= 5) {
        devTaps = 0;
        devPanel.classList.toggle('hidden');
        renderDevPanel();
      }
    });

    function tryUnlockDev() {
      const code = (devInput.value || '').trim().toLowerCase();
      if (code === 'falafacil2026') {
        state.unlockAll = true;
        window.AppStorage.save(state);
        devInput.value = '';
        devMsg.style.color = '#86efac';
        devMsg.textContent = `✅ Todos os ${window.TOTAL_SCENARIOS} cenários e ${window.TOTAL_LEVELS} níveis foram desbloqueados para teste!`;
        renderDevPanel();
        renderTrail();
        updateGuidesNavBadge();
      } else {
        devMsg.style.color = '#fca5a5';
        devMsg.textContent = '❌ Senha incorreta.';
      }
    }

    document.getElementById('btn-dev-unlock').addEventListener('click', tryUnlockDev);
    devInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlockDev(); });

    document.getElementById('btn-dev-lock').addEventListener('click', () => {
      state.unlockAll = false;
      window.AppStorage.save(state);
      devMsg.style.color = '#fde68a';
      devMsg.textContent = '🔒 Modo teste desativado. Bloqueio normal restaurado.';
      renderDevPanel();
      renderTrail();
    });
  }

  function renderDevPanel() {
    const devPanel = document.getElementById('dev-unlock-panel');
    const pwRow = document.getElementById('dev-password-row');
    const lockBtn = document.getElementById('btn-dev-lock');
    const statusText = document.getElementById('dev-status-text');

    if (state.unlockAll) {
      devPanel.classList.remove('hidden');
      pwRow.classList.add('hidden');
      lockBtn.classList.remove('hidden');
      statusText.textContent = `Modo Teste ATIVO — todas as ${window.TOTAL_SCENARIOS} lições e ${window.TOTAL_LEVELS} níveis estão liberados.`;
    } else {
      pwRow.classList.remove('hidden');
      lockBtn.classList.add('hidden');
      statusText.textContent = 'Digite a senha para liberar todas as lições e níveis.';
    }
  }

  function renderCloudPanel() {
    const notCfg = document.getElementById('cloud-not-configured');
    const loggedOut = document.getElementById('cloud-logged-out');
    const loggedIn = document.getElementById('cloud-logged-in');
    const nameEl = document.getElementById('cloud-user-name-display');
    const emailEl = document.getElementById('cloud-user-email');
    const profileInput = document.getElementById('cloud-profile-name');
    if (!notCfg || !loggedOut || !loggedIn) return;

    if (!window.AppCloud || !window.AppCloud.isConfigured()) {
      notCfg.classList.remove('hidden');
      loggedOut.classList.add('hidden');
      loggedIn.classList.add('hidden');
      return;
    }

    notCfg.classList.add('hidden');
    const user = window.AppCloud.getUser();
    if (user) {
      loggedOut.classList.add('hidden');
      loggedIn.classList.remove('hidden');
      const displayName = window.AppCloud.getUserName(state);
      if (nameEl) nameEl.textContent = displayName ? `👋 ${displayName}` : 'Aluno FalaFácil';
      if (emailEl) emailEl.textContent = user.email || 'Conta conectada';
      if (profileInput && document.activeElement !== profileInput) {
        profileInput.value = displayName;
      }
    } else {
      loggedOut.classList.remove('hidden');
      loggedIn.classList.add('hidden');
    }
  }

  function renderVoicePickers() {
    if (!window.AppSpeech || typeof window.AppSpeech.getAvailableVoices !== 'function') return;
    const accent = state.accent || 'en-US';
    const { all, female, male } = window.AppSpeech.getAvailableVoices(accent);

    const countEl = document.getElementById('voices-count-label');
    if (countEl) {
      countEl.textContent = all.length
        ? `🎙️ ${all.length} voz(es) em inglês encontrada(s) neste aparelho`
        : '⚠️ Nenhuma voz em inglês listada ainda — toque em Atualizar ou instale abaixo.';
    }

    const fillSelect = (elId, voicesList, currentVal, fallbackLabel) => {
      const sel = document.getElementById(elId);
      if (!sel) return;
      sel.innerHTML = '';
      const autoOpt = document.createElement('option');
      autoOpt.value = '';
      autoOpt.textContent = fallbackLabel;
      sel.appendChild(autoOpt);

      const seen = new Set();
      const ordered = [...voicesList, ...all];
      ordered.forEach((v) => {
        if (!v || seen.has(v.voiceURI)) return;
        seen.add(v.voiceURI);
        const opt = document.createElement('option');
        opt.value = v.voiceURI;
        const cleanName = (v.name || 'Voz').replace(/Microsoft |Google /gi, '').slice(0, 32);
        const langTag = (v.lang || 'en').replace('_', '-');
        opt.textContent = `${cleanName} (${langTag})`;
        sel.appendChild(opt);
      });

      sel.value = currentVal && seen.has(currentVal) ? currentVal : '';
    };

    fillSelect('select-voice-f1', female, state.voiceFemale1, '✨ Automática (Feminina 1)');
    fillSelect('select-voice-f2', female, state.voiceFemale2, '✨ Automática (Feminina 2)');
    fillSelect('select-voice-m1', male, state.voiceMale1, '✨ Automática (Masculina 1)');
    fillSelect('select-voice-m2', male, state.voiceMale2, '✨ Automática (Masculina 2)');

    const stepsEl = document.getElementById('hd-voice-steps');
    const playBtn = document.getElementById('btn-playstore-tts');
    if (stepsEl) {
      const ua = navigator.userAgent || '';
      const isAndroid = /Android/i.test(ua);
      const isIOS = /iPhone|iPad|iPod/i.test(ua);

      if (isAndroid) {
        stepsEl.innerHTML =
          'No <strong>Android</strong>: abra <strong>Configurações → Acessibilidade → Conversão de texto em voz</strong> → toque na engrenagem do <strong>Google</strong> → <strong>Instalar dados de voz → Inglês (EUA)</strong> e baixe os pacotes de alta definição. Depois volte aqui e toque em <strong>🔄 Atualizar</strong>.';
        if (playBtn) playBtn.classList.remove('hidden');
      } else if (isIOS) {
        stepsEl.innerHTML =
          'No <strong>iPhone / iPad</strong>: abra <strong>Ajustes → Acessibilidade → Conteúdo Falado → Vozes → Inglês</strong> e baixe as vozes <strong>Aprimoradas (Enhanced / Siri)</strong>. Depois reabra o app e toque em <strong>🔄 Atualizar</strong>.';
        if (playBtn) playBtn.classList.add('hidden');
      } else {
        stepsEl.innerHTML =
          'No <strong>Windows / PC</strong>: use o <strong>Microsoft Edge</strong> para liberar automaticamente dezenas de vozes <strong>Online (Natural)</strong> gratuitas, ou no Android atualize o app <strong>Vozes do Google</strong> na Play Store.';
        if (playBtn) playBtn.classList.remove('hidden');
      }
    }
  }

  function renderSettings() {
    window.AppStorage.ensureWeeklyCycle(state);
    const completed = Object.values(state.completedLessons).filter((v) => v >= 5).length;
    const lessonStars = Object.values(state.completedLessons).reduce((a, b) => a + Math.min(5, b), 0);
    const bonusStars = Number(state.bonusStars) || 0;
    const totalStars = lessonStars + bonusStars;

    document.getElementById('stat-scenarios').textContent = `${completed}/${window.TOTAL_SCENARIOS}`;
    document.getElementById('stat-stars').textContent = bonusStars > 0
      ? `${totalStars} (+${bonusStars}🔥)`
      : `${lessonStars}/${window.TOTAL_SCENARIOS * 5}`;
    document.getElementById('stat-favs').textContent = state.favorites.length;

    // Escudo de Ofensiva & Bônus
    const shieldEnabled = state.shieldEnabled !== false;
    const shields = Number(state.streakShields) || 0;
    const shieldSel = document.getElementById('select-shield-enabled');
    const shieldPill = document.getElementById('shield-badge-pill');
    const shieldTxt = document.getElementById('shield-status-text');
    if (shieldSel) shieldSel.value = shieldEnabled ? 'on' : 'off';
    if (shieldPill) {
      shieldPill.textContent = !shieldEnabled ? '🛡️ Desativado' : shields > 0 ? `🛡️ ${shields} escudo ativo` : '🛡️ Usado nesta semana';
      shieldPill.classList.toggle('empty', !shieldEnabled || shields <= 0);
    }
    if (shieldTxt) {
      shieldTxt.textContent = !shieldEnabled
        ? 'Modo rígido: se falhar 1 dia, sua ofensiva recomeça do zero.'
        : shields > 0
          ? '1 escudo grátis ativo nesta semana: protege seus dias seguidos se você falhar 1 dia.'
          : 'Escudo já usado nesta semana. Um novo escudo recarrega na segunda-feira!';
    }

    const nextM = window.AppStorage.getNextStreakMilestone(state.streak);
    const curStreak = Number(state.streak) || 0;
    const pctM = Math.min(100, Math.round((curStreak / nextM.days) * 100));
    const mLabel = document.getElementById('streak-milestone-label');
    const mTotal = document.getElementById('streak-bonus-total');
    const mFill = document.getElementById('streak-milestone-fill');
    if (mLabel) mLabel.textContent = `🔥 Próximo bônus: ${curStreak}/${nextM.days} dias (+${nextM.stars} ⭐)`;
    if (mTotal) mTotal.textContent = `+${bonusStars} ⭐ bônus ganhas`;
    if (mFill) mFill.style.width = `${pctM}%`;

    // Cartão Compartilhável
    const shareSel = document.getElementById('select-share-enabled');
    if (shareSel) shareSel.value = state.shareCardEnabled === false ? 'off' : 'on';

    // Revisão Espaçada
    const revSel = document.getElementById('select-review-enabled');
    const revSum = document.getElementById('spaced-review-summary');
    if (revSel) revSel.value = state.spacedReviewEnabled === false ? 'off' : 'on';
    if (revSum) {
      const dueCount = getDueReviewScenarios().length;
      revSum.textContent = state.spacedReviewEnabled === false
        ? 'Avisos de revisão espaçada desativados.'
        : dueCount > 0
          ? `${dueCount} cenário(s) pronto(s) para revisar hoje (ciclo 3 → 7 → 15 → 30d).`
          : 'Ativada! Ciclo automático 3 → 7 → 15 → 30 dias após fechar 5 ⭐.';
    }

    // Ranking Semanal
    const rankLbl = document.getElementById('ranking-week-label');
    if (rankLbl) rankLbl.textContent = `Suas estrelas desta semana (${state.weeklyWeekKey}): ⭐ ${state.weeklyStars || 0}`;
    const rankSel = document.getElementById('select-ranking-optin');
    if (rankSel) rankSel.value = state.rankingOptIn === false ? 'off' : 'on';

    // Notificações Diárias
    const notifSel = document.getElementById('select-notif-enabled');
    const notifT1 = document.getElementById('input-notif-time-1');
    const notifT2 = document.getElementById('input-notif-time-2');
    const times = Array.isArray(state.notifTimes) ? state.notifTimes : ['08:00', '20:00'];
    if (notifSel) notifSel.value = state.notifEnabled === false ? 'off' : 'on';
    if (notifT1 && document.activeElement !== notifT1) notifT1.value = times[0] || '08:00';
    if (notifT2 && document.activeElement !== notifT2) notifT2.value = times[1] || '';

    document.getElementById('select-accent').value = state.accent || 'en-US';
    document.getElementById('select-voice-gender').value = state.voiceGender || 'female';
    const dlgAudioSel = document.getElementById('select-dialogue-audio');
    if (dlgAudioSel) dlgAudioSel.value = state.dialogueAudioEnabled === false ? 'off' : 'on';
    renderVoicePickers();
    document.getElementById('select-goal').value = String(state.dailyGoal);
    document.getElementById('select-rate').value = String(state.rate);
    const sfxSel = document.getElementById('select-sfx');
    if (sfxSel) sfxSel.value = state.sfxEnabled === false ? 'off' : 'on';
    renderMedals();
    renderCloudPanel();
    renderDevPanel();
    if (settingsSheetsReady) renderSettingsButtons();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
