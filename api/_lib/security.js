import crypto from 'node:crypto';

export const MAX_PORTRAIT_BYTES = 1.5 * 1024 * 1024; // 1.5 MB server cap (client compresses < 1MB)

export function setNoStoreHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
}

export function sendJson(res, statusCode, payload) {
  setNoStoreHeaders(res);
  return res.status(statusCode).json(payload);
}

export function generateAccessToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashAccessToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

export function extractBearerToken(req) {
  const header = req?.headers?.authorization || req?.headers?.Authorization;
  if (typeof header !== 'string') return '';
  const match = header.match(/^Bearer\s+([A-Za-z0-9._~+/=-]+)$/i);
  return match ? match[1].trim() : '';
}

export function timingSafeEqualStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
    return false;
  }
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function verifyAdminToken(req) {
  const expected = (
    process.env.ADMIN_PASSCODE ||
    process.env.ADMIN_API_TOKEN ||
    ''
  ).trim();
  if (!expected) {
    return { ok: false, configured: false };
  }
  const provided = extractBearerToken(req);
  if (!provided) {
    return { ok: false, configured: true };
  }
  return {
    ok: timingSafeEqualStrings(provided, expected),
    configured: true,
  };
}

export function getClientIpHash(req) {
  const forwarded = req?.headers?.['x-forwarded-for'];
  let ip = '';
  if (typeof forwarded === 'string' && forwarded.trim()) {
    ip = forwarded.split(',')[0].trim();
  } else if (typeof req?.headers?.['x-real-ip'] === 'string') {
    ip = req.headers['x-real-ip'].trim();
  } else if (req?.socket?.remoteAddress) {
    ip = String(req.socket.remoteAddress);
  }
  const salt = (process.env.RATE_LIMIT_SALT || 'ftu-sync-live-v1').trim();
  return crypto.createHash('sha256').update(`${salt}:${ip || 'unknown'}`).digest('hex').slice(0, 32);
}

export async function enforceRateLimit(
  supabase,
  { scope, ipHash, maxRequests, windowSeconds }
) {
  const key = `${scope}:${ipHash}`;
  const { data, error } = await supabase.rpc('check_and_increment_rate_limit', {
    p_key: key,
    p_max_requests: maxRequests,
    p_window_seconds: windowSeconds,
  });

  if (error || !data) {
    // Fail open only for rate-limit RPC hiccup? Better to fail closed on DB failure
    return { allowed: false, retryAfterSeconds: 30, dbError: true };
  }

  return {
    allowed: Boolean(data.allowed),
    remaining: Number(data.remaining ?? 0),
    retryAfterSeconds: Number(data.retry_after_seconds ?? windowSeconds),
    dbError: false,
  };
}

/**
 * Inspects actual binary magic bytes to ensure uploaded file is genuinely JPEG or WebP.
 * Never trusts client-provided Content-Type or filename extension.
 */
export function detectImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // WebP: "RIFF" (bytes 0..3) + "WEBP" (bytes 8..11)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  return null;
}

export function parseJsonBody(req) {
  if (!req?.body) return {};
  if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8'));
    } catch {
      return null;
    }
  }
  return null;
}
