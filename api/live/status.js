import { isSupabaseConfigured } from '../_lib/supabase.js';
import { sendJson } from '../_lib/security.js';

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
    });
  }

  const baseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  try {
    const queryUrl = `${baseUrl}/rest/v1/batches?select=id&status=in.(registration_open,matching_published)`;
    const response = await fetch(queryUrl, {
      method: 'GET',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return sendJson(res, 200, {
        available: false,
        openBatches: 0,
        message: 'Không thể kết nối cơ sở dữ liệu.',
      });
    }

    const bodyText = await response.text();
    let openBatches = 0;
    try {
      const rows = JSON.parse(bodyText);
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
  } catch {
    return sendJson(res, 200, {
      available: false,
      openBatches: 0,
      message: 'Không thể kết nối máy chủ Advanced Mode.',
    });
  }
}
