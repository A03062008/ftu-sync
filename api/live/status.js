import { getSupabaseAdmin, isSupabaseConfigured } from '../_lib/supabase.js';
import { sendJson } from '../_lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  if (!isSupabaseConfigured()) {
    return sendJson(res, 200, {
      available: false,
      open: false,
      registrationOpen: false,
      matchingPublished: false,
      status: 'unconfigured',
      message: 'Live chưa mở',
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: cohort, error } = await supabase
      .from('lessons_cohort')
      .select('id, name, major, cohort, status, created_at')
      .eq('is_active', true)
      .maybeSingle();

    if (error || !cohort) {
      return sendJson(res, 200, {
        available: false,
        open: false,
        registrationOpen: false,
        matchingPublished: false,
        status: 'unavailable',
        message: 'Live chưa mở',
      });
    }

    const isOpen = cohort.status !== 'draft';
    return sendJson(res, 200, {
      available: true,
      open: isOpen,
      registrationOpen: cohort.status === 'registration_open',
      matchingPublished: cohort.status === 'matching_published',
      status: cohort.status,
      cohort: {
        id: cohort.id,
        name: cohort.name,
        major: cohort.major,
        cohort: cohort.cohort,
        status: cohort.status,
      },
      message: isOpen ? 'Live Showcase đang hoạt động' : 'Live chưa mở',
    });
  } catch {
    return sendJson(res, 200, {
      available: false,
      open: false,
      registrationOpen: false,
      matchingPublished: false,
      status: 'error',
      message: 'Live chưa mở',
    });
  }
}
