export const ACCOMMODATION_TYPES = [
  { value: "PG", label: "PG" },
  { value: "COLLEGE_HOSTEL", label: "College Hostel" },
  { value: "PRIVATE_HOSTEL", label: "Private Hostel" },
  { value: "SHARED_FLAT", label: "Shared Flat" },
  { value: "INDEPENDENT_ROOM", label: "Independent Room" },
  { value: "SHARED_ACCOMMODATION", label: "Shared Accommodation" },
] as const;

export const MARKETPLACE_CATEGORIES = [
  { value: "STUDY_TABLE", label: "Study Tables" },
  { value: "CHAIR", label: "Chairs" },
  { value: "MATTRESS", label: "Mattresses" },
  { value: "BED", label: "Beds" },
  { value: "INDUCTION_COOKTOP", label: "Induction Cooktops" },
  { value: "COOLER", label: "Coolers" },
  { value: "FAN", label: "Fans" },
  { value: "ELECTRONICS", label: "Electronics" },
  { value: "BOOKS", label: "Books" },
  { value: "LAB_EQUIPMENT", label: "Lab Equipment" },
  { value: "APPLIANCES", label: "Appliances" },
  { value: "OTHER", label: "Other Essentials" },
] as const;

export const MARKETPLACE_INTENTS = [
  { value: "SELL", label: "Sell" },
  { value: "BUY", label: "Wanted (Buy)" },
  { value: "RENT", label: "Rent" },
  { value: "FREE", label: "Free Giveaway" },
] as const;

export const ITEM_CONDITIONS = [
  { value: "LIKE_NEW", label: "Like New" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
  { value: "WELL_USED", label: "Well Used" },
] as const;

export const EXPENSE_CATEGORIES = [
  { value: "ACCOMMODATION", label: "Accommodation", color: "#4f46e5" },
  { value: "FOOD", label: "Food", color: "#ea580c" },
  { value: "TRANSPORTATION", label: "Transportation", color: "#0284c7" },
  { value: "ELECTRICITY", label: "Electricity", color: "#eab308" },
  { value: "INTERNET", label: "Internet", color: "#06b6d4" },
  { value: "EDUCATION", label: "Education", color: "#7c3aed" },
  { value: "SHOPPING", label: "Shopping", color: "#db2777" },
  { value: "PERSONAL", label: "Personal Expenses", color: "#14b8a6" },
  { value: "ENTERTAINMENT", label: "Entertainment", color: "#f43f5e" },
  { value: "EMERGENCY", label: "Emergency Expenses", color: "#dc2626" },
] as const;

export const INCOME_CATEGORIES = [
  { value: "ALLOWANCE", label: "Family Allowance", color: "#16a34a" },
  { value: "SCHOLARSHIP", label: "Scholarship", color: "#0d9488" },
  { value: "PART_TIME", label: "Part-time / Internship", color: "#2563eb" },
  { value: "OTHER", label: "Other Income", color: "#64748b" },
] as const;

export const ACADEMIC_RESOURCE_TYPES = [
  { value: "PYQ", label: "Previous-Year Paper (PYQ)" },
  { value: "NOTES", label: "Subject Notes" },
  { value: "SYLLABUS", label: "Syllabus" },
  { value: "LAB_MANUAL", label: "Lab Manual" },
  { value: "PRACTICAL_FILE", label: "Practical File" },
  { value: "VIVA_QUESTIONS", label: "Viva Questions" },
  { value: "STUDY_MATERIAL", label: "Study Material" },
] as const;

export const COMMUNITY_POST_TYPES = [
  { value: "DISCUSSION", label: "Discussion" },
  { value: "QUESTION", label: "Q&A" },
  { value: "RECOMMENDATION", label: "Local Recommendation" },
  { value: "FOOD_SPOT", label: "Affordable Food" },
  { value: "TRANSPORT", label: "Transport Info" },
  { value: "ESSENTIAL_SERVICE", label: "Printing & Services" },
  { value: "COLLEGE_GROUP", label: "College Group" },
] as const;

export const AMENITY_OPTIONS = [
  "High-speed Wi-Fi",
  "RO Drinking Water",
  "Power Backup",
  "AC Room",
  "Study Desk",
  "Attached Bathroom",
  "Laundry / Washing Machine",
  "Home-style Meals",
  "CCTV Security",
  "Biometric Entry",
  "Two-Wheeler Parking",
  "Housekeeping",
  "Geyser",
  "Lift",
] as const;

export const DEFAULT_RELOCATION_CHECKLIST = [
  { id: "notice", title: "Serve written notice to current PG/landlord", category: "Move-out" },
  { id: "deposit", title: "Document room condition & confirm security deposit return", category: "Move-out" },
  { id: "owner-ok", title: "Get written owner approval before promising room transfer", category: "Move-out" },
  { id: "bills", title: "Settle electricity, Wi-Fi, and tiffin/mess dues", category: "Finance" },
  { id: "sell", title: "List bulky furniture on Leaving Campus Sale", category: "Belongings" },
  { id: "pack", title: "Label boxes & pack important documents/laptop separately", category: "Packing" },
  { id: "transport", title: "Book verified tempo/auto or parcel courier", category: "Logistics" },
  { id: "address", title: "Update delivery & college address records", category: "Move-in" },
] as const;

export const UPLOAD_LIMITS = {
  IMAGE_MAX_BYTES: 5 * 1024 * 1024,
  PDF_MAX_BYTES: 10 * 1024 * 1024,
  ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp"] as const,
  ALLOWED_DOC_TYPES: ["application/pdf"] as const,
} as const;
