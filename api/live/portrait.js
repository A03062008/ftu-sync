import crypto from 'node:crypto';
import {
  PORTRAITS_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from '../_lib/supabase.js';
import {
  MAX_PORTRAIT_BYTES,
  detectImageMagicBytes,
  enforceRateLimit,
  getClientIpHash,
  parseJsonBody,
  sendJson,
} from '../_lib/security.js';
import { portraitUploadBodySchema } from '../_lib/validation.js';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '8mb',
    },
  },
};

export default async function handler(req, res) {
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
    // 1. Check active cohort registration status
    const { data: cohort, error: cohortError } = await supabase
      .from('lessons_cohort')
      .select('id, status')
      .eq('is_active', true)
      .maybeSingle();

    if (cohortError || !cohort || cohort.status !== 'registration_open') {
      return sendJson(res, 403, {
        code: 'REGISTRATION_CLOSED',
        message: 'Live chưa mở đăng ký.',
      });
    }

    // 2. Enforce IP-based rate limit (15 portrait uploads / 10 minutes)
    const ipHash = getClientIpHash(req);
    const rateCheck = await enforceRateLimit(supabase, {
      scope: 'portrait',
      ipHash,
      maxRequests: 15,
      windowSeconds: 600,
    });
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      return sendJson(res, 429, {
        code: 'RATE_LIMITED',
        message: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.',
      });
    }

    // 3. Parse and validate request body
    const rawBody = parseJsonBody(req);
    if (!rawBody) {
      return sendJson(res, 400, {
        code: 'INVALID_BODY',
        message: 'Dữ liệu tải lên không hợp lệ.',
      });
    }

    const parsed = portraitUploadBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return sendJson(res, 400, {
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Dữ liệu ảnh không hợp lệ.',
      });
    }

    // Strip optional data URL prefix safely
    const base64Payload = parsed.data.imageBase64.replace(
      /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
      ''
    );

    if (!/^[A-Za-z0-9+/=\r\n]+$/.test(base64Payload)) {
      return sendJson(res, 400, {
        code: 'INVALID_IMAGE_ENCODING',
        message: 'Định dạng dữ liệu ảnh không hợp lệ.',
      });
    }

    const buffer = Buffer.from(base64Payload, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_PORTRAIT_BYTES) {
      return sendJson(res, 413, {
        code: 'IMAGE_TOO_LARGE',
        message: 'Ảnh vượt quá giới hạn tối đa 5 MB.',
      });
    }

    // 4. Inspect binary magic bytes (strictly JPEG or WebP only)
    const detected = detectImageMagicBytes(buffer);
    if (!detected) {
      return sendJson(res, 415, {
        code: 'UNSUPPORTED_IMAGE_TYPE',
        message: 'Chỉ hỗ trợ ảnh chụp định dạng JPEG hoặc WebP.',
      });
    }

    // 5. Upload to private bucket under non-guessable UUID path
    const portraitPath = `staging/${crypto.randomUUID()}.${detected.ext}`;
    const { error: uploadError } = await supabase.storage
      .from(PORTRAITS_BUCKET)
      .upload(portraitPath, buffer, {
        contentType: detected.mime,
        upsert: false,
      });

    if (uploadError) {
      return sendJson(res, 502, {
        code: 'UPLOAD_FAILED',
        message: 'Không thể lưu ảnh lúc này, vui lòng thử lại.',
      });
    }

    return sendJson(res, 201, {
      portraitPath,
      mime: detected.mime,
      sizeBytes: buffer.length,
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi khi xử lý ảnh, vui lòng thử lại.',
    });
  }
}
