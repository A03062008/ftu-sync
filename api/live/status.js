import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';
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

  try {
    const supabase = getSupabaseAdmin();
    const { count, error } = await supabase
      .from('batches')
      .select('id', { count: 'exact', head: true })
      .in('status', ['registration_open', 'matching_published']);

    if (error) {
      return sendJson(res, 200, {
        available: false,
        openBatches: 0,
        message: 'Không thể kết nối cơ sở dữ liệu (kiểm tra đã chạy supabase/schema.sql chưa).',
      });
    }

    return sendJson(res, 200, {
      available: true,
      openBatches: Number(count || 0),
      message:
        Number(count || 0) > 0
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
