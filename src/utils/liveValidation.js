/**
 * Shared validation & normalization rules for FTU Sync Live Showcase (Phase A).
 * Pure JS (zero secrets, zero Node-only deps) so both frontend and unit tests can import directly.
 */

export const FTU_EMAIL_PATTERN = /^[a-z0-9._%+-]+@ftu\.edu\.vn$/;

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

export const LIVE_CONSENT_TEXT =
  'Tôi đồng ý chụp ảnh chân dung chỉ phục vụ trải nghiệm FTU Sync Live Showcase; ảnh rõ nét chỉ hiển thị cho người được ghép cặp với tôi ở Lớp 3 khi cả hai cùng đồng ý giữ liên lạc, và ảnh sẽ được xóa sau 30 ngày.';

export function normalizeFtuEmail(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function isValidFtuEmail(raw) {
  const normalized = normalizeFtuEmail(raw);
  return FTU_EMAIL_PATTERN.test(normalized);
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

export function validateLiveRegistrationClient(input) {
  const errors = {};
  const email = normalizeFtuEmail(input?.email);
  const fullName = (input?.fullName || '').trim();
  const facebook = normalizeOptionalText(input?.facebook);
  const instagram = normalizeOptionalText(input?.instagram);
  const adminClass = (input?.adminClass || '').trim();
  const shieldEnabled = Boolean(input?.shieldEnabled);
  const hiddenClass = shieldEnabled ? (input?.hiddenClass || '').trim() : null;
  const interestTags = Array.isArray(input?.interestTags)
    ? [...new Set(input.interestTags.filter((id) => VALID_INTEREST_TAG_IDS.includes(id)))]
    : [];
  const availableSlots = Array.isArray(input?.availableSlots)
    ? [...new Set(input.availableSlots.filter((key) => VALID_SCHEDULE_SLOT_KEYS.includes(key)))]
    : [];

  if (!isValidFtuEmail(email)) {
    errors.email = 'Vui lòng dùng email sinh viên có đuôi @ftu.edu.vn.';
  }
  if (!adminClass) {
    errors.adminClass = 'Vui lòng chọn lớp hành chính của bạn.';
  }
  if (shieldEnabled && !hiddenClass) {
    errors.hiddenClass = 'Vui lòng chọn lớp muốn ẩn hồ sơ với.';
  }
  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Vui lòng nhập họ và tên đầy đủ (2–100 ký tự).';
  }
  if (!facebook && !instagram) {
    errors.contact = 'Vui lòng nhập ít nhất Facebook hoặc Instagram để mở ở Lớp 3.';
  }
  if (interestTags.length !== 3) {
    errors.interestTags = 'Vui lòng chọn đúng 3 chủ đề quan tâm.';
  }
  if (availableSlots.length < 1) {
    errors.availableSlots = 'Vui lòng chọn ít nhất 1 ca trống trong tuần.';
  }
  if (!input?.portraitPath) {
    errors.portrait = 'Vui lòng chụp và xác nhận ảnh chân dung bằng camera.';
  }
  if (!input?.consentAccepted) {
    errors.consent = 'Vui lòng tick đồng ý điều khoản sử dụng ảnh trước khi hoàn tất.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      email,
      fullName,
      facebook,
      instagram,
      club: normalizeClubValue(input?.club),
      adminClass,
      shieldEnabled,
      hiddenClass,
      interestTags,
      availableSlots,
    },
  };
}
