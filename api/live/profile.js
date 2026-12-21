import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';
import {
  extractBearerToken,
  hashAccessToken,
  parseJsonBody,
  sendJson,
} from '../_lib/security.js';
import { saveProfileSchema } from '../_lib/validation.js';
import { maskEmailForLog } from '../../src/utils/liveValidation.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, {
      code: 'BACKEND_UNCONFIGURED',
      message: 'Chưa cấu hình backend Supabase.',
    });
  }

  const rawToken = extractBearerToken(req);
  if (!rawToken || rawToken.length < 32) {
    return sendJson(res, 401, {
      code: 'UNAUTHORIZED',
      message: 'Thiếu phiên đăng nhập. Vui lòng quay lại Bước 1.',
    });
  }

  const rawBody = parseJsonBody(req);
  if (!rawBody) {
    return sendJson(res, 400, {
      code: 'INVALID_BODY',
      message: 'Dữ liệu hồ sơ không hợp lệ.',
    });
  }

  const parsed = saveProfileSchema.safeParse(rawBody);
  if (!parsed.success) {
    return sendJson(res, 400, {
      code: 'VALIDATION_ERROR',
      message:
        parsed.error.issues[0]?.message || 'Vui lòng kiểm tra lại thông tin hồ sơ.',
    });
  }

  const supabase = getSupabaseAdmin();

  try {
    const tokenHash = hashAccessToken(rawToken);
    const { data: existing, error: lookupError } = await supabase
      .from('participants')
      .select('*, batches ( id, code, name, status )')
      .eq('access_token_hash', tokenHash)
      .maybeSingle();

    if (lookupError || !existing) {
      return sendJson(res, 401, {
        code: 'INVALID_TOKEN',
        message: 'Phiên đăng nhập không hợp lệ.',
      });
    }

    const batch = Array.isArray(existing.batches)
      ? existing.batches[0]
      : existing.batches;

    // FR-03: Automatically lock profile updates once batch is published or closed
    if (!batch || batch.status !== 'registration_open') {
      return sendJson(res, 403, {
        code: 'BATCH_LOCKED',
        message: 'Đợt ghép cặp đã chốt sổ, hồ sơ đã tự động khóa không thể sửa.',
      });
    }

    const d = parsed.data;
    const mergedProfileData = {
      ...(existing.profile_data || {}),
      fullName: d.fullName,
      facebook: d.facebook,
      instagram: d.instagram,
      club: d.club,
      adminClass: d.adminClass ?? existing.profile_data?.adminClass ?? '',
      shieldEnabled: d.shieldEnabled,
      hiddenClass: d.shieldEnabled
        ? d.hiddenClass ?? existing.profile_data?.hiddenClass ?? null
        : null,
      interestTags: d.interestTags,
      availableSlots: d.availableSlots,
      profileCompleted: true,
    };

    const nextPortraitUrl =
      d.portraitUrl === undefined ? existing.portrait_url : d.portraitUrl;

    const { data: updated, error: updateError } = await supabase
      .from('participants')
      .update({
        profile_data: mergedProfileData,
        portrait_url: nextPortraitUrl,
      })
      .eq('id', existing.id)
      .select('*')
      .single();

    if (updateError || !updated) {
      return sendJson(res, 500, {
        code: 'UPDATE_FAILED',
        message: 'Không thể lưu hồ sơ lúc này, vui lòng thử lại.',
      });
    }

    return sendJson(res, 200, {
      batch,
      participant: {
        id: updated.id,
        batchId: updated.batch_id,
        emailMasked: maskEmailForLog(updated.email_normalized),
        displayAlias: updated.display_alias,
        profileData: updated.profile_data || {},
        hasPortrait: Boolean(updated.portrait_url),
        status: updated.status,
      },
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi máy chủ khi lưu hồ sơ.',
    });
  }
}
