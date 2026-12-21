import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';
import {
  generateAccessToken,
  hashAccessToken,
  parseJsonBody,
  sendJson,
} from '../_lib/security.js';
import { joinBatchSchema } from '../_lib/validation.js';
import { maskEmailForLog } from '../../src/utils/liveValidation.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, {
      code: 'BACKEND_UNCONFIGURED',
      message: 'Chưa cấu hình backend Supabase cho Advanced Mode.',
    });
  }

  const rawBody = parseJsonBody(req);
  if (!rawBody) {
    return sendJson(res, 400, {
      code: 'INVALID_BODY',
      message: 'Dữ liệu gửi lên không hợp lệ.',
    });
  }

  const parsed = joinBatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return sendJson(res, 400, {
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Thông tin đầu vào không hợp lệ.',
    });
  }

  const { email, batchCode, adminClass, shieldEnabled, hiddenClass } = parsed.data;
  const supabase = getSupabaseAdmin();

  try {
    // 1. Lookup batch by code
    const { data: batch, error: batchError } = await supabase
      .from('batches')
      .select('id, code, name, status, created_at')
      .eq('code', batchCode)
      .maybeSingle();

    if (batchError) {
      return sendJson(res, 500, {
        code: 'DB_ERROR',
        message: 'Không thể kiểm tra mã đợt lúc này.',
      });
    }

    if (!batch) {
      return sendJson(res, 404, {
        code: 'BATCH_NOT_FOUND',
        message: `Không tìm thấy mã đợt "${batchCode}". Vui lòng kiểm tra lại mã do BTC cung cấp.`,
      });
    }

    // 2. Check if (batch_id, email_normalized) already exists -> resume session cleanly (FR-02)
    const { data: existing, error: existingError } = await supabase
      .from('participants')
      .select('*')
      .eq('batch_id', batch.id)
      .eq('email_normalized', email)
      .maybeSingle();

    if (existingError) {
      return sendJson(res, 500, {
        code: 'DB_ERROR',
        message: 'Không thể kiểm tra hồ sơ hiện có.',
      });
    }

    const rawToken = generateAccessToken();
    const tokenHash = hashAccessToken(rawToken);

    if (existing) {
      // Refresh session token so returning user can resume seamlessly (without altering profile_data)
      const { error: tokenUpdateError } = await supabase
        .from('participants')
        .update({ access_token_hash: tokenHash })
        .eq('id', existing.id);

      if (tokenUpdateError) {
        return sendJson(res, 500, {
          code: 'RESUME_FAILED',
          message: 'Không thể khôi phục phiên đăng nhập của bạn.',
        });
      }

      return sendJson(res, 200, {
        resumed: true,
        accessToken: rawToken,
        batch,
        participant: {
          id: existing.id,
          batchId: existing.batch_id,
          emailMasked: maskEmailForLog(existing.email_normalized),
          displayAlias: existing.display_alias,
          profileData: existing.profile_data || {},
          hasPortrait: Boolean(existing.portrait_url),
          status: existing.status,
        },
      });
    }

    // 3. New participant: only allowed when batch is registration_open
    if (batch.status !== 'registration_open') {
      return sendJson(res, 403, {
        code: 'BATCH_CLOSED',
        message:
          batch.status === 'matching_published'
            ? `Đợt ${batch.code} đã chốt sổ và công bố kết quả ghép cặp. Vui lòng chờ đợt kế tiếp từ BTC.`
            : `Đợt ${batch.code} hiện đã đóng đăng ký.`,
      });
    }

    // Generate clean anonymous alias based on current batch count
    const { count: currentCount } = await supabase
      .from('participants')
      .select('id', { count: 'exact', head: true })
      .eq('batch_id', batch.id);

    const aliasNum = String(Number(currentCount || 0) + 1).padStart(2, '0');
    const displayAlias = `Ẩn số #${aliasNum}`;

    const initialProfileData = {
      fullName: '',
      adminClass: adminClass || '',
      shieldEnabled: Boolean(shieldEnabled),
      hiddenClass: shieldEnabled ? hiddenClass || null : null,
      interestTags: [],
      availableSlots: [],
      club: null,
      facebook: null,
      instagram: null,
      profileCompleted: false,
    };

    const { data: inserted, error: insertError } = await supabase
      .from('participants')
      .insert({
        batch_id: batch.id,
        email_normalized: email,
        display_alias: displayAlias,
        profile_data: initialProfileData,
        portrait_url: null,
        access_token_hash: tokenHash,
        status: 'registered',
      })
      .select('*')
      .single();

    if (insertError) {
      // Handle race condition if simultaneous requests hit UNIQUE (batch_id, email_normalized)
      if (insertError.code === '23505') {
        return sendJson(res, 409, {
          code: 'CONCURRENT_JOIN',
          message: 'Email vừa được đăng ký trong đợt này. Bấm "Tiếp tục" thêm lần nữa để vào lại hồ sơ.',
        });
      }
      return sendJson(res, 500, {
        code: 'INSERT_FAILED',
        message: 'Không thể khởi tạo hồ sơ trong đợt này.',
      });
    }

    return sendJson(res, 201, {
      resumed: false,
      accessToken: rawToken,
      batch,
      participant: {
        id: inserted.id,
        batchId: inserted.batch_id,
        emailMasked: maskEmailForLog(inserted.email_normalized),
        displayAlias: inserted.display_alias,
        profileData: inserted.profile_data || {},
        hasPortrait: false,
        status: inserted.status,
      },
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi kết nối máy chủ, vui lòng thử lại.',
    });
  }
}
