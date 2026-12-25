import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.")
  .regex(/[A-Z]/, "Include at least one uppercase letter.")
  .regex(/[a-z]/, "Include at least one lowercase letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(120).toLowerCase(),
  password: passwordSchema,
  accountType: z.enum(["STUDENT", "PROPERTY_OWNER"]).default("STUDENT"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  collegeId: z.string().min(1).optional().or(z.literal("")).nullable(),
  course: z.string().trim().max(80).optional().or(z.literal("")).nullable(),
  branch: z.string().trim().max(80).optional().or(z.literal("")).nullable(),
  academicYear: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : val),
    z.coerce.number().int().min(1).max(5).optional()
  ),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Invalid reset token."),
  password: passwordSchema,
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal(""))
    .nullable(),
  avatarUrl: z.string().trim().max(500).optional().nullable(),
  cityId: z.string().min(1).optional().nullable(),
  collegeId: z.string().min(1).optional().nullable(),
  course: z.string().trim().max(80).optional().nullable(),
  branch: z.string().trim().max(80).optional().nullable(),
  academicYear: z.coerce.number().int().min(1).max(6).optional().nullable(),
  preferredAccommodation: z
    .enum([
      "PG",
      "COLLEGE_HOSTEL",
      "PRIVATE_HOSTEL",
      "SHARED_FLAT",
      "INDEPENDENT_ROOM",
      "SHARED_ACCOMMODATION",
    ])
    .optional()
    .nullable(),
  monthlyBudget: z.coerce.number().int().min(1000).max(200000).optional().nullable(),
  onboardingCompleted: z.boolean().optional(),
});
