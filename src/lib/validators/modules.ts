import { z } from "zod";

export const ALL_FINANCE_CATEGORIES = [
  "ACCOMMODATION",
  "FOOD",
  "TRANSPORTATION",
  "ELECTRICITY",
  "INTERNET",
  "EDUCATION",
  "SHOPPING",
  "PERSONAL",
  "ENTERTAINMENT",
  "EMERGENCY",
  "ALLOWANCE",
  "SCHOLARSHIP",
  "PART_TIME",
  "OTHER",
] as const;

export const budgetSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
  category: z.enum([
    "ACCOMMODATION",
    "FOOD",
    "TRANSPORTATION",
    "ELECTRICITY",
    "INTERNET",
    "EDUCATION",
    "SHOPPING",
    "PERSONAL",
    "ENTERTAINMENT",
    "EMERGENCY",
  ]),
  limitAmount: z.coerce.number().int().min(100).max(500000),
  alertThreshold: z.coerce.number().int().min(10).max(100).default(80),
});

export const expenseSchema = z.object({
  type: z.enum(["EXPENSE", "INCOME"]).default("EXPENSE"),
  category: z.enum(ALL_FINANCE_CATEGORIES),
  amount: z.coerce.number().int().min(1, "Amount must be greater than zero.").max(1000000),
  description: z.string().trim().min(2, "Add a short description.").max(180),
  merchant: z.string().trim().max(100).optional().nullable(),
  date: z.coerce.date(),
});

export const academicResourceSchema = z.object({
  subjectId: z.string().min(1, "Select a subject."),
  collegeId: z.string().optional().nullable(),
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  resourceType: z.enum([
    "PYQ",
    "NOTES",
    "SYLLABUS",
    "LAB_MANUAL",
    "PRACTICAL_FILE",
    "VIVA_QUESTIONS",
    "STUDY_MATERIAL",
  ]),
  examYear: z.coerce.number().int().min(2000).max(2035).optional().nullable(),
  fileUrl: z.string().trim().min(1, "Upload a PDF file or provide a verified file path.").max(500),
  fileSizeBytes: z.coerce.number().int().min(0).max(15_000_000).default(0),
  copyrightAttested: z
    .boolean()
    .refine((val) => val === true, "You must confirm this material is legally shareable."),
});

export const academicAnnouncementSchema = z.object({
  universityId: z.string().min(1),
  collegeId: z.string().optional().nullable(),
  title: z.string().trim().min(5).max(150),
  content: z.string().trim().min(10).max(2000),
  category: z.string().trim().min(2).max(50).default("Exam Update"),
  isPinned: z.boolean().default(false),
});

export const communityPostSchema = z.object({
  cityId: z.string().min(1, "Select a city."),
  localityId: z.string().optional().nullable(),
  collegeId: z.string().optional().nullable(),
  type: z.enum([
    "DISCUSSION",
    "QUESTION",
    "RECOMMENDATION",
    "FOOD_SPOT",
    "TRANSPORT",
    "ESSENTIAL_SERVICE",
    "COLLEGE_GROUP",
  ]),
  title: z.string().trim().min(5, "Title must be at least 5 characters.").max(150),
  body: z.string().trim().min(15, "Share a bit more detail (min 15 characters).").max(3000),
  tags: z.array(z.string().trim().min(1).max(30)).max(6).default([]),
});

export const communityCommentSchema = z.object({
  body: z.string().trim().min(2, "Comment cannot be empty.").max(1500),
});

export const reportSchema = z.object({
  targetType: z.enum([
    "PROPERTY",
    "MARKETPLACE_ITEM",
    "RELOCATION_POST",
    "ACADEMIC_RESOURCE",
    "COMMUNITY_POST",
    "COMMUNITY_COMMENT",
    "USER",
  ]),
  targetId: z.string().min(1),
  reason: z.string().trim().min(3, "Select or enter a reason.").max(120),
  details: z.string().trim().max(1000).optional().nullable(),
});
