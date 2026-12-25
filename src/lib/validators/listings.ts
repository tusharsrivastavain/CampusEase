import { z } from "zod";

export const propertySchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters.").max(120),
  description: z.string().trim().min(20, "Provide a helpful description (min 20 chars).").max(3000),
  accommodationType: z.enum([
    "PG",
    "COLLEGE_HOSTEL",
    "PRIVATE_HOSTEL",
    "SHARED_FLAT",
    "INDEPENDENT_ROOM",
    "SHARED_ACCOMMODATION",
  ]),
  cityId: z.string().min(1, "Select a city."),
  localityId: z.string().min(1, "Select a locality."),
  nearestCollegeId: z.string().optional().nullable(),
  distanceToCollegeKm: z.coerce.number().min(0).max(50).optional().nullable(),
  address: z.string().trim().min(5, "Enter the complete address.").max(300),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  monthlyRent: z.coerce.number().int().min(500).max(200000),
  securityDeposit: z.coerce.number().int().min(0).max(500000),
  brokerageAmount: z.coerce.number().int().min(0).max(200000).default(0),
  brokerageNote: z.string().trim().max(200).optional().nullable(),
  electricityCharges: z.string().trim().min(2).max(120),
  genderPreference: z.enum(["ANY", "MALE", "FEMALE"]).default("ANY"),
  furnishing: z.enum(["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED"]).default("FURNISHED"),
  foodAvailable: z.boolean().default(false),
  wifiAvailable: z.boolean().default(false),
  sharingCapacity: z.coerce.number().int().min(1).max(8).default(1),
  availableFrom: z.coerce.date(),
  contactPhone: z.string().trim().max(20).optional().nullable(),
  amenities: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  imageUrls: z.array(z.string().trim().max(500)).max(8).default([]),
});

export const propertyEnquirySchema = z.object({
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(1000),
  moveInDate: z.coerce.date().optional().nullable(),
  contactPhone: z.string().trim().max(20).optional().nullable(),
});

export const propertyReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(10, "Review must be at least 10 characters.").max(1000),
});

export const marketplaceItemSchema = z.object({
  title: z.string().trim().min(4, "Title must be at least 4 characters.").max(120),
  description: z.string().trim().min(15, "Provide a helpful description (min 15 chars).").max(2500),
  category: z.enum([
    "STUDY_TABLE",
    "CHAIR",
    "MATTRESS",
    "BED",
    "INDUCTION_COOKTOP",
    "COOLER",
    "FAN",
    "ELECTRONICS",
    "BOOKS",
    "LAB_EQUIPMENT",
    "APPLIANCES",
    "OTHER",
  ]),
  intent: z.enum(["BUY", "SELL", "RENT", "FREE"]),
  condition: z.enum(["LIKE_NEW", "GOOD", "FAIR", "WELL_USED"]),
  price: z.coerce.number().int().min(0).max(500000).default(0),
  rentPerMonth: z.coerce.number().int().min(0).max(100000).optional().nullable(),
  negotiable: z.boolean().default(true),
  isLeavingCampus: z.boolean().default(false),
  leavingDate: z.coerce.date().optional().nullable(),
  cityId: z.string().min(1, "Select a city."),
  localityId: z.string().min(1, "Select a locality."),
  imageUrls: z.array(z.string().trim().max(500)).max(6).default([]),
});

export const marketplaceEnquirySchema = z.object({
  message: z.string().trim().min(5, "Message must be at least 5 characters.").max(1000),
  offeredPrice: z.coerce.number().int().min(0).max(500000).optional().nullable(),
});

export const relocationPostSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(15).max(2500),
  cityId: z.string().min(1),
  localityId: z.string().min(1),
  addressHint: z.string().trim().min(4).max(200),
  accommodationType: z.enum([
    "PG",
    "COLLEGE_HOSTEL",
    "PRIVATE_HOSTEL",
    "SHARED_FLAT",
    "INDEPENDENT_ROOM",
    "SHARED_ACCOMMODATION",
  ]),
  vacancyDate: z.coerce.date(),
  currentMonthlyRent: z.coerce.number().int().min(500).max(200000),
  securityDeposit: z.coerce.number().int().min(0).max(500000),
  furnitureAvailable: z.boolean().default(false),
  furnitureDetails: z.string().trim().max(500).optional().nullable(),
  ownerApprovalStatus: z
    .enum(["NOT_REQUESTED", "PENDING_OWNER_APPROVAL", "OWNER_APPROVED", "DECLINED"])
    .default("NOT_REQUESTED"),
});
