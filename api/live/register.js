import {
  PORTRAITS_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from '../_lib/supabase.js';
import {
  enforceRateLimit,
  generateAccessToken,
  getClientIpHash,
  hashAccessToken,
  parseJsonBody,
  sendJson,
} from '../_lib/security.js';
import { registerParticipantSchema } from '../_lib/validation.js';
import { maskEmailForLog } from '../../src/utils/liveValidation.js';

export default async function handler(req, res) {
  if (req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE') {
    return sendJson(res, 403, {
      code: 'PARTICIPANT_LOCKED',
      message: 'Hồ sơ đã được khóa và không thể tự thay đổi.',
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, {
      code: 'LIVE_NOT_OPEN',
      message: 'Live chưa mở.',
    });
  }

  const supabase = getSupabaseAdmin();

  try {
    // 1. Enforce IP-based rate limit (10 registration attempts / 10 minutes)
    const ipHash = getClientIpHash(req);
    const rateCheck = await enforceRateLimit(supabase, {
      scope: 'register',
      ipHash,
      maxRequests: 10,
      windowSeconds: 600,
    });
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      return sendJson(res, 429, {
        code: 'RATE_LIMITED',
        message: 'Bạn gửi đăng ký quá nhiều lần, vui lòng thử lại sau ít phút.',
      });
    }

    // 2. Parse & strictly validate body with Zod
    const rawBody = parseJsonBody(req);
    if (!rawBody) {
      return sendJson(res, 400, {
        code: 'INVALID_BODY',
        message: 'Dữ liệu đăng ký không hợp lệ.',
      });
    }

    const parsed = registerParticipantSchema.safeParse(rawBody);
    if (!parsed.success) {
      return sendJson(res, 400, {
        code: 'VALIDATION_ERROR',
        message:
          parsed.error.issues[0]?.message ||
          'Vui lòng kiểm tra lại thông tin đăng ký.',
        fields: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    const data = parsed.data;

    // 3. Verify uploaded portrait exists inside private bucket before registering
    const fileName = data.portraitPath.replace(/^staging\//, '');
    const { data: listedFiles, error: listError } = await supabase.storage
      .from(PORTRAITS_BUCKET)
      .list('staging', { limit: 1, search: fileName });

    const portraitExists =
      !listError &&
      Array.isArray(listedFiles) &&
      listedFiles.some((f) => f.name === fileName);

    if (!portraitExists) {
      return sendJson(res, 400, {
        code: 'PORTRAIT_NOT_FOUND',
        message: 'Không tìm thấy ảnh chân dung đã tải lên. Vui lòng chụp lại ảnh.',
      });
    }

    // 4. Generate 32-byte cryptographic access token; DB stores ONLY SHA-256 hash
    const rawAccessToken = generateAccessToken();
    const accessTokenHash = hashAccessToken(rawAccessToken);

    // 5. Atomic Postgres registration (INSERT ... ON CONFLICT (email_normalized) DO NOTHING)
    const { data: rpcResult, error: rpcError } = await supabase.rpc(
      'register_live_participant',
      {
        p_email: data.email,
        p_full_name: data.fullName,
        p_facebook: data.facebook,
        p_instagram: data.instagram,
        p_club: data.club,
        p_admin_class: data.adminClass,
        p_shield_enabled: data.shieldEnabled,
        p_hidden_class: data.shieldEnabled ? data.hiddenClass : null,
        p_interest_tags: data.interestTags,
        p_available_slots: data.availableSlots,
        p_portrait_path: data.portraitPath,
        p_access_token_hash: accessTokenHash,
      }
    );

    if (rpcError || !rpcResult) {
      return sendJson(res, 500, {
        code: 'REGISTER_FAILED',
        message: 'Không thể lưu hồ sơ lúc này, vui lòng thử lại.',
      });
    }

    if (rpcResult.outcome === 'not_open') {
      return sendJson(res, 503, {
        code: 'LIVE_NOT_OPEN',
        message: 'Live chưa mở.',
      });
    }

    if (rpcResult.outcome === 'registration_closed') {
      return sendJson(res, 403, {
        code: 'REGISTRATION_CLOSED',
        message: 'Hiện không trong thời gian mở đăng ký Live.',
      });
    }

    if (rpcResult.outcome === 'duplicate_email') {
      return sendJson(res, 409, {
        code: 'EMAIL_ALREADY_REGISTERED',
        message:
          'Email này đã đăng ký trước đó. Nếu có nhầm lẫn hoặc mất mã truy cập, vui lòng nhờ host hỗ trợ.',
      });
    }

    if (rpcResult.outcome !== 'created' || !rpcResult.participant) {
      return sendJson(res, 500, {
        code: 'REGISTER_FAILED',
        message: 'Không thể hoàn tất đăng ký, vui lòng thử lại.',
      });
    }

    const p = rpcResult.participant;
    return sendJson(res, 201, {
      accessToken: rawAccessToken,
      participant: {
        id: p.id,
        cohortId: p.cohort_id,
        emailMasked: maskEmailForLog(data.email),
        fullName: p.full_name,
        facebook: p.facebook,
        instagram: p.instagram,
        club: p.club,
        adminClass: p.admin_class,
        shieldEnabled: p.shield_enabled,
        hiddenClass: p.hidden_class,
        interestTags: p.interest_tags,
        availableSlots: p.available_slots,
        status: p.status,
        lockedAt: p.locked_at,
        consentedAt: p.consented_at,
        createdAt: p.created_at,
      },
      cohort: rpcResult.cohort || null,
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi xảy ra khi đăng ký, vui lòng thử lại.',
    });
  }
}
