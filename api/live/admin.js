import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';
import {
  generateAccessToken,
  hashAccessToken,
  parseJsonBody,
  sendJson,
  verifyAdminToken,
} from '../_lib/security.js';
import { adminActionSchema } from '../_lib/validation.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, {
      code: 'BACKEND_UNCONFIGURED',
      message: 'Chưa cấu hình Supabase backend.',
    });
  }

  const authCheck = verifyAdminToken(req);
  if (!authCheck.configured) {
    return sendJson(res, 503, {
      code: 'ADMIN_TOKEN_UNCONFIGURED',
      message: 'Chưa cấu hình ADMIN_API_TOKEN trên server.',
    });
  }
  if (!authCheck.ok) {
    return sendJson(res, 401, {
      code: 'UNAUTHORIZED',
      message: 'Token quản trị không hợp lệ.',
    });
  }

  const rawBody = parseJsonBody(req);
  if (!rawBody) {
    return sendJson(res, 400, {
      code: 'INVALID_BODY',
      message: 'Payload JSON không hợp lệ.',
    });
  }

  const parsed = adminActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return sendJson(res, 400, {
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Tham số không hợp lệ.',
      fields: parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
  }

  const supabase = getSupabaseAdmin();
  const payload = parsed.data;

  try {
    if (payload.action === 'create_class') {
      // Deactivate any previous active class to satisfy single-active-class constraint
      await supabase
        .from('lessons_cohort')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('is_active', true);

      const { data: created, error: createError } = await supabase
        .from('lessons_cohort')
        .insert({
          name: payload.name,
          major: payload.major,
          cohort: payload.cohort,
          status: payload.status,
          is_active: true,
        })
        .select('id, name, major, cohort, status, is_active, created_at')
        .single();

      if (createError || !created) {
        return sendJson(res, 500, {
          code: 'CREATE_CLASS_FAILED',
          message: 'Không thể tạo lớp showcase mới.',
        });
      }

      await supabase.from('audit_logs').insert({
        actor: 'admin',
        action: 'create_class',
        target_type: 'lessons_cohort',
        target_id: created.id,
        reason: payload.reason,
        metadata: {
          name: created.name,
          major: created.major,
          cohort: created.cohort,
          status: created.status,
        },
      });

      return sendJson(res, 201, { cohort: created });
    }

    if (payload.action === 'set_status') {
      let query = supabase
        .from('lessons_cohort')
        .update({
          status: payload.status,
          updated_at: new Date().toISOString(),
        });

      if (payload.cohortId) {
        query = query.eq('id', payload.cohortId);
      } else {
        query = query.eq('is_active', true);
      }

      const { data: updated, error: updateError } = await query
        .select('id, name, major, cohort, status, updated_at')
        .maybeSingle();

      if (updateError || !updated) {
        return sendJson(res, 404, {
          code: 'COHORT_NOT_FOUND',
          message: 'Không tìm thấy lớp showcase đang hoạt động.',
        });
      }

      await supabase.from('audit_logs').insert({
        actor: 'admin',
        action: 'set_status',
        target_type: 'lessons_cohort',
        target_id: updated.id,
        reason: payload.reason,
        metadata: { status: updated.status },
      });

      return sendJson(res, 200, { cohort: updated });
    }

    if (payload.action === 'reissue_token') {
      const newToken = generateAccessToken();
      const newTokenHash = hashAccessToken(newToken);

      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        'admin_reissue_participant_token',
        {
          p_email: payload.email,
          p_new_token_hash: newTokenHash,
          p_reason: payload.reason,
          p_actor: 'admin',
        }
      );

      if (rpcError || !rpcResult) {
        return sendJson(res, 500, {
          code: 'REISSUE_FAILED',
          message: 'Không thể cấp lại mã truy cập.',
        });
      }

      if (rpcResult.outcome === 'not_found') {
        return sendJson(res, 404, {
          code: 'PARTICIPANT_NOT_FOUND',
          message: 'Không tìm thấy hồ sơ với email đã nhập.',
        });
      }

      return sendJson(res, 200, {
        participantId: rpcResult.participant_id,
        accessToken: newToken,
      });
    }

    if (payload.action === 'override_participant') {
      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        'admin_override_participant',
        {
          p_participant_id: payload.participantId,
          p_patch: payload.patch,
          p_reason: payload.reason,
          p_actor: 'admin',
        }
      );

      if (rpcError || !rpcResult) {
        return sendJson(res, 400, {
          code: 'OVERRIDE_FAILED',
          message:
            'Không thể cập nhật hồ sơ (kiểm tra ràng buộc dữ liệu: 3 thẻ, >=1 ca, ít nhất FB hoặc IG).',
        });
      }

      if (rpcResult.outcome === 'not_found') {
        return sendJson(res, 404, {
          code: 'PARTICIPANT_NOT_FOUND',
          message: 'Không tìm thấy hồ sơ cần chỉnh sửa.',
        });
      }

      return sendJson(res, 200, {
        outcome: rpcResult.outcome,
        participantId: rpcResult.participant_id,
        changedFields: rpcResult.changed_fields || [],
      });
    }

    return sendJson(res, 400, { code: 'UNKNOWN_ACTION', message: 'Hành động không hợp lệ.' });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi xử lý yêu cầu quản trị.',
    });
  }
}
