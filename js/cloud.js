// FalaFácil v11.0 — Sincronização na Nuvem com Supabase (REST/Auth nativo, 100% seguro offline)
(function () {
  const SESSION_KEY = 'falafacil_cloud_session_v1';
  let syncTimer = null;
  let lastSyncTime = null;

  function getConfig() {
    const cfg = window.SUPABASE_CONFIG || {};
    const url = (cfg.url || '').trim().replace(/\/+$/, '');
    const anonKey = (cfg.anonKey || '').trim();
    const valid = Boolean(
      url &&
      anonKey &&
      url.startsWith('https://') &&
      !url.includes('COLE_AQUI') &&
      !anonKey.includes('COLE_AQUI')
    );
    return { url, anonKey, valid };
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveSession(sess) {
    try {
      if (!sess) localStorage.removeItem(SESSION_KEY);
      else localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    } catch {}
  }

  function baseHeaders(anonKey, accessToken) {
    const h = {
      'apikey': anonKey,
      'Content-Type': 'application/json'
    };
    if (accessToken) {
      h['Authorization'] = 'Bearer ' + accessToken;
    } else if (anonKey && anonKey.startsWith('eyJ')) {
      h['Authorization'] = 'Bearer ' + anonKey;
    }
    return h;
  }

  async function refreshSessionIfNeeded() {
    const cfg = getConfig();
    if (!cfg.valid) return null;
    let sess = loadSession();
    if (!sess || !sess.access_token) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (sess.expires_at && nowSec < sess.expires_at - 60) {
      return sess;
    }
    if (!sess.refresh_token) return sess;

    try {
      const resp = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: baseHeaders(cfg.anonKey),
        body: JSON.stringify({ refresh_token: sess.refresh_token })
      });
      if (!resp.ok) return sess;
      const data = await resp.json();
      if (data.access_token) {
        const updated = {
          access_token: data.access_token,
          refresh_token: data.refresh_token || sess.refresh_token,
          expires_at: data.expires_at || (nowSec + (data.expires_in || 3600)),
          user: data.user || sess.user
        };
        saveSession(updated);
        return updated;
      }
    } catch {}
    return sess;
  }

  // Mescla progresso local e da nuvem mantendo sempre o maior avanço
  function mergeStates(localState, cloudState) {
    if (!cloudState || typeof cloudState !== 'object') return localState;
    const merged = { ...localState, ...cloudState };

    // Mantém o maior número de estrelas (0..5) de cada cenário
    const lessons = { ...(cloudState.completedLessons || {}) };
    Object.entries(localState.completedLessons || {}).forEach(([k, v]) => {
      lessons[k] = Math.max(Number(lessons[k] || 0), Number(v || 0));
    });
    merged.completedLessons = lessons;

    // Mantém a maior nota em cada Checkpoint
    const cps = { ...(cloudState.completedCheckpoints || {}) };
    Object.entries(localState.completedCheckpoints || {}).forEach(([k, v]) => {
      cps[k] = Math.max(Number(cps[k] || 0), Number(v || 0));
    });
    merged.completedCheckpoints = cps;

    // Une favoritos sem duplicar
    const favSet = new Set([...(cloudState.favorites || []), ...(localState.favorites || [])]);
    merged.favorites = Array.from(favSet);

    // Une erros frequentes sem duplicar
    const errMap = new Map();
    [...(cloudState.frequentErrors || []), ...(localState.frequentErrors || [])].forEach((item) => {
      if (item && item.en && !errMap.has(item.en)) errMap.set(item.en, item);
    });
    merged.frequentErrors = Array.from(errMap.values()).slice(0, 40);

    // Mantém maior ofensiva e data mais recente
    merged.streak = Math.max(Number(localState.streak || 0), Number(cloudState.streak || 0));
    if (localState.lastStudyDate && cloudState.lastStudyDate) {
      merged.lastStudyDate = localState.lastStudyDate > cloudState.lastStudyDate
        ? localState.lastStudyDate
        : cloudState.lastStudyDate;
    } else {
      merged.lastStudyDate = localState.lastStudyDate || cloudState.lastStudyDate || null;
    }
    merged.todayMinutes = Math.max(Number(localState.todayMinutes || 0), Number(cloudState.todayMinutes || 0));
    const localName = (localState.userName || '').trim();
    const cloudName = (cloudState.userName || '').trim();
    merged.userName = localName || cloudName || '';
    return merged;
  }

  window.AppCloud = {
    isConfigured() {
      return getConfig().valid;
    },

    getUser() {
      const s = loadSession();
      return s && s.user ? s.user : null;
    },

    getUserName(localState) {
      const fromState = localState && localState.userName ? String(localState.userName).trim() : '';
      if (fromState) return fromState;
      const u = this.getUser();
      if (u && u.user_metadata && u.user_metadata.full_name) {
        return String(u.user_metadata.full_name).trim();
      }
      return '';
    },

    getLastSyncText() {
      return lastSyncTime || '';
    },

    async signUp(email, password, fullName = '') {
      const cfg = getConfig();
      if (!cfg.valid) throw new Error('Supabase ainda não configurado.');
      const payload = { email: email.trim(), password };
      if (fullName && fullName.trim()) {
        payload.data = { full_name: fullName.trim() };
      }
      const resp = await fetch(`${cfg.url}/auth/v1/signup`, {
        method: 'POST',
        headers: baseHeaders(cfg.anonKey),
        body: JSON.stringify(payload)
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.msg || data.error_description || data.message || 'Erro ao criar conta.');
      }
      if (!data.access_token) {
        throw new Error('Conta criada! Se a confirmação de e-mail estiver ativa no Supabase, confirme seu e-mail ou desative "Confirm email" no painel.');
      }
      const sess = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at || (Math.floor(Date.now() / 1000) + (data.expires_in || 3600)),
        user: data.user
      };
      saveSession(sess);
      return sess.user;
    },

    async signIn(email, password) {
      const cfg = getConfig();
      if (!cfg.valid) throw new Error('Supabase ainda não configurado.');
      const resp = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: baseHeaders(cfg.anonKey),
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.access_token) {
        throw new Error(data.error_description || data.msg || 'E-mail ou senha incorretos.');
      }
      const sess = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at || (Math.floor(Date.now() / 1000) + (data.expires_in || 3600)),
        user: data.user
      };
      saveSession(sess);
      return sess.user;
    },

    async signOut() {
      const cfg = getConfig();
      const sess = loadSession();
      if (cfg.valid && sess && sess.access_token && navigator.onLine) {
        fetch(`${cfg.url}/auth/v1/logout`, {
          method: 'POST',
          headers: baseHeaders(cfg.anonKey, sess.access_token)
        }).catch(() => {});
      }
      saveSession(null);
      lastSyncTime = null;
    },

    async pullProgress() {
      const cfg = getConfig();
      if (!cfg.valid || !navigator.onLine) return null;
      const sess = await refreshSessionIfNeeded();
      if (!sess || !sess.user || !sess.user.id) return null;

      const resp = await fetch(
        `${cfg.url}/rest/v1/user_progress?user_id=eq.${encodeURIComponent(sess.user.id)}&select=state_json`,
        {
          method: 'GET',
          headers: baseHeaders(cfg.anonKey, sess.access_token)
        }
      );
      if (!resp.ok) return null;
      const rows = await resp.json().catch(() => []);
      if (Array.isArray(rows) && rows.length > 0 && rows[0].state_json) {
        return rows[0].state_json;
      }
      return null;
    },

    async pushProgress(stateObj) {
      const cfg = getConfig();
      if (!cfg.valid || !navigator.onLine) return false;
      const sess = await refreshSessionIfNeeded();
      if (!sess || !sess.user || !sess.user.id) return false;

      const resp = await fetch(`${cfg.url}/rest/v1/user_progress?on_conflict=user_id`, {
        method: 'POST',
        headers: {
          ...baseHeaders(cfg.anonKey, sess.access_token),
          'Prefer': 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify({
          user_id: sess.user.id,
          state_json: stateObj,
          updated_at: new Date().toISOString()
        })
      });
      if (resp.ok) {
        const now = new Date();
        lastSyncTime = now.toTimeString().slice(0, 5);
        return true;
      }
      return false;
    },

    async syncNow(localState) {
      const cloudState = await this.pullProgress();
      const merged = mergeStates(localState, cloudState);
      await this.pushProgress(merged);
      return merged;
    },

    scheduleAutoPush(stateObj) {
      if (!this.isConfigured() || !this.getUser() || !navigator.onLine) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        this.pushProgress(stateObj).catch(() => {});
      }, 1200);
    }
  };
})();
