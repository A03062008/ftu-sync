-- FTU Sync V2.0 — Live Showcase Ready Schema (Lean Multi-Batch Supabase)
-- Idempotent: safe to re-run in Supabase SQL Editor.
-- Security: RLS enabled (deny-all for anon/authenticated); all API operations run
-- via Vercel Serverless Functions (/api/live/*) using SUPABASE_SERVICE_ROLE_KEY.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Auto-upgrade from legacy Phase A schema (if old participants.cohort_id exists).
-- Once on V2.0 (participants.batch_id), re-running this script is 100% safe & non-destructive.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'participants'
      AND column_name = 'cohort_id'
  ) THEN
    DROP TABLE IF EXISTS public.messages CASCADE;
    DROP TABLE IF EXISTS public.matches CASCADE;
    DROP TABLE IF EXISTS public.participants CASCADE;
    DROP TABLE IF EXISTS public.lessons_cohort CASCADE;
    DROP TABLE IF EXISTS public.audit_logs CASCADE;
    DROP TABLE IF EXISTS public.rate_limits CASCADE;
    DROP FUNCTION IF EXISTS public.enforce_participant_lock() CASCADE;
    DROP FUNCTION IF EXISTS public.register_live_participant(text, text, text, text, text, text, boolean, text, text[], text[], text, text) CASCADE;
    DROP FUNCTION IF EXISTS public.admin_reissue_participant_token(text, text, text, text) CASCADE;
    DROP FUNCTION IF EXISTS public.admin_override_participant(uuid, jsonb, text, text) CASCADE;
    DROP FUNCTION IF EXISTS public.check_and_increment_rate_limit(text, integer, integer) CASCADE;
  END IF;
END $$;

-- ============================================================================
-- 1. CORE TABLES (4 LEAN TABLES)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE
    CHECK (code = upper(btrim(code)) AND char_length(code) >= 2 AND char_length(code) <= 40),
  name text NOT NULL
    CHECK (char_length(btrim(name)) >= 2 AND char_length(btrim(name)) <= 160),
  status text NOT NULL DEFAULT 'registration_open'
    CHECK (status IN ('registration_open', 'matching_published', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  email_normalized text NOT NULL
    CHECK (
      email_normalized = lower(btrim(email_normalized))
      AND email_normalized ~ '^[a-z0-9._%+-]+@ftu\.edu\.vn$'
    ),
  display_alias text NOT NULL DEFAULT 'Ẩn số FTU',
  profile_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  portrait_url text NULL,
  access_token_hash text NOT NULL UNIQUE
    CHECK (access_token_hash ~ '^[a-f0-9]{64}$'),
  status text NOT NULL DEFAULT 'registered'
    CHECK (status IN ('registered', 'matched', 'unpaired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT participants_batch_email_unique UNIQUE (batch_id, email_normalized)
);

CREATE INDEX IF NOT EXISTS participants_batch_id_idx
  ON public.participants (batch_id);

CREATE TABLE IF NOT EXISTS public.matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  participant_a_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  participant_b_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  compatibility_score numeric(4, 1) NOT NULL
    CHECK (compatibility_score >= 0 AND compatibility_score <= 10),
  score_breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  recognition_code text NOT NULL,
  a_confirmed_meetup boolean NOT NULL DEFAULT false,
  b_confirmed_meetup boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT matches_no_self_match CHECK (participant_a_id <> participant_b_id),
  CONSTRAINT matches_unique_a_per_batch UNIQUE (batch_id, participant_a_id),
  CONSTRAINT matches_unique_b_per_batch UNIQUE (batch_id, participant_b_id)
);

CREATE INDEX IF NOT EXISTS matches_batch_id_idx
  ON public.matches (batch_id);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  content text NOT NULL
    CHECK (char_length(btrim(content)) >= 1 AND char_length(content) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_match_created_idx
  ON public.messages (match_id, created_at ASC);

-- ============================================================================
-- 2. AUTO-LOCK PROFILE TRIGGER ONCE BATCH IS PUBLISHED / CLOSED (FR-03)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_batch_open_for_profile_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_batch_status text;
BEGIN
  -- Allow server matching / token refresh updates that do not alter user profile fields
  IF OLD.profile_data IS DISTINCT FROM NEW.profile_data
     OR OLD.portrait_url IS DISTINCT FROM NEW.portrait_url THEN
    SELECT status INTO v_batch_status
    FROM public.batches
    WHERE id = OLD.batch_id;

    IF v_batch_status IS DISTINCT FROM 'registration_open' THEN
      RAISE EXCEPTION 'BATCH_LOCKED: Đợt ghép cặp đã chốt sổ, không thể chỉnh sửa hồ sơ.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_participants_batch_lock ON public.participants;
CREATE TRIGGER trg_participants_batch_lock
  BEFORE UPDATE ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_batch_open_for_profile_update();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (DENY-ALL FOR anon & authenticated)
-- ============================================================================

ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.batches FROM anon, authenticated;
REVOKE ALL ON TABLE public.participants FROM anon, authenticated;
REVOKE ALL ON TABLE public.matches FROM anon, authenticated;
REVOKE ALL ON TABLE public.messages FROM anon, authenticated;

-- ============================================================================
-- 4. PRIVATE STORAGE BUCKET FOR OPTIONAL PORTRAITS (<= 2MB, JPEG/WEBP)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portraits',
  'portraits',
  false,
  2097152,
  ARRAY['image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 2097152,
    allowed_mime_types = ARRAY['image/jpeg', 'image/webp'];
