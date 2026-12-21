import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';
import {
  parseJsonBody,
  sendJson,
  verifyAdminToken,
} from '../_lib/security.js';
import { adminActionSchema } from '../_lib/validation.js';
import { runBatchMatching } from '../_lib/matching.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, {
      code: 'BACKEND_UNCONFIGURED',
      message: 'Chưa cấu hình SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY trên server.',
    });
  }

  const authCheck = verifyAdminToken(req);
  if (!authCheck.configured) {
    return sendJson(res, 503, {
      code: 'ADMIN_PASSCODE_UNCONFIGURED',
      message: 'Chưa cấu hình biến môi trường ADMIN_PASSCODE trên server.',
    });
  }
  if (!authCheck.ok) {
    return sendJson(res, 401, {
      code: 'UNAUTHORIZED',
      message: 'Mã quản trị (ADMIN_PASSCODE) không đúng.',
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
    });
  }

  const supabase = getSupabaseAdmin();
  const payload = parsed.data;

  try {
    if (payload.action === 'list_batches') {
      const { data: batches, error: batchErr } = await supabase
        .from('batches')
        .select('id, code, name, status, created_at')
        .order('created_at', { ascending: false })
        .limit(30);

      if (batchErr) {
        return sendJson(res, 500, {
          code: 'LIST_FAILED',
          message: 'Không thể tải danh sách các đợt ghép.',
        });
      }

      const batchList = batches || [];
      const batchIds = batchList.map((b) => b.id);

      let participants = [];
      let matches = [];
      if (batchIds.length > 0) {
        const [{ data: pRows }, { data: mRows }] = await Promise.all([
          supabase
            .from('participants')
            .select('id, batch_id, status, profile_data, portrait_url')
            .in('batch_id', batchIds),
          supabase
            .from('matches')
            .select('id, batch_id, compatibility_score')
            .in('batch_id', batchIds),
        ]);
        participants = pRows || [];
        matches = mRows || [];
      }

      const enriched = batchList.map((b) => {
        const bParticipants = participants.filter((p) => p.batch_id === b.id);
        const bMatches = matches.filter((m) => m.batch_id === b.id);
        const readyCount = bParticipants.filter(
          (p) =>
            p.profile_data?.profileCompleted ||
            (Array.isArray(p.profile_data?.interestTags) &&
              p.profile_data.interestTags.length > 0)
        ).length;
        const portraitCount = bParticipants.filter((p) =>
          Boolean(p.portrait_url)
        ).length;
        const unpairedCount = bParticipants.filter(
          (p) => p.status === 'unpaired'
        ).length;

        return {
          ...b,
          stats: {
            totalParticipants: bParticipants.length,
            readyParticipants: readyCount,
            withPortrait: portraitCount,
            matchCount: bMatches.length,
            unpairedCount,
          },
        };
      });

      return sendJson(res, 200, { batches: enriched });
    }

    if (payload.action === 'create_batch') {
      const { data: created, error: createErr } = await supabase
        .from('batches')
        .insert({
          code: payload.code,
          name: payload.name,
          status: 'registration_open',
        })
        .select('id, code, name, status, created_at')
        .single();

      if (createErr) {
        if (createErr.code === '23505') {
          return sendJson(res, 409, {
            code: 'DUPLICATE_BATCH_CODE',
            message: `Mã đợt "${payload.code}" đã tồn tại. Hãy chọn mã khác (VD: FTU-K65-B2).`,
          });
        }
        return sendJson(res, 500, {
          code: 'CREATE_BATCH_FAILED',
          message: 'Không thể tạo đợt ghép mới.',
        });
      }

      return sendJson(res, 201, { batch: created });
    }

    if (payload.action === 'set_batch_status') {
      const { data: updated, error: updateErr } = await supabase
        .from('batches')
        .update({ status: payload.status })
        .eq('id', payload.batchId)
        .select('id, code, name, status, created_at')
        .maybeSingle();

      if (updateErr || !updated) {
        return sendJson(res, 404, {
          code: 'BATCH_NOT_FOUND',
          message: 'Không tìm thấy đợt ghép.',
        });
      }

      return sendJson(res, 200, { batch: updated });
    }

    if (payload.action === 'run_matching') {
      const { data: batch, error: batchErr } = await supabase
        .from('batches')
        .select('id, code, name, status')
        .eq('id', payload.batchId)
        .maybeSingle();

      if (batchErr || !batch) {
        return sendJson(res, 404, {
          code: 'BATCH_NOT_FOUND',
          message: 'Không tìm thấy đợt ghép.',
        });
      }

      // FR-05 Idempotent: if already published, return existing results without re-running!
      if (batch.status === 'matching_published') {
        const { data: existingMatches } = await supabase
          .from('matches')
          .select('id, compatibility_score, recognition_code')
          .eq('batch_id', batch.id);
        const { count: unpairedCount } = await supabase
          .from('participants')
          .select('id', { count: 'exact', head: true })
          .eq('batch_id', batch.id)
          .eq('status', 'unpaired');

        return sendJson(res, 200, {
          alreadyPublished: true,
          batch,
          matchCount: (existingMatches || []).length,
          unpairedCount: Number(unpairedCount || 0),
          message: 'Đợt này đã được ghép và công bố trước đó (trả lại kết quả hiện có).',
        });
      }

      // Fetch all participants in this batch
      const { data: participants, error: pErr } = await supabase
        .from('participants')
        .select('id, batch_id, display_alias, profile_data, status')
        .eq('batch_id', batch.id);

      if (pErr) {
        return sendJson(res, 500, {
          code: 'FETCH_PARTICIPANTS_FAILED',
          message: 'Không thể tải danh sách sinh viên trong đợt này.',
        });
      }

      const eligible = (participants || []).filter(
        (p) =>
          p.profile_data?.profileCompleted ||
          (Array.isArray(p.profile_data?.interestTags) &&
            p.profile_data.interestTags.length > 0)
      );

      if (eligible.length < 2) {
        return sendJson(res, 400, {
          code: 'NOT_ENOUGH_PARTICIPANTS',
          message: `Cần ít nhất 2 sinh viên đã hoàn tất Bước 2 để chạy ghép cặp (hiện có ${eligible.length}).`,
        });
      }

      // Run deterministic 1-1 matching engine (FR-05)
      const { matches: computedMatches, unpairedIds } = runBatchMatching({
        batchId: batch.id,
        batchCode: batch.code,
        participants: eligible,
      });

      // Also mark incomplete joiners in this batch as unpaired
      const eligibleIdSet = new Set(eligible.map((p) => p.id));
      const incompleteIds = (participants || [])
        .filter((p) => !eligibleIdSet.has(p.id))
        .map((p) => p.id);
      const allUnpairedIds = [...new Set([...unpairedIds, ...incompleteIds])];

      // Insert computed matches
      if (computedMatches.length > 0) {
        const { error: insertMatchErr } = await supabase
          .from('matches')
          .insert(computedMatches);

        if (insertMatchErr) {
          return sendJson(res, 500, {
            code: 'SAVE_MATCHES_FAILED',
            message: 'Không thể lưu kết quả ghép cặp vào database.',
          });
        }

        const matchedParticipantIds = computedMatches.flatMap((m) => [
          m.participant_a_id,
          m.participant_b_id,
        ]);
        await supabase
          .from('participants')
          .update({ status: 'matched' })
          .in('id', matchedParticipantIds);
      }

      if (allUnpairedIds.length > 0) {
        await supabase
          .from('participants')
          .update({ status: 'unpaired' })
          .in('id', allUnpairedIds);
      }

      // Publish batch (automatically locks further profile updates via DB trigger & API!)
      const { data: publishedBatch } = await supabase
        .from('batches')
        .update({ status: 'matching_published' })
        .eq('id', batch.id)
        .select('id, code, name, status, created_at')
        .single();

      return sendJson(res, 200, {
        alreadyPublished: false,
        batch: publishedBatch || { ...batch, status: 'matching_published' },
        matchCount: computedMatches.length,
        unpairedCount: allUnpairedIds.length,
        message: `Đã ghép thành công ${computedMatches.length} cặp (${allUnpairedIds.length} người ở trạng thái chưa có cặp).`,
      });
    }

    return sendJson(res, 400, {
      code: 'UNKNOWN_ACTION',
      message: 'Hành động quản trị không hợp lệ.',
    });
  } catch {
    return sendJson(res, 500, {
      code: 'INTERNAL_ERROR',
      message: 'Có lỗi máy chủ khi thực thi lệnh quản trị.',
    });
  }
}
