import crypto from 'node:crypto';
import {
  PORTRAITS_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from '../_lib/supabase.js';
import {
  MAX_PORTRAIT_BYTES,
  detectImageMagicBytes,
  extractBearerToken,
  hashAccessToken,
  parseJsonBody,
  sendJson,
} from '../_lib/security.js';
import { portraitUploadBodySchema } from '../_lib/validation.js';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '3mb',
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
      code: 'BACKEND_UNCONFIGURED',
      message: 'Chưa cấu hình backend Supabase.',
    });
  }

  const rawToken = extractBearerToken(req);
  if (!rawToken || rawToken.length < 32) {
    return sendJson(res, 401, {
      code: 'UNAUTHORIZED',
      message: 'Phiên đăng nhập không hợp lệ. Vui lòng quay lại Bước 1.',
    });
  }

  const supabase = getSupabaseAdmin();

  try {
    // Verify participant & ensure their batch is still open for profile updates
    const tokenHash = hashAccessToken(rawToken);
    const { data: participant, error: lookupError } = await supabase
      .from('participants')
      .select('id, batch_id, batches ( id, status )')
      .eq('access_token_hash', tokenHash)
      .maybeSingle();

    if (lookupError || !participant) {
      return sendJson(res, 401, {
        code: 'INVALID_TOKEN',
        message: 'Phiên không hợp lệ, vui lòng nhập lại email + mã đợt ở Bước 1.',
      });
    }

    const batch = Array.isArray(participant.batches)
      ? participant.batches[0]
      : participant.batches;

    if (!batch || batch.status !== 'registration_open') {
      return sendJson(res, 403, {
        code: 'BATCH_LOCKED',
        message: 'Đợt ghép cặp đã chốt sổ, không thể thay đổi ảnh hồ sơ.',
      });
    }

    const rawBody = parseJsonBody(req);
    if (!rawBody) {
      return sendJson(res, 400, {
        code: 'INVALID_BODY',
        message: 'Dữ liệu ảnh không hợp lệ.',
      });
    }

    const parsed = portraitUploadBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return sendJson(res, 400, {
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Ảnh không hợp lệ.',
      });
    }

    const base64Payload = parsed.data.imageBase64.replace(
      /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
      ''
    );

    if (!/^[A-Za-z0-9+/=\r\n]+$/.test(base64Payload)) {
      return sendJson(res, 400, {
        code: 'INVALID_ENCODING',
        message: 'Định dạng dữ liệu ảnh không hợp lệ.',
      });
    }

    const buffer = Buffer.from(base64Payload, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_PORTRAIT_BYTES) {
      return sendJson(res, 413, {
        code: 'IMAGE_TOO_LARGE',
        message: 'Ảnh vượt quá dung lượng cho phép (< 1MB). Vui lòng chụp lại.',
      });
    }

    const detected = detectImageMagicBytes(buffer);
    if (!detected) {
      return sendJson(res, 415, {
        code: 'UNSUPPORTED_IMAGE_TYPE',
        message: 'Chỉ hỗ trợ ảnh định dạng JPEG hoặc WebP.',
      });
    }

    const portraitPath = `portraits/${crypto.randomUUID()}.${detected.ext}`;
    const { error: uploadError } = await supabase.storage
      .from(PORTRAITS_BUCKET)
      .upload(portraitPath, buffer, {
        contentType: detected.mime,
        upsert: false,
      });

    if (uploadError) {
      return sendJson(res, 502, {
        code: 'UPLOAD_FAILED',
        message: 'Không thể lưu ảnh lúc này, bạn có thể thử lại hoặc bỏ qua dùng avatar ẩn danh.',
      });
    }

    return sendJson(res, 201, {
      portraitUrl: portraitPath,
      mime: detected.mime,
      sizeBytes: buffer.length,
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi xử lý ảnh, bạn có thể thử lại hoặc bỏ qua.',
    });
  }
}
