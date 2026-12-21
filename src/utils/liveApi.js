/**
 * Client-side API & storage helpers for FTU Sync Live Showcase Mode.
 * Strictly invoked ONLY when mode === 'live' (Demo Mode never calls these).
 * Strictly client-safe: zero server credentials or privileged tokens.
 */

const MODE_SESSION_KEY = 'ftu_sync_mode';
const MODE_LOCKED_SESSION_KEY = 'ftu_sync_mode_locked';
const LIVE_TOKEN_STORAGE_KEY = 'ftu_sync_live_access_token';

export function readStoredMode() {
  try {
    const raw = window.sessionStorage.getItem(MODE_SESSION_KEY);
    return raw === 'live' ? 'live' : 'demo';
  } catch {
    return 'demo';
  }
}

export function writeStoredMode(mode) {
  try {
    window.sessionStorage.setItem(
      MODE_SESSION_KEY,
      mode === 'live' ? 'live' : 'demo'
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function readStoredModeLocked() {
  try {
    return window.sessionStorage.getItem(MODE_LOCKED_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeStoredModeLocked(locked) {
  try {
    if (locked) {
      window.sessionStorage.setItem(MODE_LOCKED_SESSION_KEY, 'true');
    } else {
      window.sessionStorage.removeItem(MODE_LOCKED_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function readLiveAccessToken() {
  try {
    return window.localStorage.getItem(LIVE_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function writeLiveAccessToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(LIVE_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(LIVE_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function parseJsonSafe(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function fetchLiveStatus(signal) {
  try {
    const res = await fetch('/api/live/status', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data) {
      return {
        available: false,
        open: false,
        registrationOpen: false,
        matchingPublished: false,
        status: 'unavailable',
        message: 'Live chưa mở',
      };
    }
    return data;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return {
      available: false,
      open: false,
      registrationOpen: false,
      matchingPublished: false,
      status: 'unavailable',
      message: 'Live chưa mở',
    };
  }
}

export async function fetchLiveMe(accessToken, signal) {
  if (!accessToken) {
    return { ok: false, status: 401, data: null };
  }
  try {
    const res = await fetch('/api/live/me', {
      method: 'GET',
      cache: 'no-store',
      signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const data = await parseJsonSafe(res);
    return { ok: res.ok && Boolean(data?.participant), status: res.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return { ok: false, status: 0, data: null };
  }
}

export async function uploadLivePortrait(imageBase64) {
  const res = await fetch('/api/live/portrait', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64 }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.portraitPath) {
    return {
      ok: false,
      status: res.status,
      code: data?.code || 'UPLOAD_FAILED',
      message:
        data?.message ||
        'Tải ảnh lên thất bại (Live chưa mở hoặc mất kết nối). Vui lòng thử lại.',
    };
  }
  return { ok: true, status: res.status, data };
}

export async function registerLiveParticipantApi(payload) {
  const res = await fetch('/api/live/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.accessToken) {
    return {
      ok: false,
      status: res.status,
      code: data?.code || 'REGISTER_FAILED',
      message:
        data?.message ||
        'Không thể lưu hồ sơ lúc này. Vui lòng kiểm tra kết nối và thử lại.',
    };
  }
  return { ok: true, status: res.status, data };
}
