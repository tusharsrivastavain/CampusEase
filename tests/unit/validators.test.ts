import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/validators/auth";
import { propertySchema, marketplaceItemSchema } from "@/lib/validators/listings";
import { academicResourceSchema, expenseSchema } from "@/lib/validators/modules";

describe("Zod validation schemas", () => {
  it("prevents self-registration as ADMIN or MODERATOR", () => {
    const res = registerSchema.safeParse({
      fullName: "Attacker",
      email: "bad@example.com",
      password: "Password1",
      accountType: "ADMIN",
    });
    expect(res.success).toBe(false);
  });

  it("rejects weak passwords during registration", () => {
    const res = registerSchema.safeParse({
      fullName: "Student User",
      email: "s@college.edu",
      password: "weak",
      accountType: "STUDENT",
    });
    expect(res.success).toBe(false);
  });

  it("validates a realistic Greater Noida property listing", () => {
    const res = propertySchema.safeParse({
      title: "Sunrise Boys PG Knowledge Park",
      description: "Clean furnished double sharing room near NIET with home meals and Wi-Fi.",
      accommodationType: "PG",
      cityId: "city1",
      localityId: "loc1",
      address: "Block C-14, Knowledge Park II",
      monthlyRent: 7500,
      securityDeposit: 7500,
      brokerageAmount: 0,
      electricityCharges: "₹8/unit",
      availableFrom: "2027-01-15",
    });
    expect(res.success).toBe(true);
  });

  it("requires copyright attestation for academic uploads", () => {
    const res = academicResourceSchema.safeParse({
      subjectId: "subj1",
      title: "BCS301 Data Structures PYQ",
      resourceType: "PYQ",
      fileUrl: "/api/uploads/abc",
      copyrightAttested: false,
    });
    expect(res.success).toBe(false);
  });

  it("rejects negative or zero expenses", () => {
    expect(
      expenseSchema.safeParse({
        type: "EXPENSE",
        category: "FOOD",
        amount: -100,
        description: "Invalid",
        date: "2026-12-10",
      }).success
    ).toBe(false);
  });

  it("accepts Leaving Campus Sale giveaway listings", () => {
    const res = marketplaceItemSchema.safeParse({
      title: "Engineering Drawing Kit",
      description: "Free for juniors near Jagat Farm gate.",
      category: "LAB_EQUIPMENT",
      intent: "FREE",
      condition: "FAIR",
      price: 0,
      isLeavingCampus: true,
      cityId: "c1",
      localityId: "l1",
    });
    expect(res.success).toBe(true);
  });
});
