import { isSupabaseConfigured } from '../_lib/supabase.js';
import { sendJson } from '../_lib/security.js';

function buildDebugInfo({ httpStatus = null, rawBody = null } = {}) {
  const rawUrl = process.env.SUPABASE_URL ?? null;
  const rawKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

  return {
    supabaseUrl: rawUrl,
    keyInfo: {
      exists: Boolean(rawKey),
      length: rawKey.length,
      prefix: rawKey.slice(0, 10),
      hasWhitespaceOrQuotes: Boolean(rawKey && /[\s"']/.test(rawKey)),
    },
    hasAdminPasscode: Boolean(process.env.ADMIN_PASSCODE),
    httpStatus,
    rawBody,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 200, {
      available: false,
      openBatches: 0,
      message: 'Chưa cấu hình hệ thống backend cho Advanced Mode.',
      debug: buildDebugInfo({
        httpStatus: null,
        rawBody: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY',
      }),
    });
  }

  const baseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  try {
    // Plain GET request (NO HEAD) so PostgREST always returns full error body on failure
    const probeUrl = `${baseUrl}/rest/v1/batches?select=id&limit=1`;
    const probeRes = await fetch(probeUrl, {
      method: 'GET',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: 'application/json',
      },
    });

    const probeBody = await probeRes.text();

    if (!probeRes.ok) {
      return sendJson(res, 200, {
        available: false,
        openBatches: 0,
        message:
          'Không thể kết nối cơ sở dữ liệu (kiểm tra SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / schema.sql).',
        debug: buildDebugInfo({
          httpStatus: probeRes.status,
          rawBody: probeBody,
        }),
      });
    }

    // Probe succeeded -> fetch active batches count via plain GET
    const countUrl = `${baseUrl}/rest/v1/batches?select=id&status=in.(registration_open,matching_published)`;
    const countRes = await fetch(countUrl, {
      method: 'GET',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: 'application/json',
      },
    });

    const countBody = await countRes.text();
    if (!countRes.ok) {
      return sendJson(res, 200, {
        available: false,
        openBatches: 0,
        message: 'Không thể đọc danh sách đợt ghép.',
        debug: buildDebugInfo({
          httpStatus: countRes.status,
          rawBody: countBody,
        }),
      });
    }

    let openBatches = 0;
    try {
      const rows = JSON.parse(countBody);
      openBatches = Array.isArray(rows) ? rows.length : 0;
    } catch {
      openBatches = 0;
    }

    return sendJson(res, 200, {
      available: true,
      openBatches,
      message:
        openBatches > 0
          ? 'Hệ thống Advanced Mode đã sẵn sàng.'
          : 'Hệ thống đã sẵn sàng — chờ BTC mở đợt ghép mới.',
    });
  } catch (err) {
    const errDetails = [
      err?.message ? `message: ${err.message}` : null,
      err?.cause ? `cause: ${err.cause?.message || String(err.cause)}` : null,
      err?.stack ? `stack: ${err.stack}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    return sendJson(res, 200, {
      available: false,
      openBatches: 0,
      message: 'Không thể kết nối máy chủ Advanced Mode.',
      debug: buildDebugInfo({
        httpStatus: null,
        rawBody: errDetails || String(err),
      }),
    });
  }
}
