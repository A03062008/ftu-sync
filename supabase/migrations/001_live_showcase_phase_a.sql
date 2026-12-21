-- FTU Sync Live Showcase — Phase A Migration (BRD v1.2)
-- Idempotent: safe to re-run in Supabase SQL Editor.
-- Security model: RLS enabled with ZERO policies for anon/authenticated (deny-all).
-- Access is exclusively via Vercel Serverless Functions using service_role.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.lessons_cohort (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) >= 2 AND char_length(btrim(name)) <= 160),
  major text NOT NULL CHECK (char_length(btrim(major)) >= 2 AND char_length(btrim(major)) <= 120),
  cohort text NOT NULL CHECK (char_length(btrim(cohort)) >= 2 AND char_length(btrim(cohort)) <= 40),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'registration_open', 'registration_closed', 'matching_published')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- At most one active showcase class at a time
CREATE UNIQUE INDEX IF NOT EXISTS lessons_cohort_single_active_idx
  ON public.lessons_cohort (is_active)
  WHERE is_active = true;

CREATE TABLE IF NOT EXISTS public.participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id uuid NOT NULL REFERENCES public.lessons_cohort(id) ON DELETE RESTRICT,
  email_normalized text NOT NULL UNIQUE
    CHECK (
      email_normalized = lower(btrim(email_normalized))
      AND email_normalized ~ '^[a-z0-9._%+-]+@ftu\.edu\.vn$'
    ),
  full_name text NOT NULL
    CHECK (char_length(btrim(full_name)) >= 2 AND char_length(btrim(full_name)) <= 100),
  facebook text NULL
    CHECK (facebook IS NULL OR char_length(btrim(facebook)) <= 200),
  instagram text NULL
    CHECK (instagram IS NULL OR char_length(btrim(instagram)) <= 200),
  club text NULL
    CHECK (club IS NULL OR char_length(btrim(club)) <= 120),
  admin_class text NOT NULL
    CHECK (char_length(btrim(admin_class)) >= 2 AND char_length(btrim(admin_class)) <= 100),
  shield_enabled boolean NOT NULL DEFAULT true,
  hidden_class text NULL
    CHECK (hidden_class IS NULL OR char_length(btrim(hidden_class)) <= 100),
  interest_tags text[] NOT NULL
    CHECK (array_length(interest_tags, 1) = 3),
  available_slots text[] NOT NULL
    CHECK (array_length(available_slots, 1) >= 1),
  portrait_path text NOT NULL
    CHECK (char_length(btrim(portrait_path)) > 0 AND char_length(portrait_path) <= 300),
  consented_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'locked'
    CHECK (status IN ('locked', 'matched', 'unpaired', 'removed')),
  locked_at timestamptz NOT NULL DEFAULT now(),
  access_token_hash text NOT NULL UNIQUE
    CHECK (access_token_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT participants_contact_required CHECK (
    COALESCE(char_length(btrim(facebook)), 0) > 0
    OR COALESCE(char_length(btrim(instagram)), 0) > 0
  ),
  CONSTRAINT participants_shield_hidden_class CHECK (
    NOT shield_enabled
    OR (hidden_class IS NOT NULL AND char_length(btrim(hidden_class)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS participants_cohort_id_idx
  ON public.participants (cohort_id);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor text NOT NULL CHECK (char_length(btrim(actor)) > 0),
  action text NOT NULL CHECK (char_length(btrim(action)) > 0),
  target_type text NOT NULL CHECK (char_length(btrim(target_type)) > 0),
  target_id text NULL,
  reason text NOT NULL CHECK (char_length(btrim(reason)) > 0),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx
  ON public.audit_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 1 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. HARD-LOCK TRIGGER ON PARTICIPANTS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_participant_lock()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.locked_at IS NOT NULL
     AND COALESCE(current_setting('ftu_sync.admin_override', true), '') <> 'true' THEN
    RAISE EXCEPTION 'PARTICIPANT_LOCKED: Hồ sơ đã được khóa và không thể tự thay đổi.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_participants_lock_guard ON public.participants;
CREATE TRIGGER trg_participants_lock_guard
  BEFORE UPDATE OR DELETE ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_participant_lock();

-- ============================================================================
-- 3. ATOMIC SQL FUNCTIONS (SERVER-ONLY VIA service_role)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.register_live_participant(
  p_email text,
  p_full_name text,
  p_facebook text,
  p_instagram text,
  p_club text,
  p_admin_class text,
  p_shield_enabled boolean,
  p_hidden_class text,
  p_interest_tags text[],
  p_available_slots text[],
  p_portrait_path text,
  p_access_token_hash text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cohort public.lessons_cohort%ROWTYPE;
  v_email text;
  v_fb text;
  v_ig text;
  v_club text;
  v_hidden text;
  v_tags text[];
  v_slots text[];
  v_inserted public.participants%ROWTYPE;
BEGIN
  SELECT *
  INTO v_cohort
  FROM public.lessons_cohort
  WHERE is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('outcome', 'not_open', 'message', 'Live chưa mở.');
  END IF;

  IF v_cohort.status <> 'registration_open' THEN
    RETURN jsonb_build_object(
      'outcome', 'registration_closed',
      'cohort_status', v_cohort.status,
      'message', 'Hiện không trong thời gian mở đăng ký Live.'
    );
  END IF;

  v_email := lower(btrim(COALESCE(p_email, '')));
  v_fb := NULLIF(btrim(COALESCE(p_facebook, '')), '');
  v_ig := NULLIF(btrim(COALESCE(p_instagram, '')), '');
  v_club := NULLIF(btrim(COALESCE(p_club, '')), '');
  v_hidden := CASE
    WHEN COALESCE(p_shield_enabled, false) THEN NULLIF(btrim(COALESCE(p_hidden_class, '')), '')
    ELSE NULL
  END;

  -- Preserve input order while deduplicating tags and slots
  SELECT COALESCE(array_agg(t ORDER BY ord), ARRAY[]::text[])
  INTO v_tags
  FROM (
    SELECT DISTINCT ON (val) val AS t, ord
    FROM unnest(COALESCE(p_interest_tags, ARRAY[]::text[])) WITH ORDINALITY AS u(val, ord)
    WHERE btrim(val) <> ''
    ORDER BY val, ord
  ) sub;

  SELECT COALESCE(array_agg(s ORDER BY ord), ARRAY[]::text[])
  INTO v_slots
  FROM (
    SELECT DISTINCT ON (val) val AS s, ord
    FROM unnest(COALESCE(p_available_slots, ARRAY[]::text[])) WITH ORDINALITY AS u(val, ord)
    WHERE btrim(val) <> ''
    ORDER BY val, ord
  ) sub;

  INSERT INTO public.participants (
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
    access_token_hash
  )
  VALUES (
    v_cohort.id,
    v_email,
    btrim(COALESCE(p_full_name, '')),
    v_fb,
    v_ig,
    v_club,
    btrim(COALESCE(p_admin_class, '')),
    COALESCE(p_shield_enabled, false),
    v_hidden,
    v_tags,
    v_slots,
    btrim(COALESCE(p_portrait_path, '')),
    now(),
    'locked',
    now(),
    p_access_token_hash
  )
  ON CONFLICT (email_normalized) DO NOTHING
  RETURNING * INTO v_inserted;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'outcome', 'duplicate_email',
      'message', 'Email này đã đăng ký trước đó. Nếu có nhầm lẫn, vui lòng liên hệ host.'
    );
  END IF;

  RETURN jsonb_build_object(
    'outcome', 'created',
    'participant', jsonb_build_object(
      'id', v_inserted.id,
      'cohort_id', v_inserted.cohort_id,
      'full_name', v_inserted.full_name,
      'facebook', v_inserted.facebook,
      'instagram', v_inserted.instagram,
      'club', v_inserted.club,
      'admin_class', v_inserted.admin_class,
      'shield_enabled', v_inserted.shield_enabled,
      'hidden_class', v_inserted.hidden_class,
      'interest_tags', v_inserted.interest_tags,
      'available_slots', v_inserted.available_slots,
      'portrait_path', v_inserted.portrait_path,
      'consented_at', v_inserted.consented_at,
      'status', v_inserted.status,
      'locked_at', v_inserted.locked_at,
      'created_at', v_inserted.created_at
    ),
    'cohort', jsonb_build_object(
      'id', v_cohort.id,
      'name', v_cohort.name,
      'major', v_cohort.major,
      'cohort', v_cohort.cohort,
      'status', v_cohort.status
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_reissue_participant_token(
  p_email text,
  p_new_token_hash text,
  p_reason text,
  p_actor text DEFAULT 'admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_reason text;
  v_updated_id uuid;
BEGIN
  v_reason := btrim(COALESCE(p_reason, ''));
  IF char_length(v_reason) < 3 THEN
    RAISE EXCEPTION 'REASON_REQUIRED: Phải nêu lý do cấp lại mã truy cập.' USING ERRCODE = '22023';
  END IF;

  v_email := lower(btrim(COALESCE(p_email, '')));
  PERFORM set_config('ftu_sync.admin_override', 'true', true);

  UPDATE public.participants
  SET access_token_hash = p_new_token_hash,
      updated_at = now()
  WHERE email_normalized = v_email
  RETURNING id INTO v_updated_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('outcome', 'not_found');
  END IF;

  INSERT INTO public.audit_logs (actor, action, target_type, target_id, reason, metadata)
  VALUES (
    COALESCE(NULLIF(btrim(p_actor), ''), 'admin'),
    'reissue_token',
    'participant',
    v_updated_id::text,
    v_reason,
    jsonb_build_object('reissued_at', now())
  );

  RETURN jsonb_build_object('outcome', 'reissued', 'participant_id', v_updated_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_override_participant(
  p_participant_id uuid,
  p_patch jsonb,
  p_reason text,
  p_actor text DEFAULT 'admin'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reason text;
  v_existing public.participants%ROWTYPE;
  v_updated public.participants%ROWTYPE;
  v_changed_fields text[] := ARRAY[]::text[];
  v_full_name text;
  v_facebook text;
  v_instagram text;
  v_club text;
  v_admin_class text;
  v_shield_enabled boolean;
  v_hidden_class text;
  v_interest_tags text[];
  v_available_slots text[];
  v_status text;
  v_portrait_path text;
BEGIN
  v_reason := btrim(COALESCE(p_reason, ''));
  IF char_length(v_reason) < 3 THEN
    RAISE EXCEPTION 'REASON_REQUIRED: Bắt buộc có lý do khi host chỉnh sửa hồ sơ đã khóa.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_existing
  FROM public.participants
  WHERE id = p_participant_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('outcome', 'not_found');
  END IF;

  v_full_name := v_existing.full_name;
  v_facebook := v_existing.facebook;
  v_instagram := v_existing.instagram;
  v_club := v_existing.club;
  v_admin_class := v_existing.admin_class;
  v_shield_enabled := v_existing.shield_enabled;
  v_hidden_class := v_existing.hidden_class;
  v_interest_tags := v_existing.interest_tags;
  v_available_slots := v_existing.available_slots;
  v_status := v_existing.status;
  v_portrait_path := v_existing.portrait_path;

  IF p_patch ? 'full_name' THEN
    v_full_name := btrim(p_patch->>'full_name');
    v_changed_fields := array_append(v_changed_fields, 'full_name');
  END IF;
  IF p_patch ? 'facebook' THEN
    v_facebook := NULLIF(btrim(COALESCE(p_patch->>'facebook', '')), '');
    v_changed_fields := array_append(v_changed_fields, 'facebook');
  END IF;
  IF p_patch ? 'instagram' THEN
    v_instagram := NULLIF(btrim(COALESCE(p_patch->>'instagram', '')), '');
    v_changed_fields := array_append(v_changed_fields, 'instagram');
  END IF;
  IF p_patch ? 'club' THEN
    v_club := NULLIF(btrim(COALESCE(p_patch->>'club', '')), '');
    v_changed_fields := array_append(v_changed_fields, 'club');
  END IF;
  IF p_patch ? 'admin_class' THEN
    v_admin_class := btrim(p_patch->>'admin_class');
    v_changed_fields := array_append(v_changed_fields, 'admin_class');
  END IF;
  IF p_patch ? 'shield_enabled' THEN
    v_shield_enabled := (p_patch->>'shield_enabled')::boolean;
    v_changed_fields := array_append(v_changed_fields, 'shield_enabled');
  END IF;
  IF p_patch ? 'hidden_class' THEN
    v_hidden_class := NULLIF(btrim(COALESCE(p_patch->>'hidden_class', '')), '');
    v_changed_fields := array_append(v_changed_fields, 'hidden_class');
  END IF;
  IF p_patch ? 'interest_tags' THEN
    SELECT array_agg(val) INTO v_interest_tags
    FROM jsonb_array_elements_text(p_patch->'interest_tags') AS val;
    v_changed_fields := array_append(v_changed_fields, 'interest_tags');
  END IF;
  IF p_patch ? 'available_slots' THEN
    SELECT array_agg(val) INTO v_available_slots
    FROM jsonb_array_elements_text(p_patch->'available_slots') AS val;
    v_changed_fields := array_append(v_changed_fields, 'available_slots');
  END IF;
  IF p_patch ? 'status' THEN
    v_status := btrim(p_patch->>'status');
    v_changed_fields := array_append(v_changed_fields, 'status');
  END IF;
  IF p_patch ? 'portrait_path' THEN
    v_portrait_path := btrim(p_patch->>'portrait_path');
    v_changed_fields := array_append(v_changed_fields, 'portrait_path');
  END IF;

  IF array_length(v_changed_fields, 1) IS NULL THEN
    RETURN jsonb_build_object('outcome', 'no_changes');
  END IF;

  PERFORM set_config('ftu_sync.admin_override', 'true', true);

  UPDATE public.participants
  SET full_name = v_full_name,
      facebook = v_facebook,
      instagram = v_instagram,
      club = v_club,
      admin_class = v_admin_class,
      shield_enabled = v_shield_enabled,
      hidden_class = CASE WHEN v_shield_enabled THEN v_hidden_class ELSE NULL END,
      interest_tags = v_interest_tags,
      available_slots = v_available_slots,
      status = v_status,
      portrait_path = v_portrait_path,
      updated_at = now()
  WHERE id = p_participant_id
  RETURNING * INTO v_updated;

  INSERT INTO public.audit_logs (actor, action, target_type, target_id, reason, metadata)
  VALUES (
    COALESCE(NULLIF(btrim(p_actor), ''), 'admin'),
    'override_participant',
    'participant',
    v_updated.id::text,
    v_reason,
    jsonb_build_object('changed_fields', to_jsonb(v_changed_fields))
  );

  RETURN jsonb_build_object(
    'outcome', 'updated',
    'participant_id', v_updated.id,
    'changed_fields', to_jsonb(v_changed_fields)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.check_and_increment_rate_limit(
  p_key text,
  p_max_requests integer,
  p_window_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_row public.rate_limits%ROWTYPE;
  v_elapsed double precision;
BEGIN
  INSERT INTO public.rate_limits (key, window_start, request_count, updated_at)
  VALUES (p_key, v_now, 1, v_now)
  ON CONFLICT (key) DO UPDATE
  SET window_start = CASE
        WHEN EXTRACT(EPOCH FROM (v_now - public.rate_limits.window_start)) >= p_window_seconds
        THEN v_now
        ELSE public.rate_limits.window_start
      END,
      request_count = CASE
        WHEN EXTRACT(EPOCH FROM (v_now - public.rate_limits.window_start)) >= p_window_seconds
        THEN 1
        ELSE public.rate_limits.request_count + 1
      END,
      updated_at = v_now
  RETURNING * INTO v_row;

  v_elapsed := EXTRACT(EPOCH FROM (v_now - v_row.window_start));

  RETURN jsonb_build_object(
    'allowed', v_row.request_count <= p_max_requests,
    'remaining', GREATEST(0, p_max_requests - v_row.request_count),
    'retry_after_seconds', GREATEST(1, ceil(p_window_seconds - v_elapsed)::integer)
  );
END;
$$;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (DENY-ALL FOR anon & authenticated)
-- ============================================================================

ALTER TABLE public.lessons_cohort ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.lessons_cohort FROM anon, authenticated;
REVOKE ALL ON TABLE public.participants FROM anon, authenticated;
REVOKE ALL ON TABLE public.audit_logs FROM anon, authenticated;
REVOKE ALL ON TABLE public.rate_limits FROM anon, authenticated;

REVOKE ALL ON FUNCTION public.register_live_participant(text, text, text, text, text, text, boolean, text, text[], text[], text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_reissue_participant_token(text, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_override_participant(uuid, jsonb, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_and_increment_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.register_live_participant(text, text, text, text, text, text, boolean, text, text[], text[], text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_reissue_participant_token(text, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_override_participant(uuid, jsonb, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.check_and_increment_rate_limit(text, integer, integer) TO service_role;

-- ============================================================================
-- 5. PRIVATE STORAGE BUCKET FOR PORTRAITS (5MB, JPEG/WEBP ONLY)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portraits',
  'portraits',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/webp'];
