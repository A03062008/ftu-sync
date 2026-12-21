import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NO_CLUB_LABEL,
  NO_CLUB_VALUE,
  isValidBatchCode,
  isValidFtuEmail,
  maskEmailForLog,
  normalizeBatchCode,
  normalizeClubValue,
  normalizeFtuEmail,
  validateAdvancedProfileClient,
} from '../src/utils/liveValidation.js';
import {
  adminActionSchema,
  joinBatchSchema,
  saveProfileSchema,
} from '../api/_lib/validation.js';
import {
  detectImageMagicBytes,
  generateAccessToken,
  hashAccessToken,
  timingSafeEqualStrings,
} from '../api/_lib/security.js';

test('email & batch code normalization work strictly without OTP (FR-02)', () => {
  assert.equal(normalizeFtuEmail('  MinhAnh.K65@FTU.EDU.VN '), 'minhanh.k65@ftu.edu.vn');
  assert.equal(isValidFtuEmail('minhanh.k65@ftu.edu.vn'), true);
  assert.equal(isValidFtuEmail('minhanh@gmail.com'), false);
  assert.equal(normalizeBatchCode('  ftu-k65-b1 '), 'FTU-K65-B1');
  assert.equal(isValidBatchCode('FTU-K65-B1'), true);
  assert.equal(isValidBatchCode('a'), false);
});

test('joinBatchSchema accepts normalized email + batchCode', () => {
  const parsed = joinBatchSchema.safeParse({
    email: '  Kiet.K65@FTU.EDU.VN ',
    batchCode: ' ftu-k65-b1 ',
    adminClass: 'Anh 01 - TCNH K65',
    shieldEnabled: true,
    hiddenClass: 'Anh 01 - TCNH K65',
  });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.email, 'kiet.k65@ftu.edu.vn');
  assert.equal(parsed.data.batchCode, 'FTU-K65-B1');

  const defaultShieldParsed = joinBatchSchema.safeParse({
    email: 'minh.k65@ftu.edu.vn',
    batchCode: 'FTU-K65-B1',
  });
  assert.equal(defaultShieldParsed.success, true);
  assert.equal(defaultShieldParsed.data.shieldEnabled, false);
});

test('saveProfileSchema allows optional portrait (null) & optional contacts/club (FR-04)', () => {
  const withoutPortrait = saveProfileSchema.safeParse({
    fullName: 'Nguyễn Minh Anh',
    facebook: '',
    instagram: '',
    club: NO_CLUB_VALUE,
    interestTags: ['case', 'ielts'],
    availableSlots: ['T4-2'],
    portraitUrl: null,
  });
  assert.equal(withoutPortrait.success, true);
  assert.equal(withoutPortrait.data.portraitUrl, null);
  assert.equal(withoutPortrait.data.club, null);

  const withPortrait = saveProfileSchema.safeParse({
    fullName: 'Nguyễn Minh Anh',
    interestTags: ['case', 'ielts', 'gym'],
    availableSlots: ['T4-2', 'T5-3'],
    portraitUrl: 'portraits/123e4567-e89b-12d3-a456-426614174000.jpg',
  });
  assert.equal(withPortrait.success, true);

  // Path traversal must be rejected
  const badPath = saveProfileSchema.safeParse({
    fullName: 'Nguyễn Minh Anh',
    interestTags: ['case'],
    availableSlots: ['T4-2'],
    portraitUrl: '../evil.jpg',
  });
  assert.equal(badPath.success, false);
});

test('validateAdvancedProfileClient allows skipping portrait while enforcing name, tags & slots', () => {
  const ok = validateAdvancedProfileClient({
    fullName: 'Lê Gia Bảo',
    interestTags: ['gym'],
    availableSlots: ['T3-3'],
  });
  assert.equal(ok.valid, true);

  const missingSlots = validateAdvancedProfileClient({
    fullName: 'Lê Gia Bảo',
    interestTags: ['gym'],
    availableSlots: [],
  });
  assert.equal(missingSlots.valid, false);
  assert.ok(missingSlots.errors.availableSlots);
});

test('normalizeClubValue & maskEmailForLog protect privacy', () => {
  assert.equal(normalizeClubValue(NO_CLUB_LABEL), null);
  assert.equal(normalizeClubValue('  CLB EC '), 'CLB EC');
  const masked = maskEmailForLog('MinhAnh.K65@FTU.EDU.VN');
  assert.equal(masked, 'mi***@ftu.edu.vn');
  assert.ok(!masked.includes('minhanh'));
});

test('detectImageMagicBytes validates JPEG/WebP and rejects PNG/text', () => {
  const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  const webpBuf = Buffer.from('RIFF\x24\x00\x00\x00WEBP', 'binary');
  const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);

  assert.deepEqual(detectImageMagicBytes(jpegBuf), { mime: 'image/jpeg', ext: 'jpg' });
  assert.deepEqual(detectImageMagicBytes(webpBuf), { mime: 'image/webp', ext: 'webp' });
  assert.equal(detectImageMagicBytes(pngBuf), null);
});

test('access token generation, SHA-256 hashing & timing-safe admin compare', () => {
  const token = generateAccessToken();
  assert.equal(token.length, 64);
  const hash = hashAccessToken(token);
  assert.equal(hash.length, 64);
  assert.notEqual(hash, token);

  assert.equal(timingSafeEqualStrings('pass-123', 'pass-123'), true);
  assert.equal(timingSafeEqualStrings('pass-123', 'pass-124'), false);
});

test('adminActionSchema validates Multi-Batch admin actions', () => {
  assert.equal(
    adminActionSchema.safeParse({
      action: 'create_batch',
      code: 'ftu-k65-b1',
      name: 'Showcase Batch 1',
    }).success,
    true
  );
  assert.equal(
    adminActionSchema.safeParse({
      action: 'run_matching',
      batchId: '123e4567-e89b-12d3-a456-426614174000',
    }).success,
    true
  );
});
