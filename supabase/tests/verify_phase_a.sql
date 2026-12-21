-- SQL Verification Test for Phase A (run in Supabase SQL Editor)
-- Wrapped in BEGIN ... ROLLBACK so zero test data persists.
-- Verifies:
--   1. Case-insensitive email uniqueness (AT-07, AT-08, AT-09)
--   2. Hard-lock trigger blocking direct UPDATE & DELETE on locked participant (AT-16)
--   3. Admin override & reissue_token RPCs succeeding with reason + writing audit_logs

BEGIN;

-- Create temporary test showcase cohort (deactivating existing active cohort inside this rolled-back tx)
UPDATE public.lessons_cohort SET is_active = false WHERE is_active = true;

INSERT INTO public.lessons_cohort (name, major, cohort, status, is_active)
VALUES ('SQL Test Showcase', 'Kinh tế đối ngoại', 'K65', 'registration_open', true);

DO $$
DECLARE
  v_res1 jsonb;
  v_res2 jsonb;
  v_pid uuid;
  v_override_res jsonb;
  v_reissue_res jsonb;
  v_audit_count integer;
  v_blocked boolean := false;
BEGIN
  -- 1. Register first participant
  v_res1 := public.register_live_participant(
    '  TestUser.K65@FTU.EDU.VN  ',
    'Nguyễn Văn Test',
    'fb.com/test.ftu',
    NULL,
    NULL,
    'Anh 01 - TCNH K65',
    true,
    'Anh 01 - TCNH K65',
    ARRAY['gym', 'case', 'ielts'],
    ARRAY['T4-2'],
    'staging/123e4567-e89b-12d3-a456-426614174000.jpg',
    repeat('a', 64)
  );

  IF v_res1->>'outcome' <> 'created' THEN
    RAISE EXCEPTION 'Expected outcome=created, got %', v_res1;
  END IF;

  v_pid := (v_res1->'participant'->>'id')::uuid;

  -- 2. Duplicate registration with different casing MUST return duplicate_email without overwrite
  v_res2 := public.register_live_participant(
    'testuser.k65@ftu.edu.vn',
    'Tên Ghi Đè Trái Phép',
    'fb.com/evil',
    NULL,
    'CLB Evil',
    'Anh 02 - KTĐN K65',
    false,
    NULL,
    ARRAY['gym', 'excel', 'chinese'],
    ARRAY['T5-1'],
    'staging/123e4567-e89b-12d3-a456-426614174001.jpg',
    repeat('b', 64)
  );

  IF v_res2->>'outcome' <> 'duplicate_email' THEN
    RAISE EXCEPTION 'Expected outcome=duplicate_email, got %', v_res2;
  END IF;

  -- 3. Direct UPDATE on locked participant MUST be blocked by trigger
  BEGIN
    UPDATE public.participants SET full_name = 'Sửa trái phép' WHERE id = v_pid;
  EXCEPTION WHEN SQLSTATE '42501' THEN
    v_blocked := true;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'Expected trigger to block direct UPDATE on locked participant!';
  END IF;

  -- 4. Direct DELETE on locked participant MUST be blocked by trigger
  v_blocked := false;
  BEGIN
    DELETE FROM public.participants WHERE id = v_pid;
  EXCEPTION WHEN SQLSTATE '42501' THEN
    v_blocked := true;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'Expected trigger to block direct DELETE on locked participant!';
  END IF;

  -- 5. Admin override WITH reason succeeds and records audit_logs
  v_override_res := public.admin_override_participant(
    v_pid,
    jsonb_build_object('instagram', '@test.verified'),
    'Host sửa bổ sung Instagram theo yêu cầu',
    'host_test'
  );
  IF v_override_res->>'outcome' <> 'updated' THEN
    RAISE EXCEPTION 'Expected admin override outcome=updated, got %', v_override_res;
  END IF;

  -- 6. Admin token reissue WITH reason succeeds and records audit_logs
  v_reissue_res := public.admin_reissue_participant_token(
    'TESTUSER.K65@ftu.edu.vn',
    repeat('c', 64),
    'Sinh viên mất mã truy cập trên máy cũ',
    'host_test'
  );
  IF v_reissue_res->>'outcome' <> 'reissued' THEN
    RAISE EXCEPTION 'Expected reissue outcome=reissued, got %', v_reissue_res;
  END IF;

  SELECT count(*) INTO v_audit_count
  FROM public.audit_logs
  WHERE target_id = v_pid::text;

  IF v_audit_count <> 2 THEN
    RAISE EXCEPTION 'Expected 2 audit_logs entries, found %', v_audit_count;
  END IF;

  RAISE NOTICE 'ALL PHASE A SQL ASSERTIONS PASSED (unique email, lock trigger, admin audit override).';
END $$;

ROLLBACK;
