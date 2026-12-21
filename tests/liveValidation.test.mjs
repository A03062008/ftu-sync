import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NO_CLUB_LABEL,
  NO_CLUB_VALUE,
  isValidFtuEmail,
  maskEmailForLog,
  normalizeClubValue,
  normalizeFtuEmail,
  validateLiveRegistrationClient,
} from '../src/utils/liveValidation.js';
import {
  adminActionSchema,
  registerParticipantSchema,
} from '../api/_lib/validation.js';
import {
  detectImageMagicBytes,
  generateAccessToken,
  hashAccessToken,
  timingSafeEqualStrings,
} from '../api/_lib/security.js';

const VALID_PORTRAIT_PATH =
  'staging/123e4567-e89b-12d3-a456-426614174000.jpg';

const BASE_VALID_PAYLOAD = {
  email: '  MinhAnh.K65@FTU.EDU.VN  ',
  fullName: 'Nguyễn Ngọc Minh Anh',
  facebook: 'fb.com/minhanh.ftu',
  instagram: '',
  club: 'CLB IBC',
  adminClass: 'Anh 02 - KTĐN K65',
  shieldEnabled: true,
  hiddenClass: 'Anh 02 - KTĐN K65',
  interestTags: ['case', 'ielts', 'gym'],
  availableSlots: ['T4-2', 'T5-3'],
  portraitPath: VALID_PORTRAIT_PATH,
  consentAccepted: true,
};

test('normalizeFtuEmail trims and lowercases email consistently (AT-08)', () => {
  assert.equal(normalizeFtuEmail('  Kiet.K65@FTU.EDU.VN '), 'kiet.k65@ftu.edu.vn');
  assert.equal(
    normalizeFtuEmail('MINH.ANH@ftu.edu.vn'),
    normalizeFtuEmail('minh.anh@FTU.EDU.VN')
  );
  assert.equal(isValidFtuEmail('  An.K65@FTU.EDU.VN '), true);
  assert.equal(isValidFtuEmail('an.k65@gmail.com'), false);
  assert.equal(isValidFtuEmail('an.k65@ftu.edu.vn.evil.com'), false);
  assert.equal(isValidFtuEmail(''), false);
});

test('normalizeClubValue converts optional/no-club markers to null (AT-13)', () => {
  assert.equal(normalizeClubValue(''), null);
  assert.equal(normalizeClubValue('   '), null);
  assert.equal(normalizeClubValue(NO_CLUB_VALUE), null);
  assert.equal(normalizeClubValue(NO_CLUB_LABEL), null);
  assert.equal(normalizeClubValue('  CLB SIC  '), 'CLB SIC');
});

test('maskEmailForLog hides full email address (FR-09 / AT-53)', () => {
  const masked = maskEmailForLog('MinhAnh.K65@FTU.EDU.VN');
  assert.equal(masked, 'mi***@ftu.edu.vn');
  assert.ok(!masked.includes('minhanh'));
});

test('registerParticipantSchema accepts valid payload and normalizes fields', () => {
  const res = registerParticipantSchema.safeParse(BASE_VALID_PAYLOAD);
  assert.equal(res.success, true);
  assert.equal(res.data.email, 'minhanh.k65@ftu.edu.vn');
  assert.equal(res.data.facebook, 'fb.com/minhanh.ftu');
  assert.equal(res.data.instagram, null);
  assert.deepEqual(res.data.interestTags, ['case', 'ielts', 'gym']);
});

test('registerParticipantSchema enforces contact (FB or IG), 3 unique tags, >=1 slot, adminClass, portrait & consent', () => {
  // Missing both FB and IG (AT-12)
  const noContact = registerParticipantSchema.safeParse({
    ...BASE_VALID_PAYLOAD,
    facebook: '',
    instagram: '   ',
  });
  assert.equal(noContact.success, false);

  // Only IG is valid (AT-12)
  const igOnly = registerParticipantSchema.safeParse({
    ...BASE_VALID_PAYLOAD,
    facebook: '',
    instagram: '@minhanh.ftu',
  });
  assert.equal(igOnly.success, true);

  // Duplicate tags reduced below 3 must fail
  const duplicateTags = registerParticipantSchema.safeParse({
    ...BASE_VALID_PAYLOAD,
    interestTags: ['case', 'case', 'ielts'],
  });
  assert.equal(duplicateTags.success, false);

  // Missing available slots must fail
  const noSlots = registerParticipantSchema.safeParse({
    ...BASE_VALID_PAYLOAD,
    availableSlots: [],
  });
  assert.equal(noSlots.success, false);

  // Missing adminClass (AT-14)
  const noClass = registerParticipantSchema.safeParse({
    ...BASE_VALID_PAYLOAD,
    adminClass: '',
  });
  assert.equal(noClass.success, false);

  // Missing consent (AT-11)
  const noConsent = registerParticipantSchema.safeParse({
    ...BASE_VALID_PAYLOAD,
    consentAccepted: false,
  });
  assert.equal(noConsent.success, false);

  // Arbitrary traversal portrait path rejected
  const badPath = registerParticipantSchema.safeParse({
    ...BASE_VALID_PAYLOAD,
    portraitPath: '../other/photo.jpg',
  });
  assert.equal(badPath.success, false);
});

test('validateLiveRegistrationClient catches missing portrait and consent (AT-10, AT-11)', () => {
  const missingPortrait = validateLiveRegistrationClient({
    ...BASE_VALID_PAYLOAD,
    portraitPath: '',
  });
  assert.equal(missingPortrait.valid, false);
  assert.ok(missingPortrait.errors.portrait);

  const validClient = validateLiveRegistrationClient(BASE_VALID_PAYLOAD);
  assert.equal(validClient.valid, true);
  assert.equal(validClient.normalized.email, 'minhanh.k65@ftu.edu.vn');
});

test('detectImageMagicBytes validates JPEG and WebP and rejects PNG/text', () => {
  const jpegBuf = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);
  const webpBuf = Buffer.from('RIFF\x24\x00\x00\x00WEBP', 'binary');
  const pngBuf = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const textBuf = Buffer.from('not an image payload at all');

  assert.deepEqual(detectImageMagicBytes(jpegBuf), { mime: 'image/jpeg', ext: 'jpg' });
  assert.deepEqual(detectImageMagicBytes(webpBuf), { mime: 'image/webp', ext: 'webp' });
  assert.equal(detectImageMagicBytes(pngBuf), null);
  assert.equal(detectImageMagicBytes(textBuf), null);
});

test('access token generation, SHA-256 hashing & timing-safe admin compare', () => {
  const token = generateAccessToken();
  assert.equal(token.length, 64);
  assert.match(token, /^[a-f0-9]{64}$/);

  const hash = hashAccessToken(token);
  assert.equal(hash.length, 64);
  assert.notEqual(hash, token);
  assert.equal(hashAccessToken(token), hash);

  assert.equal(timingSafeEqualStrings('secret-token-123', 'secret-token-123'), true);
  assert.equal(timingSafeEqualStrings('secret-token-123', 'secret-token-124'), false);
  assert.equal(timingSafeEqualStrings('short', 'much-longer-token'), false);
});

test('adminActionSchema enforces reason on reissue_token and override_participant', () => {
  const badReissue = adminActionSchema.safeParse({
    action: 'reissue_token',
    email: 'a@ftu.edu.vn',
    reason: '',
  });
  assert.equal(badReissue.success, false);

  const okOverride = adminActionSchema.safeParse({
    action: 'override_participant',
    participantId: '123e4567-e89b-12d3-a456-426614174000',
    reason: 'Host sửa lỗi chính tả Instagram theo yêu cầu sinh viên',
    patch: { instagram: '@fixed.ftu' },
  });
  assert.equal(okOverride.success, true);
});
