// FalaFácil v12.0 — Notificações Diárias (Lembrete Local + Web Push via Supabase)
(function () {
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  async function showNativeNotification(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const options = {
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
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) {
          await reg.showNotification(title, options);
          return true;
        }
      }
      new Notification(title, options);
      return true;
    } catch {
      return false;
    }
  }

  window.AppNotifications = {
    isSupported() {
      return 'Notification' in window;
    },

    getPermission() {
      return this.isSupported() ? Notification.permission : 'unsupported';
    },

    async requestPermission() {
      if (!this.isSupported()) return 'unsupported';
      if (Notification.permission === 'granted') return 'granted';
      try {
        return await Notification.requestPermission();
      } catch {
        return 'denied';
      }
    },

    async sendTestNotification(state) {
      const perm = await this.requestPermission();
      if (perm !== 'granted') {
        return { ok: false, reason: 'Permissão de notificação bloqueada no celular.' };
      }
      const name = state && state.userName ? `, ${state.userName}` : '';
      const streak = (state && state.streak) || 0;
      const body = streak > 0
        ? `Hora do seu treino diário${name}! Mantenha sua ofensiva de 🔥 ${streak} dias.`
        : `Hora de praticar 5 minutos de inglês na prática${name}!`;
      const shown = await showNativeNotification('FalaFácil — Lembrete Diário', body);
      return { ok: shown, reason: shown ? '' : 'Não foi possível exibir a notificação.' };
    },

    async syncPushSubscription(state) {
      if (!window.AppCloud || !window.AppCloud.isConfigured() || !window.AppCloud.getUser()) {
        return { synced: false, hasPush: false };
      }
      const enabled = Boolean(state.notifEnabled);
      const times = Array.isArray(state.notifTimes) ? state.notifTimes.filter(Boolean) : ['20:00'];
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Maputo';

      let subJson = null;
      const vapid = (window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.vapidPublicKey || '').trim();
      if (enabled && vapid && 'serviceWorker' in navigator && 'PushManager' in window && Notification.permission === 'granted') {
        try {
          const reg = await navigator.serviceWorker.ready;
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(vapid)
            });
          }
          subJson = sub.toJSON ? sub.toJSON() : JSON.parse(JSON.stringify(sub));
        } catch (err) {
          console.warn('Web Push subscribe falhou:', err);
        }
      }

      const ok = await window.AppCloud.savePushPreferences({
        enabled,
        times,
        timezone: tz,
        subscription_json: subJson
      });
      return { synced: ok, hasPush: Boolean(subJson) };
    },

    // Checa lembrete local quando o app está aberto/em segundo plano leve
    checkDueLocalReminder(state, onSave) {
      if (!state || !state.notifEnabled || this.getPermission() !== 'granted') return;
      const today = new Date().toISOString().slice(0, 10);
      // Só lembra se ainda não estudou hoje e ainda não mostrou aviso hoje
      if (state.lastStudyDate === today && state.todayMinutes > 0) return;
      if (state.notifLastLocalShownDate === today) return;

      const times = Array.isArray(state.notifTimes) ? state.notifTimes.filter(Boolean) : [];
      if (!times.length) return;

      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();

      const passedAny = times.some((t) => {
        const parts = String(t).split(':');
        if (parts.length !== 2) return false;
        const targetMins = Number(parts[0]) * 60 + Number(parts[1]);
        return nowMins >= targetMins && nowMins <= targetMins + 180;
      });

      if (passedAny) {
        state.notifLastLocalShownDate = today;
        if (typeof onSave === 'function') onSave(state);
        const name = state.userName ? `${state.userName}, ` : '';
        const msg = state.streak > 0
          ? `${name}faltam poucos minutos para proteger sua ofensiva de 🔥 ${state.streak} dias!`
          : `${name}reserve 5 minutos hoje para avançar mais uma estrela no FalaFácil!`;
        showNativeNotification('⏰ Hora do seu inglês no FalaFácil!', msg);
      }
    }
  };
})();
