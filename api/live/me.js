import {
  PORTRAITS_BUCKET,
  PORTRAIT_SIGNED_URL_TTL_SECONDS,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from '../_lib/supabase.js';
import {
  extractBearerToken,
  hashAccessToken,
  sendJson,
} from '../_lib/security.js';
import { maskEmailForLog } from '../../src/utils/liveValidation.js';

export default async function handler(req, res) {
  if (req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE') {
    return sendJson(res, 403, {
      code: 'PARTICIPANT_LOCKED',
      message: 'Hồ sơ đã được khóa và không thể tự thay đổi.',
    });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, {
      code: 'LIVE_NOT_OPEN',
      message: 'Live chưa mở.',
    });
  }

  // Strictly derive participant identity from Authorization: Bearer <token>;
  // never trust any participant_id from query/body.
  const rawToken = extractBearerToken(req);
  if (!rawToken || rawToken.length < 32) {
    return sendJson(res, 401, {
      code: 'UNAUTHORIZED',
      message: 'Thiếu hoặc sai mã truy cập.',
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const tokenHash = hashAccessToken(rawToken);

    const { data: participant, error } = await supabase
      .from('participants')
      .select(
        `
        id,
        cohort_id,
        email_normalized,
        full_name,
        facebook,
        instagram,
        club,
        admin_class,
        shield_enabled,
        hidden_class,
        interest_tags,
        available_slots,
        portrait_path,
        consented_at,
        status,
        locked_at,
        created_at,
        lessons_cohort (
          id,
          name,
          major,
          cohort,
          status
        )
      `
      )
      .eq('access_token_hash', tokenHash)
      .maybeSingle();

    if (error) {
      return sendJson(res, 500, {
        code: 'LOOKUP_FAILED',
        message: 'Không thể tải hồ sơ lúc này.',
      });
    }

    if (!participant) {
      return sendJson(res, 401, {
        code: 'INVALID_TOKEN',
        message: 'Mã truy cập không hợp lệ hoặc đã được host cấp lại.',
      });
    }

    let portraitUrl = null;
    if (participant.portrait_path) {
      const { data: signedData } = await supabase.storage
        .from(PORTRAITS_BUCKET)
        .createSignedUrl(
          participant.portrait_path,
          PORTRAIT_SIGNED_URL_TTL_SECONDS
        );
      portraitUrl = signedData?.signedUrl || null;
    }

    const cohort = Array.isArray(participant.lessons_cohort)
      ? participant.lessons_cohort[0] || null
      : participant.lessons_cohort || null;

    return sendJson(res, 200, {
      participant: {
        id: participant.id,
        cohortId: participant.cohort_id,
        emailMasked: maskEmailForLog(participant.email_normalized),
        fullName: participant.full_name,
        facebook: participant.facebook,
        instagram: participant.instagram,
        club: participant.club,
        adminClass: participant.admin_class,
        shieldEnabled: participant.shield_enabled,
        hiddenClass: participant.hidden_class,
        interestTags: participant.interest_tags,
        availableSlots: participant.available_slots,
        status: participant.status,
        lockedAt: participant.locked_at,
        consentedAt: participant.consented_at,
        createdAt: participant.created_at,
      },
      cohort,
      portraitUrl,
      portraitUrlExpiresInSeconds: PORTRAIT_SIGNED_URL_TTL_SECONDS,
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi khi tải thông tin hồ sơ.',
    });
  }
}
