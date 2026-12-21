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
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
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

  try {
    const supabase = getSupabaseAdmin();
    const tokenHash = hashAccessToken(rawToken);

    const { data: participant, error } = await supabase
      .from('participants')
      .select('*, batches ( id, code, name, status, created_at )')
      .eq('access_token_hash', tokenHash)
      .maybeSingle();

    if (error) {
      return sendJson(res, 500, {
        code: 'LOOKUP_FAILED',
        message: 'Không thể tải thông tin phiên.',
      });
    }

    if (!participant) {
      return sendJson(res, 401, {
        code: 'INVALID_TOKEN',
        message: 'Phiên đã hết hạn. Vui lòng nhập lại email và mã đợt.',
      });
    }

    const batch = Array.isArray(participant.batches)
      ? participant.batches[0] || null
      : participant.batches || null;

    let myPortraitSignedUrl = null;
    if (participant.portrait_url) {
      const { data: signedOwn } = await supabase.storage
        .from(PORTRAITS_BUCKET)
        .createSignedUrl(
          participant.portrait_url,
          PORTRAIT_SIGNED_URL_TTL_SECONDS
        );
      myPortraitSignedUrl = signedOwn?.signedUrl || null;
    }

    // Lookup match if batch has published results
    let matchPayload = null;
    if (batch && batch.status !== 'registration_open') {
      const { data: matchRow } = await supabase
        .from('matches')
        .select('*')
        .eq('batch_id', batch.id)
        .or(
          `participant_a_id.eq.${participant.id},participant_b_id.eq.${participant.id}`
        )
        .maybeSingle();

      if (matchRow) {
        const isSideA = matchRow.participant_a_id === participant.id;
        const partnerId = isSideA
          ? matchRow.participant_b_id
          : matchRow.participant_a_id;

        const { data: partnerRow } = await supabase
          .from('participants')
          .select('id, display_alias, profile_data, portrait_url')
          .eq('id', partnerId)
          .maybeSingle();

        let partnerPortraitSignedUrl = null;
        if (partnerRow?.portrait_url) {
          const { data: signedPartner } = await supabase.storage
            .from(PORTRAITS_BUCKET)
            .createSignedUrl(
              partnerRow.portrait_url,
              PORTRAIT_SIGNED_URL_TTL_SECONDS
            );
          partnerPortraitSignedUrl = signedPartner?.signedUrl || null;
        }

        const myConfirmedMeetup = isSideA
          ? Boolean(matchRow.a_confirmed_meetup)
          : Boolean(matchRow.b_confirmed_meetup);
        const partnerConfirmedMeetup = isSideA
          ? Boolean(matchRow.b_confirmed_meetup)
          : Boolean(matchRow.a_confirmed_meetup);
        const bothConfirmedMeetup = myConfirmedMeetup && partnerConfirmedMeetup;

        const partnerProfile = partnerRow?.profile_data || {};

        matchPayload = {
          id: matchRow.id,
          batchId: matchRow.batch_id,
          compatibilityScore: Number(matchRow.compatibility_score),
          scoreBreakdown: matchRow.score_breakdown || {},
          recognitionCode: matchRow.recognition_code,
          myConfirmedMeetup,
          partnerConfirmedMeetup,
          bothConfirmedMeetup,
          createdAt: matchRow.created_at,
          partner: {
            displayAlias: partnerRow?.display_alias || 'Ẩn số FTU',
            club: partnerProfile.club || null,
            interestTags: Array.isArray(partnerProfile.interestTags)
              ? partnerProfile.interestTags
              : [],
            availableSlots: Array.isArray(partnerProfile.availableSlots)
              ? partnerProfile.availableSlots
              : [],
            hasPortrait: Boolean(partnerRow?.portrait_url),
            // Signed URL is rendered blurred (blur-md) at Step 3 and clear at Step 5
            portraitSignedUrl: partnerPortraitSignedUrl,
            // Progressive reveal: real name & social contacts only unlocked once both confirm meetup (Step 5)
            revealedName: bothConfirmedMeetup
              ? partnerProfile.fullName || partnerRow?.display_alias || 'Bạn cùng đợt FTU'
              : null,
            revealedFacebook: bothConfirmedMeetup
              ? partnerProfile.facebook || null
              : null,
            revealedInstagram: bothConfirmedMeetup
              ? partnerProfile.instagram || null
              : null,
          },
        };
      }
    }

    return sendJson(res, 200, {
      batch,
      participant: {
        id: participant.id,
        batchId: participant.batch_id,
        emailMasked: maskEmailForLog(participant.email_normalized),
        displayAlias: participant.display_alias,
        profileData: participant.profile_data || {},
        portraitPath: participant.portrait_url || null,
        portraitSignedUrl: myPortraitSignedUrl,
        status: participant.status,
      },
      match: matchPayload,
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi máy chủ khi tải phiên.',
    });
  }
}
