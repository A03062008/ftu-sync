import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';
import {
  extractBearerToken,
  hashAccessToken,
  parseJsonBody,
  sendJson,
} from '../_lib/security.js';
import { sendMessageSchema } from '../_lib/validation.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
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
      .select('id, batch_id, status')
      .eq('access_token_hash', tokenHash)
      .maybeSingle();

    if (participantError || !participant) {
      return sendJson(res, 401, {
        code: 'INVALID_TOKEN',
        message: 'Phiên không hợp lệ.',
      });
    }

    const { data: matchRow, error: matchError } = await supabase
      .from('matches')
      .select('id, participant_a_id, participant_b_id, a_confirmed_meetup, b_confirmed_meetup, recognition_code')
      .eq('batch_id', participant.batch_id)
      .or(
        `participant_a_id.eq.${participant.id},participant_b_id.eq.${participant.id}`
      )
      .maybeSingle();

    if (matchError || !matchRow) {
      return sendJson(res, 404, {
        code: 'MATCH_NOT_FOUND',
        message: 'Bạn chưa có cặp ghép trong đợt này.',
      });
    }

    const isSideA = matchRow.participant_a_id === participant.id;
    const meetupState = {
      myConfirmedMeetup: isSideA
        ? Boolean(matchRow.a_confirmed_meetup)
        : Boolean(matchRow.b_confirmed_meetup),
      partnerConfirmedMeetup: isSideA
        ? Boolean(matchRow.b_confirmed_meetup)
        : Boolean(matchRow.a_confirmed_meetup),
      bothConfirmedMeetup:
        Boolean(matchRow.a_confirmed_meetup) && Boolean(matchRow.b_confirmed_meetup),
      recognitionCode: matchRow.recognition_code,
    };

    if (req.method === 'GET') {
      const { data: rows, error: msgError } = await supabase
        .from('messages')
        .select('id, sender_id, content, created_at')
        .eq('match_id', matchRow.id)
        .order('created_at', { ascending: true })
        .limit(200);

      if (msgError) {
        return sendJson(res, 500, {
          code: 'FETCH_MESSAGES_FAILED',
          message: 'Không thể tải tin nhắn.',
        });
      }

      const messages = (rows || []).map((row) => ({
        id: row.id,
        sender: row.sender_id === participant.id ? 'user' : 'peer',
        text: row.content,
        createdAt: row.created_at,
      }));

      return sendJson(res, 200, {
        matchId: matchRow.id,
        messages,
        meetupState,
      });
    }

    // POST: send new real message to matched partner
    const rawBody = parseJsonBody(req);
    if (!rawBody) {
      return sendJson(res, 400, {
        code: 'INVALID_BODY',
        message: 'Nội dung tin nhắn không hợp lệ.',
      });
    }

    const parsed = sendMessageSchema.safeParse(rawBody);
    if (!parsed.success) {
      return sendJson(res, 400, {
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Tin nhắn không hợp lệ.',
      });
    }

    const { data: inserted, error: insertError } = await supabase
      .from('messages')
      .insert({
        match_id: matchRow.id,
        sender_id: participant.id,
        content: parsed.data.content,
      })
      .select('id, sender_id, content, created_at')
      .single();

    if (insertError || !inserted) {
      return sendJson(res, 500, {
        code: 'SEND_FAILED',
        message: 'Không thể gửi tin nhắn lúc này, vui lòng thử lại.',
      });
    }

    return sendJson(res, 201, {
      message: {
        id: inserted.id,
        sender: 'user',
        text: inserted.content,
        createdAt: inserted.created_at,
      },
      meetupState,
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi máy chủ khi xử lý tin nhắn.',
    });
  }
}
