/**
 * Client-side API & session storage helpers for FTU Sync V2.0 Advanced Mode.
 * Strictly invoked ONLY in Advanced Mode (Default/Demo Mode never calls these).
 * Client-safe: zero server credentials or privileged keys.
 */

const MODE_STORAGE_KEY = 'ftu_sync_mode_v2';
const LIVE_TOKEN_STORAGE_KEY = 'ftu_sync_advanced_token_v2';
const ADMIN_PASSCODE_SESSION_KEY = 'ftu_sync_admin_passcode_v2';

export function readStoredMode() {
  try {
    const raw =
      window.sessionStorage.getItem(MODE_STORAGE_KEY) ||
      window.localStorage.getItem(MODE_STORAGE_KEY);
    return raw === 'advanced' ? 'advanced' : 'default';
  } catch {
    return 'default';
  }
}

export function writeStoredMode(mode) {
  const value = mode === 'advanced' ? 'advanced' : 'default';
  try {
    window.sessionStorage.setItem(MODE_STORAGE_KEY, value);
    window.localStorage.setItem(MODE_STORAGE_KEY, value);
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

export function readAdminPasscode() {
  try {
    return window.sessionStorage.getItem(ADMIN_PASSCODE_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

export function writeAdminPasscode(passcode) {
  try {
    if (passcode) {
      window.sessionStorage.setItem(ADMIN_PASSCODE_SESSION_KEY, passcode);
    } else {
      window.sessionStorage.removeItem(ADMIN_PASSCODE_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function parseJsonSafe(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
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
        openBatches: 0,
        message: 'Chưa cấu hình backend Supabase cho Advanced Mode.',
      };
    }
    return data;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return {
      available: false,
      openBatches: 0,
      message: 'Không thể kết nối máy chủ Advanced Mode.',
    };
  }
}

export async function joinBatchApi(payload) {
  const res = await fetch('/api/live/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.accessToken) {
    return {
      ok: false,
      status: res.status,
      code: data?.code || 'JOIN_FAILED',
      message:
        data?.message ||
        'Không thể tham gia đợt ghép cặp lúc này. Vui lòng kiểm tra mã đợt và thử lại.',
    };
  }
  return { ok: true, status: res.status, data };
}

export async function uploadLivePortrait(imageBase64, accessToken) {
  const res = await fetch('/api/live/portrait', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ imageBase64 }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.portraitUrl) {
    return {
      ok: false,
      status: res.status,
      code: data?.code || 'UPLOAD_FAILED',
      message:
        data?.message ||
        'Tải ảnh lên thất bại. Bạn có thể thử lại hoặc bỏ qua dùng avatar ẩn danh.',
    };
  }
  return { ok: true, status: res.status, data };
}

export async function saveAdvancedProfileApi(payload, accessToken) {
  const res = await fetch('/api/live/profile', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.participant) {
    return {
      ok: false,
      status: res.status,
      code: data?.code || 'SAVE_FAILED',
      message:
        data?.message || 'Không thể lưu hồ sơ lúc này. Vui lòng thử lại.',
    };
  }
  return { ok: true, status: res.status, data };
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
    return {
      ok: res.ok && Boolean(data?.participant),
      status: res.status,
      data,
    };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return { ok: false, status: 0, data: null };
  }
}

export async function fetchLiveMessages(accessToken, signal) {
  try {
    const res = await fetch('/api/live/messages', {
      method: 'GET',
      cache: 'no-store',
      signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const data = await parseJsonSafe(res);
    return { ok: res.ok && Boolean(data), status: res.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return { ok: false, status: 0, data: null };
  }
}

export async function sendLiveMessageApi(content, accessToken) {
  const res = await fetch('/api/live/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ content }),
  });
  const data = await parseJsonSafe(res);
  return {
    ok: res.ok && Boolean(data?.message),
    status: res.status,
    data,
    message: data?.message || 'Không thể gửi tin nhắn lúc này.',
  };
}

export async function confirmLiveMeetupApi(accessToken) {
  const res = await fetch('/api/live/meetup', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const data = await parseJsonSafe(res);
  return {
    ok: res.ok && Boolean(data),
    status: res.status,
    data,
    message: data?.message || 'Không thể chốt hẹn lúc này.',
  };
}

export async function callAdminApi(payload, passcode) {
  const res = await fetch('/api/live/admin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passcode}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  return {
    ok: res.ok && Boolean(data),
    status: res.status,
    data,
    message: data?.message || 'Không thể thực thi yêu cầu quản trị.',
  };
}
