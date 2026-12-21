/**
 * Shared validation & normalization rules for FTU Sync V2.0 (Default + Advanced Mode).
 * Pure client-safe JS (zero server secrets, zero Node-only deps).
 */

export const FTU_EMAIL_PATTERN = /^[a-z0-9._%+-]+@ftu\.edu\.vn$/;
export const BATCH_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{1,39}$/;

export const VALID_INTEREST_TAG_IDS = [
  'gym',
  'excel',
  'chinese',
  'case',
  'ielts',
  'philosophy',
];

export const VALID_SCHEDULE_SLOT_KEYS = [
  'T2-1', 'T2-2', 'T2-3', 'T2-4',
  'T3-1', 'T3-2', 'T3-3', 'T3-4',
  'T4-1', 'T4-2', 'T4-3', 'T4-4',
  'T5-1', 'T5-2', 'T5-3', 'T5-4',
  'T6-1', 'T6-2', 'T6-3', 'T6-4',
  'T7-1', 'T7-2', 'T7-3', 'T7-4',
];

export const NO_CLUB_VALUE = '__NO_CLUB__';
export const NO_CLUB_LABEL = 'Chưa tham gia CLB';

export function normalizeFtuEmail(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function isValidFtuEmail(raw) {
  return FTU_EMAIL_PATTERN.test(normalizeFtuEmail(raw));
}

export function normalizeBatchCode(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase();
}

export function isValidBatchCode(raw) {
  return BATCH_CODE_PATTERN.test(normalizeBatchCode(raw));
}

export function normalizeOptionalText(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeClubValue(raw) {
  const normalized = normalizeOptionalText(raw);
  if (!normalized || normalized === NO_CLUB_VALUE || normalized === NO_CLUB_LABEL) {
    return null;
  }
  return normalized;
}

export function maskEmailForLog(raw) {
  const normalized = normalizeFtuEmail(raw);
  const [local = '', domain = ''] = normalized.split('@');
  if (!local || !domain) return '***';
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export function validateAdvancedProfileClient(input) {
  const errors = {};
  const fullName = (input?.fullName || '').trim();
  const interestTags = Array.isArray(input?.interestTags)
    ? [...new Set(input.interestTags.filter((id) => VALID_INTEREST_TAG_IDS.includes(id)))]
    : [];
  const availableSlots = Array.isArray(input?.availableSlots)
    ? [...new Set(input.availableSlots.filter((key) => VALID_SCHEDULE_SLOT_KEYS.includes(key)))]
    : [];

  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Vui lòng nhập họ tên hoặc tên gọi của bạn (2–100 ký tự).';
  }
  if (interestTags.length < 1 || interestTags.length > 3) {
    errors.interestTags = 'Vui lòng chọn từ 1 đến 3 chủ đề quan tâm.';
  }
  if (availableSlots.length < 1) {
    errors.availableSlots = 'Vui lòng chọn ít nhất 1 ca trống trong tuần.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      fullName,
      facebook: normalizeOptionalText(input?.facebook),
      instagram: normalizeOptionalText(input?.instagram),
      club: normalizeClubValue(input?.club),
      interestTags,
      availableSlots,
    },
  };
}
