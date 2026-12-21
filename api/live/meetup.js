import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';
import {
  extractBearerToken,
  hashAccessToken,
  sendJson,
} from '../_lib/security.js';

/**
 * Step 4 -> Step 5 mutual meetup confirmation ("Chốt hẹn 18 phút").
 * Once both participants confirm, both proceed to Step 5 sharing the same recognition_code
 * and revealing clear portraits (if uploaded).
 */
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
      message: 'Thiếu mã phiên đăng nhập.',
    });
  }

  const supabase = getSupabaseAdmin();

  try {
    const tokenHash = hashAccessToken(rawToken);
    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .select('id, batch_id')
      .eq('access_token_hash', tokenHash)
      .maybeSingle();

    if (participantError || !participant) {
      return sendJson(res, 401, {
        code: 'INVALID_TOKEN',
        message: 'Phiên đăng nhập không hợp lệ.',
      });
    }

    const { data: matchRow, error: matchError } = await supabase
      .from('matches')
      .select('*')
      .eq('batch_id', participant.batch_id)
      .or(
        `participant_a_id.eq.${participant.id},participant_b_id.eq.${participant.id}`
      )
      .maybeSingle();

    if (matchError || !matchRow) {
      return sendJson(res, 404, {
        code: 'MATCH_NOT_FOUND',
        message: 'Không tìm thấy cặp ghép của bạn.',
      });
    }

    const isSideA = matchRow.participant_a_id === participant.id;
    const updatePatch = isSideA
      ? { a_confirmed_meetup: true }
      : { b_confirmed_meetup: true };

    const { data: updated, error: updateError } = await supabase
      .from('matches')
      .update(updatePatch)
      .eq('id', matchRow.id)
      .select('*')
      .single();

    if (updateError || !updated) {
      return sendJson(res, 500, {
        code: 'CONFIRM_FAILED',
        message: 'Không thể xác nhận chốt hẹn lúc này.',
      });
    }

    const myConfirmedMeetup = isSideA
      ? Boolean(updated.a_confirmed_meetup)
      : Boolean(updated.b_confirmed_meetup);
    const partnerConfirmedMeetup = isSideA
      ? Boolean(updated.b_confirmed_meetup)
      : Boolean(updated.a_confirmed_meetup);

    return sendJson(res, 200, {
      matchId: updated.id,
      recognitionCode: updated.recognition_code,
      myConfirmedMeetup,
      partnerConfirmedMeetup,
      bothConfirmedMeetup: myConfirmedMeetup && partnerConfirmedMeetup,
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi máy chủ khi chốt hẹn.',
    });
  }
}
