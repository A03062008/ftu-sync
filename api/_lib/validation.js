import { z } from 'zod';
import {
  FTU_EMAIL_PATTERN,
  VALID_INTEREST_TAG_IDS,
  VALID_SCHEDULE_SLOT_KEYS,
  normalizeClubValue,
  normalizeFtuEmail,
  normalizeOptionalText,
} from '../../src/utils/liveValidation.js';

export const PORTRAIT_PATH_PATTERN = /^portraits\/[a-f0-9-]{36}\.(jpg|webp)$/;
export const BATCH_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{1,39}$/;

export const ftuEmailSchema = z
  .string()
  .transform((val) => normalizeFtuEmail(val))
  .refine((val) => FTU_EMAIL_PATTERN.test(val), {
    message: 'Email phải có đuôi @ftu.edu.vn hợp lệ.',
  });

export const batchCodeSchema = z
  .string()
  .transform((val) => String(val || '').trim().toUpperCase())
  .refine((val) => BATCH_CODE_PATTERN.test(val), {
    message: 'Mã đợt (Batch Code) chỉ gồm chữ hoa, số, dấu gạch ngang (2–40 ký tự).',
  });

export const joinBatchSchema = z.object({
  email: ftuEmailSchema,
  batchCode: batchCodeSchema,
  adminClass: z
    .string()
    .max(100)
    .optional()
    .nullable()
    .transform((val) => normalizeOptionalText(val)),
  shieldEnabled: z.boolean().optional().default(false),
  hiddenClass: z
    .string()
    .max(100)
    .optional()
    .nullable()
    .transform((val) => normalizeOptionalText(val)),
});

export const saveProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Vui lòng nhập họ tên hoặc tên hiển thị (2–100 ký tự).')
    .max(100, 'Tên hiển thị tối đa 100 ký tự.'),
  facebook: z
    .string()
    .max(200)
    .optional()
    .nullable()
    .transform((val) => normalizeOptionalText(val)),
  instagram: z
    .string()
    .max(200)
    .optional()
    .nullable()
    .transform((val) => normalizeOptionalText(val)),
  club: z
    .string()
    .max(120)
    .optional()
    .nullable()
    .transform((val) => normalizeClubValue(val)),
  adminClass: z
    .string()
    .max(100)
    .optional()
    .nullable()
    .transform((val) => normalizeOptionalText(val)),
  shieldEnabled: z.boolean().optional().default(false),
  hiddenClass: z
    .string()
    .max(100)
    .optional()
    .nullable()
    .transform((val) => normalizeOptionalText(val)),
  interestTags: z
    .array(z.enum(VALID_INTEREST_TAG_IDS))
    .transform((arr) => [...new Set(arr)])
    .refine((arr) => arr.length >= 1 && arr.length <= 3, {
      message: 'Vui lòng chọn từ 1 đến 3 chủ đề quan tâm.',
    }),
  availableSlots: z
    .array(z.enum(VALID_SCHEDULE_SLOT_KEYS))
    .transform((arr) => [...new Set(arr)])
    .refine((arr) => arr.length >= 1, {
      message: 'Vui lòng chọn ít nhất 1 ca trống trong tuần.',
    }),
  portraitUrl: z
    .string()
    .trim()
    .regex(PORTRAIT_PATH_PATTERN, 'Đường dẫn ảnh không hợp lệ.')
    .optional()
    .nullable(),
});

export const portraitUploadBodySchema = z.object({
  imageBase64: z
    .string()
    .trim()
    .min(32, 'Dữ liệu ảnh không hợp lệ.')
    .max(2_200_000, 'Ảnh vượt quá giới hạn dung lượng 1 MB.'),
});

export const sendMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Tin nhắn không được để trống.')
    .max(1000, 'Tin nhắn tối đa 1000 ký tự.'),
});

export const BATCH_STATUSES = [
  'registration_open',
  'matching_published',
  'closed',
];

export const adminActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('list_batches'),
  }),
  z.object({
    action: z.literal('create_batch'),
    code: batchCodeSchema,
    name: z
      .string()
      .trim()
      .min(2, 'Tên đợt phải có ít nhất 2 ký tự.')
      .max(160, 'Tên đợt tối đa 160 ký tự.'),
  }),
  z.object({
    action: z.literal('run_matching'),
    batchId: z.string().uuid('batchId không hợp lệ.'),
  }),
  z.object({
    action: z.literal('set_batch_status'),
    batchId: z.string().uuid('batchId không hợp lệ.'),
    status: z.enum(BATCH_STATUSES),
  }),
]);
