// FalaFácil v12.0 — Gerador de Cartão Compartilhável de Conquista (Canvas PNG + Web Share API)
(function () {
  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderCanvas(opts) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Fundo escuro sofisticado com gradiente
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0b0e14');
    bg.addColorStop(0.55, '#131a29');
    bg.addColorStop(1, '#0d1118');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Aura dourada suave atrás da medalha
    const glow = ctx.createRadialGradient(W / 2, 430, 40, W / 2, 430, 420);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
    glow.addColorStop(0.55, 'rgba(59, 130, 246, 0.10)');
    glow.addColorStop(1, 'rgba(13, 15, 18, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Moldura externa dourada sutil
    drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 48);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Pílula superior da marca
    drawRoundedRect(ctx, W / 2 - 260, 100, 520, 66, 33);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 28px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FALAFÁCIL  •  INGLÊS NA PRÁTICA', W / 2, 134);

    // Medalha circular central
    const cx = W / 2;
    const cy = 410;
    ctx.beginPath();
    ctx.arc(cx, cy, 178, 0, Math.PI * 2);
    ctx.fillStyle = '#171d2b';
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 154, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.stroke();

    // Emoji da medalha
    ctx.font = '150px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.fillText(opts.medalIcon || '🏆', cx, cy + 12);

    // Etiqueta de conquista
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 30px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('CHECKPOINT DESBLOQUEADO!', cx, 648);

    // Nome da medalha
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(`Medalha ${opts.medalName || 'Conquistada'}`, cx, 725);

    // Nome do nível
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 32px system-ui, -apple-system, Segoe UI, sans-serif';
    const levelLabel = `Nível ${opts.levelNum || 1} — ${opts.levelTitle || 'Inglês Real'}`;
    ctx.fillText(levelLabel.slice(0, 44), cx, 785);

    // Cartão do aluno
    drawRoundedRect(ctx, 110, 845, W - 220, 100, 28);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const studentName = (opts.userName || '').trim() || 'Aluno FalaFácil';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(`👤 ${studentName}`, cx, 896);

    // 3 Estatísticas (Precisão, Ofensiva, Estrelas)
    const stats = [
      { label: 'PRECISÃO', value: `${opts.accuracy || 100}%`, color: '#4ade80' },
      { label: 'OFENSIVA', value: `🔥 ${opts.streak || 1}d`, color: '#fb923c' },
      { label: 'ESTRELAS', value: `⭐ ${opts.totalStars || 0}`, color: '#facc15' }
    ];
    const boxW = 266;
    const gap = 31;
    const startX = (W - (boxW * 3 + gap * 2)) / 2;
    stats.forEach((st, i) => {
      const bx = startX + i * (boxW + gap);
      const by = 985;
      drawRoundedRect(ctx, bx, by, boxW, 155, 26);
      ctx.fillStyle = '#151b27';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = st.color;
      ctx.font = '900 48px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(st.value, bx + boxW / 2, by + 64);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 22px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(st.label, bx + boxW / 2, by + 118);
    });

    // Rodapé motivacional
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 28px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('Praticando conversação em inglês todos os dias 🚀', cx, 1222);

    return canvas;
  }

  window.AppShareCard = {
    openModal(opts) {
      const modal = document.getElementById('share-modal');
      const imgEl = document.getElementById('share-card-preview');
      const statusEl = document.getElementById('share-card-status');
      const btnShare = document.getElementById('btn-share-native');
      const btnDownload = document.getElementById('btn-share-download');
      const btnClose = document.getElementById('btn-close-share');
      if (!modal || !imgEl) return;

      const canvas = renderCanvas(opts);
      const dataUrl = canvas.toDataURL('image/png');
      imgEl.src = dataUrl;
      if (statusEl) statusEl.textContent = '';
      modal.classList.remove('hidden');

      const fileName = `falafacil-medalha-nivel-${opts.levelNum || 1}.png`;

      btnDownload.onclick = () => {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = fileName;
        a.click();
        if (statusEl) {
          statusEl.style.color = '#86efac';
          statusEl.textContent = '✅ Imagem salva na galeria/downloads!';
        }
      };

      btnShare.onclick = async () => {
        try {
          const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
          const file = new File([blob], fileName, { type: 'image/png' });
          const shareText = `🏆 Desbloqueei a medalha ${opts.medalName} (Nível ${opts.levelNum}) com ${opts.accuracy}% de acerto no FalaFácil! 🔥`;

          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'Minha Conquista no FalaFácil',
              text: shareText,
              files: [file]
            });
            if (statusEl) {
              statusEl.style.color = '#86efac';
              statusEl.textContent = '✅ Cartão compartilhado!';
            }
          } else if (navigator.share) {
            await navigator.share({
              title: 'Minha Conquista no FalaFácil',
              text: shareText
            });
          } else {
            btnDownload.click();
            if (statusEl) {
              statusEl.style.color = '#fde68a';
              statusEl.textContent = '⬇️ Imagem baixada! Agora é só enviar no WhatsApp ou Instagram.';
            }
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          btnDownload.click();
        }
      };

      btnClose.onclick = () => modal.classList.add('hidden');
    }
  };
})();
