import { z } from 'zod';

// ── Auth ──

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(4, 'OTP must be 4 digits').regex(/^\d{4}$/, 'OTP must be numeric'),
});

export const resetPasswordSchema = z
  .object({
    resetSessionToken: z.string().min(1),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain an uppercase letter')
      .regex(/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/, 'Password must contain a number or symbol'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

// ── Users ──

export const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  surname: z.string().min(1, 'Surname is required').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['ADMIN', 'STAFF']),
  modules: z.array(z.enum(['SOCIALS', 'ATTENDANCE', 'AUDIT'])),
});

export const updateUserSchema = createUserSchema.partial().omit({ password: true });

// ── Socials ──

export const createSocialPostSchema = z.object({
  caption: z.string().min(1, 'Caption is required').max(5000),
  mediaUrls: z.array(z.string().url()).min(1, 'At least one media file is required'),
  platforms: z.array(z.enum(['TIKTOK', 'INSTAGRAM', 'FACEBOOK'])).min(1, 'Select at least one platform'),
  scheduledAt: z.string().datetime().optional(),
});

export const presignMediaSchema = z.object({
  fileName: z.string().min(1),
  contentType: z.string().min(1),
});

// ── Attendance ──

export const createSessionSchema = z.object({
  centerName: z.string().min(1, 'Center name is required').max(200),
  province: z.string().min(1, 'Province is required'),
  grade: z.string().min(1, 'Grade is required'),
  description: z.string().max(1000).optional(),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
});

export const submitAttendanceSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  surname: z.string().min(1, 'Surname is required').max(100),
  highSchool: z.string().min(1, 'High school name is required').max(200),
  contactNo: z
    .string()
    .min(1, 'Contact number is required')
    .regex(/^\+?[0-9 ]{9,15}$/, 'Invalid contact number'),
  email: z.string().email('Invalid email address'),
  gender: z.enum(['FEMALE', 'MALE', 'OTHER', 'PREFER_NOT_TO_SAY']),
  idNumber: z.string().regex(/^[0-9]{13}$/, 'ID number must be 13 digits'),
});

// ── Audit ──

export const auditQuerySchema = z.object({
  module: z.enum(['AUTH', 'USERS', 'SOCIALS', 'ATTENDANCE']).optional(),
  action: z.string().optional(),
  actorId: z.string().uuid().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

// ── Type Exports ──

export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateSocialPostInput = z.infer<typeof createSocialPostSchema>;
export type PresignMediaInput = z.infer<typeof presignMediaSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type SubmitAttendanceInput = z.infer<typeof submitAttendanceSchema>;
export type AuditQueryInput = z.infer<typeof auditQuerySchema>;
