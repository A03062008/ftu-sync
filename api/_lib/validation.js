import { z } from 'zod';
import {
  FTU_EMAIL_PATTERN,
  VALID_INTEREST_TAG_IDS,
  VALID_SCHEDULE_SLOT_KEYS,
  normalizeClubValue,
  normalizeFtuEmail,
  normalizeOptionalText,
} from '../../src/utils/liveValidation.js';

export const PORTRAIT_PATH_PATTERN = /^staging\/[a-f0-9-]{36}\.(jpg|webp)$/;

export const ftuEmailSchema = z
  .string()
  .transform((val) => normalizeFtuEmail(val))
  .refine((val) => FTU_EMAIL_PATTERN.test(val), {
    message: 'Email phải có đuôi @ftu.edu.vn hợp lệ.',
  });

export const interestTagsSchema = z
  .array(z.enum(VALID_INTEREST_TAG_IDS))
  .transform((arr) => [...new Set(arr)])
  .refine((arr) => arr.length === 3, {
    message: 'Phải chọn đúng 3 chủ đề quan tâm khác nhau.',
  });

export const availableSlotsSchema = z
  .array(z.enum(VALID_SCHEDULE_SLOT_KEYS))
  .transform((arr) => [...new Set(arr)])
  .refine((arr) => arr.length >= 1, {
    message: 'Phải chọn ít nhất 1 ca trống trong tuần.',
  });

export const registerParticipantSchema = z
  .object({
    email: ftuEmailSchema,
    fullName: z
      .string()
      .trim()
      .min(2, 'Họ tên phải có ít nhất 2 ký tự.')
      .max(100, 'Họ tên tối đa 100 ký tự.'),
    facebook: z
      .string()
      .max(200, 'Thông tin Facebook tối đa 200 ký tự.')
      .optional()
      .nullable()
      .transform((val) => normalizeOptionalText(val)),
    instagram: z
      .string()
      .max(200, 'Thông tin Instagram tối đa 200 ký tự.')
      .optional()
      .nullable()
      .transform((val) => normalizeOptionalText(val)),
    club: z
      .string()
      .max(120, 'Tên CLB tối đa 120 ký tự.')
      .optional()
      .nullable()
      .transform((val) => normalizeClubValue(val)),
    adminClass: z
      .string()
      .trim()
      .min(2, 'Vui lòng chọn lớp hành chính của bạn.')
      .max(100, 'Tên lớp hành chính tối đa 100 ký tự.'),
    shieldEnabled: z.boolean().default(true),
    hiddenClass: z
      .string()
      .max(100)
      .optional()
      .nullable()
      .transform((val) => normalizeOptionalText(val)),
    interestTags: interestTagsSchema,
    availableSlots: availableSlotsSchema,
    portraitPath: z
      .string()
      .trim()
      .regex(PORTRAIT_PATH_PATTERN, 'Đường dẫn ảnh chân dung không hợp lệ.'),
    consentAccepted: z.literal(true, {
      errorMap: () => ({
        message: 'Cần xác nhận đồng ý điều khoản sử dụng ảnh trước khi đăng ký.',
      }),
    }),
  })
  .superRefine((data, ctx) => {
    if (!data.facebook && !data.instagram) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['facebook'],
        message: 'Cần nhập ít nhất một trong hai: Facebook hoặc Instagram.',
      });
    }
    if (data.shieldEnabled && !data.hiddenClass) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['hiddenClass'],
        message: 'Vui lòng chọn lớp muốn ẩn hồ sơ với khi bật Lá chắn.',
      });
    }
  });

export const portraitUploadBodySchema = z.object({
  imageBase64: z
    .string()
    .trim()
    .min(32, 'Dữ liệu ảnh không hợp lệ.')
    .max(7_500_000, 'Ảnh vượt quá giới hạn 5 MB.'),
});

export const COHORT_STATUSES = [
  'draft',
  'registration_open',
  'registration_closed',
  'matching_published',
];

export const adminActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create_class'),
    name: z.string().trim().min(2).max(160),
    major: z.string().trim().min(2).max(120),
    cohort: z.string().trim().min(2).max(40),
    status: z.enum(COHORT_STATUSES).optional().default('draft'),
    reason: z.string().trim().min(3).max(300).optional().default('Khởi tạo lớp showcase'),
  }),
  z.object({
    action: z.literal('set_status'),
    cohortId: z.string().uuid().optional(),
    status: z.enum(COHORT_STATUSES),
    reason: z.string().trim().min(3).max(300).optional().default('Cập nhật trạng thái lớp showcase'),
  }),
  z.object({
    action: z.literal('reissue_token'),
    email: ftuEmailSchema,
    reason: z.string().trim().min(3, 'Cần nêu lý do cấp lại mã truy cập.').max(300),
  }),
  z.object({
    action: z.literal('override_participant'),
    participantId: z.string().uuid('participantId phải là UUID hợp lệ.'),
    reason: z.string().trim().min(3, 'Bắt buộc có lý do khi chỉnh sửa hồ sơ đã khóa.').max(300),
    patch: z
      .object({
        full_name: z.string().trim().min(2).max(100).optional(),
        facebook: z.string().max(200).nullable().optional(),
        instagram: z.string().max(200).nullable().optional(),
        club: z.string().max(120).nullable().optional(),
        admin_class: z.string().trim().min(2).max(100).optional(),
        shield_enabled: z.boolean().optional(),
        hidden_class: z.string().max(100).nullable().optional(),
        interest_tags: interestTagsSchema.optional(),
        available_slots: availableSlotsSchema.optional(),
        status: z.enum(['locked', 'matched', 'unpaired', 'removed']).optional(),
      })
      .refine((obj) => Object.keys(obj).length > 0, {
        message: 'patch phải chứa ít nhất 1 trường cần sửa.',
      }),
  }),
]);
