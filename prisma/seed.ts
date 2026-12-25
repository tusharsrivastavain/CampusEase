import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `scrypt:16384:${salt}:${derived.toString("hex")}`;
}

async function main() {
  console.log("🌱 Seeding CampusEase database (Greater Noida, UP)...");

  // 1. Cities
  const greaterNoida = await prisma.city.upsert({
    where: { slug: "greater-noida" },
    update: {},
    create: {
      name: "Greater Noida",
      state: "Uttar Pradesh",
      slug: "greater-noida",
      isActive: true,
    },
  });

  await prisma.city.upsert({
    where: { slug: "noida" },
    update: {},
    create: {
      name: "Noida",
      state: "Uttar Pradesh",
      slug: "noida",
      isActive: true,
    },
  });

  // 2. Greater Noida Localities
  const localitySeeds = [
    { name: "Knowledge Park", slug: "knowledge-park", lat: 28.4648, lng: 77.4981, pin: "201310" },
    { name: "Alpha 1", slug: "alpha-1", lat: 28.4741, lng: 77.5112, pin: "201308" },
    { name: "Alpha 2", slug: "alpha-2", lat: 28.4727, lng: 77.5236, pin: "201308" },
    { name: "Delta 1", slug: "delta-1", lat: 28.4834, lng: 77.5269, pin: "201310" },
    { name: "Delta 2", slug: "delta-2", lat: 28.4865, lng: 77.5348, pin: "201310" },
    { name: "Jagat Farm", slug: "jagat-farm", lat: 28.4776, lng: 77.5037, pin: "201308" },
    { name: "Pari Chowk", slug: "pari-chowk", lat: 28.4671, lng: 77.5137, pin: "201310" },
  ];

  const localities: Record<string, { id: string }> = {};
  for (const loc of localitySeeds) {
    localities[loc.slug] = await prisma.locality.upsert({
      where: { cityId_slug: { cityId: greaterNoida.id, slug: loc.slug } },
      update: { latitude: loc.lat, longitude: loc.lng, pincode: loc.pin },
      create: {
        cityId: greaterNoida.id,
        name: loc.name,
        slug: loc.slug,
        latitude: loc.lat,
        longitude: loc.lng,
        pincode: loc.pin,
      },
    });
  }

  // 3. Universities & Colleges
  const aktu = await prisma.university.upsert({
    where: { slug: "aktu" },
    update: {},
    create: {
      cityId: greaterNoida.id,
      name: "Dr. A.P.J. Abdul Kalam Technical University",
      shortName: "AKTU",
      slug: "aktu",
      website: "https://aktu.ac.in",
    },
  });

  const shardaUni = await prisma.university.upsert({
    where: { slug: "sharda-university" },
    update: {},
    create: {
      cityId: greaterNoida.id,
      name: "Sharda University",
      shortName: "Sharda",
      slug: "sharda-university",
      website: "https://www.sharda.ac.in",
    },
  });

  const galgotiasUni = await prisma.university.upsert({
    where: { slug: "galgotias-university" },
    update: {},
    create: {
      cityId: greaterNoida.id,
      name: "Galgotias University",
      shortName: "GU",
      slug: "galgotias-university",
      website: "https://www.galgotiasuniversity.edu.in",
    },
  });

  const niet = await prisma.college.upsert({
    where: { slug: "niet-greater-noida" },
    update: {},
    create: {
      cityId: greaterNoida.id,
      universityId: aktu.id,
      name: "Noida Institute of Engineering and Technology",
      shortName: "NIET",
      slug: "niet-greater-noida",
      address: "19, Knowledge Park-II, Institutional Area, Greater Noida",
      latitude: 28.4629,
      longitude: 77.4906,
    },
  });

  const glBajaj = await prisma.college.upsert({
    where: { slug: "gl-bajaj" },
    update: {},
    create: {
      cityId: greaterNoida.id,
      universityId: aktu.id,
      name: "GL Bajaj Institute of Technology and Management",
      shortName: "GLBITM",
      slug: "gl-bajaj",
      address: "Plot No. 2, APJ Abdul Kalam Road, Knowledge Park 3, Greater Noida",
      latitude: 28.4726,
      longitude: 77.4883,
    },
  });

  await prisma.college.upsert({
    where: { slug: "sharda-set" },
    update: {},
    create: {
      cityId: greaterNoida.id,
      universityId: shardaUni.id,
      name: "Sharda School of Engineering & Technology",
      shortName: "Sharda SET",
      slug: "sharda-set",
      address: "Plot No. 32-34, Knowledge Park III, Greater Noida",
      latitude: 28.473,
      longitude: 77.482,
    },
  });

  await prisma.college.upsert({
    where: { slug: "galgotias-college" },
    update: {},
    create: {
      cityId: greaterNoida.id,
      universityId: aktu.id,
      name: "Galgotias College of Engineering and Technology",
      shortName: "GCET",
      slug: "galgotias-college",
      address: "1, Knowledge Park II, Greater Noida",
      latitude: 28.4564,
      longitude: 77.4979,
    },
  });

  await prisma.college.upsert({
    where: { slug: "galgotias-school-cs" },
    update: {},
    create: {
      cityId: greaterNoida.id,
      universityId: galgotiasUni.id,
      name: "Galgotias School of Computing Science & Engineering",
      shortName: "GU SCSE",
      slug: "galgotias-school-cs",
      address: "Plot No. 2, Yamuna Expressway, Greater Noida",
      latitude: 28.367,
      longitude: 77.541,
    },
  });

  // 4. Demo users (local dev passwords read from env or safe dev default)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@campusease.local").toLowerCase();
  const demoPass = process.env.SEED_ADMIN_PASSWORD || "CampusEase@2026";
  const demoHash = await hashPassword(demoPass);

  const upsertUser = async (data: {
    email: string;
    fullName: string;
    role: "STUDENT" | "PROPERTY_OWNER" | "MODERATOR" | "ADMIN";
    ownerVerified?: boolean;
    phone?: string;
    course?: string;
    branch?: string;
    academicYear?: number;
    monthlyBudget?: number;
    collegeId?: string;
  }) => {
    const profile = await prisma.profile.upsert({
      where: { email: data.email },
      update: {},
      create: {
        email: data.email,
        passwordHash: demoHash,
        emailVerified: true,
        emailVerifiedAt: new Date(),
        fullName: data.fullName,
        phone: data.phone ?? null,
        cityId: greaterNoida.id,
        collegeId: data.collegeId ?? null,
        course: data.course ?? null,
        branch: data.branch ?? null,
        academicYear: data.academicYear ?? null,
        monthlyBudget: data.monthlyBudget ?? null,
        ownerVerified: data.ownerVerified ?? false,
        ownerVerifiedAt: data.ownerVerified ? new Date() : null,
        onboardingCompleted: true,
      },
    });
    await prisma.userRole.upsert({
      where: { userId_role: { userId: profile.id, role: data.role } },
      update: {},
      create: { userId: profile.id, role: data.role },
    });
    return profile;
  };

  const admin = await upsertUser({
    email: adminEmail,
    fullName: "CampusEase Admin",
    role: "ADMIN",
    phone: "+91 98100 00001",
  });

  const ownerVerified = await upsertUser({
    email: "owner@campusease.local",
    fullName: "Rajesh Verma",
    role: "PROPERTY_OWNER",
    ownerVerified: true,
    phone: "+91 98111 22334",
  });

  const studentA = await upsertUser({
    email: "student@campusease.local",
    fullName: "Ananya Sharma",
    role: "STUDENT",
    phone: "+91 98765 43210",
    course: "B.Tech",
    branch: "Computer Science",
    academicYear: 2,
    monthlyBudget: 14000,
    collegeId: niet.id,
  });

  const studentB = await upsertUser({
    email: "rohan@campusease.local",
    fullName: "Rohan Mehta",
    role: "STUDENT",
    phone: "+91 98765 11223",
    course: "B.Tech",
    branch: "IT",
    academicYear: 4,
    monthlyBudget: 16000,
    collegeId: glBajaj.id,
  });

  // 5. Academic Subjects
  const subjectSeeds = [
    { uni: aktu.id, course: "B.Tech", branch: "CSE", year: 2, sem: 3, code: "BCS301", name: "Data Structures" },
    { uni: aktu.id, course: "B.Tech", branch: "CSE", year: 2, sem: 3, code: "BCS302", name: "Computer Organization & Architecture" },
    { uni: aktu.id, course: "B.Tech", branch: "CSE", year: 2, sem: 4, code: "BCS401", name: "Operating Systems" },
    { uni: aktu.id, course: "B.Tech", branch: "CSE", year: 3, sem: 5, code: "BCS501", name: "Database Management Systems" },
    { uni: aktu.id, course: "B.Tech", branch: "CSE", year: 3, sem: 5, code: "BCS502", name: "Design and Analysis of Algorithms" },
    { uni: shardaUni.id, course: "B.Tech", branch: "CSE", year: 1, sem: 2, code: "CSE102", name: "Programming for Problem Solving" },
  ];

  const subjects: Record<string, { id: string }> = {};
  for (const s of subjectSeeds) {
    subjects[s.code] = await prisma.academicSubject.upsert({
      where: { universityId_subjectCode: { universityId: s.uni, subjectCode: s.code } },
      update: {},
      create: {
        universityId: s.uni,
        course: s.course,
        branch: s.branch,
        academicYear: s.year,
        semester: s.sem,
        subjectCode: s.code,
        subjectName: s.name,
      },
    });
  }

  // Only seed sample domain records if empty (keeps seed cleanly idempotent)
  const existingProps = await prisma.property.count();
  if (existingProps === 0) {
    const kpId = localities["knowledge-park"]!.id;
    const a1Id = localities["alpha-1"]!.id;
    const a2Id = localities["alpha-2"]!.id;
    const jfId = localities["jagat-farm"]!.id;
    const d1Id = localities["delta-1"]!.id;

    const p1 = await prisma.property.create({
      data: {
        ownerId: ownerVerified.id,
        cityId: greaterNoida.id,
        localityId: kpId,
        nearestCollegeId: niet.id,
        distanceToCollegeKm: 0.6,
        title: "Sunrise Scholars PG — Knowledge Park II",
        description:
          "Quiet, sunlit double-sharing PG located 600m from NIET & GCET gates. Zero brokerage directly from the verified owner. Includes home-style veg breakfast & dinner, RO water, power backup, and biometric gate entry.",
        accommodationType: "PG",
        address: "Block C-14, Knowledge Park II, Greater Noida",
        latitude: 28.4638,
        longitude: 77.4962,
        monthlyRent: 7500,
        securityDeposit: 7500,
        brokerageAmount: 0,
        brokerageNote: "Direct owner listing — zero brokerage",
        electricityCharges: "₹8/unit (sub-meter per room)",
        genderPreference: "MALE",
        furnishing: "FURNISHED",
        foodAvailable: true,
        wifiAvailable: true,
        sharingCapacity: 2,
        availableFrom: new Date("2027-01-05"),
        status: "ACTIVE",
        verificationStatus: "VERIFIED",
        verifiedAt: new Date(),
        verifiedBy: admin.id,
        contactPhone: "+91 98111 22334",
        amenities: {
          create: [
            { name: "High-speed Wi-Fi" },
            { name: "Home-style Meals" },
            { name: "Power Backup" },
            { name: "RO Drinking Water" },
            { name: "Biometric Entry" },
            { name: "Study Desk" },
          ],
        },
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80", caption: "Double sharing study room", sortOrder: 0 },
            { url: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80", caption: "Furnished bedroom", sortOrder: 1 },
          ],
        },
      },
    });

    await prisma.property.create({
      data: {
        ownerId: ownerVerified.id,
        cityId: greaterNoida.id,
        localityId: a1Id,
        nearestCollegeId: glBajaj.id,
        distanceToCollegeKm: 2.1,
        title: "Cedar Girls Residence — Alpha 1",
        description:
          "Safe and clean girls hostel & PG in Alpha 1 commercial belt with metro connectivity (5-minute walk to Alpha 1 Metro). 24/7 CCTV, warden on site, attached washrooms, and dedicated study hall.",
        accommodationType: "PRIVATE_HOSTEL",
        address: "Plot B-28, Alpha 1, Greater Noida",
        latitude: 28.4748,
        longitude: 77.5125,
        monthlyRent: 9200,
        securityDeposit: 10000,
        brokerageAmount: 0,
        brokerageNote: "Zero brokerage",
        electricityCharges: "Included up to 100 units/month",
        genderPreference: "FEMALE",
        furnishing: "FURNISHED",
        foodAvailable: true,
        wifiAvailable: true,
        sharingCapacity: 2,
        availableFrom: new Date("2027-01-01"),
        status: "ACTIVE",
        verificationStatus: "VERIFIED",
        verifiedAt: new Date(),
        verifiedBy: admin.id,
        contactPhone: "+91 98111 22334",
        amenities: {
          create: [
            { name: "CCTV Security" },
            { name: "High-speed Wi-Fi" },
            { name: "Laundry / Washing Machine" },
            { name: "Attached Bathroom" },
            { name: "Home-style Meals" },
          ],
        },
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80", caption: "Twin bed room", sortOrder: 0 },
          ],
        },
      },
    });

    await prisma.property.create({
      data: {
        ownerId: ownerVerified.id,
        cityId: greaterNoida.id,
        localityId: a2Id,
        nearestCollegeId: glBajaj.id,
        distanceToCollegeKm: 3.0,
        title: "2BHK Furnished Shared Flat — Alpha 2",
        description:
          "Spacious 2BHK ideal for 3–4 students looking for independence near Pari Chowk & Alpha 2 market. Semi-modular kitchen, balcony, fridge, geyser, and two-wheeler parking.",
        accommodationType: "SHARED_FLAT",
        address: "Flat 302, Greenview Enclave, Alpha 2, Greater Noida",
        latitude: 28.473,
        longitude: 77.5245,
        monthlyRent: 6000,
        securityDeposit: 6000,
        brokerageAmount: 0,
        brokerageNote: "Direct tenant replacement — zero brokerage",
        electricityCharges: "Actual NPCL bill split equally",
        genderPreference: "ANY",
        furnishing: "SEMI_FURNISHED",
        foodAvailable: false,
        wifiAvailable: true,
        sharingCapacity: 3,
        availableFrom: new Date("2027-01-10"),
        status: "ACTIVE",
        verificationStatus: "PENDING",
        contactPhone: "+91 98111 22334",
        amenities: {
          create: [
            { name: "Two-Wheeler Parking" },
            { name: "Geyser" },
            { name: "High-speed Wi-Fi" },
          ],
        },
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80", caption: "Living area", sortOrder: 0 },
          ],
        },
      },
    });

    await prisma.property.create({
      data: {
        ownerId: ownerVerified.id,
        cityId: greaterNoida.id,
        localityId: jfId,
        nearestCollegeId: niet.id,
        distanceToCollegeKm: 1.8,
        title: "Compact Independent Studio Room — Jagat Farm",
        description:
          "Walkable to Jagat Farm food lane, stationery shops, and Pari Chowk metro. Perfect for senior students preferring quiet solo study.",
        accommodationType: "INDEPENDENT_ROOM",
        address: "Near Block G Market, Jagat Farm, Greater Noida",
        latitude: 28.477,
        longitude: 77.504,
        monthlyRent: 8000,
        securityDeposit: 8000,
        brokerageAmount: 0,
        electricityCharges: "₹9/unit",
        genderPreference: "ANY",
        furnishing: "SEMI_FURNISHED",
        foodAvailable: false,
        wifiAvailable: true,
        sharingCapacity: 1,
        availableFrom: new Date("2027-01-15"),
        status: "ACTIVE",
        verificationStatus: "VERIFIED",
        verifiedAt: new Date(),
        verifiedBy: admin.id,
        amenities: {
          create: [{ name: "Attached Bathroom" }, { name: "High-speed Wi-Fi" }, { name: "Geyser" }],
        },
        images: {
          create: [
            { url: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80", caption: "Studio interior", sortOrder: 0 },
          ],
        },
      },
    });

    // Seed one verified review
    await prisma.propertyReview.create({
      data: {
        propertyId: p1.id,
        authorId: studentA.id,
        rating: 5,
        comment: "Clean rooms, reliable Wi-Fi during online exams, and food is genuinely home-style. Very close to NIET.",
        stayVerified: true,
      },
    });

    // Marketplace items
    await prisma.marketplaceItem.createMany({
      data: [
        {
          sellerId: studentB.id,
          cityId: greaterNoida.id,
          localityId: kpId,
          title: "Engineered Wood Study Table with Bookshelf",
          description: "Used for 2 semesters. Sturdy steel frame, zero wobble, fits a 16-inch laptop plus monitor. Pickup from Knowledge Park 3.",
          category: "STUDY_TABLE",
          intent: "SELL",
          condition: "LIKE_NEW",
          price: 1850,
          negotiable: true,
          isLeavingCampus: true,
          leavingDate: new Date("2027-01-20"),
          status: "ACTIVE",
        },
        {
          sellerId: studentB.id,
          cityId: greaterNoida.id,
          localityId: a1Id,
          title: "Prestige Induction Cooktop (1800W) + Vessel",
          description: "Graduating soon — selling my Prestige induction with push-button controls. Works perfectly for PG/hostel cooking.",
          category: "INDUCTION_COOKTOP",
          intent: "SELL",
          condition: "GOOD",
          price: 1200,
          negotiable: true,
          isLeavingCampus: true,
          leavingDate: new Date("2027-01-20"),
          status: "ACTIVE",
        },
        {
          sellerId: studentA.id,
          cityId: greaterNoida.id,
          localityId: d1Id,
          title: "Desert Air Cooler (Summer Rental)",
          description: "Available for monthly student rental in Delta 1 / Alpha 2. Clean honeycomb pads, strong throw.",
          category: "COOLER",
          intent: "RENT",
          condition: "GOOD",
          price: 0,
          rentPerMonth: 450,
          negotiable: false,
          isLeavingCampus: false,
          status: "ACTIVE",
        },
        {
          sellerId: studentB.id,
          cityId: greaterNoida.id,
          localityId: jfId,
          title: "Engineering Drawing Kit & Mini Drafter",
          description: "Free giveaway for 1st-year B.Tech juniors. Pick up near Jagat Farm gate after 5 PM.",
          category: "LAB_EQUIPMENT",
          intent: "FREE",
          condition: "FAIR",
          price: 0,
          negotiable: false,
          isLeavingCampus: true,
          leavingDate: new Date("2027-01-25"),
          status: "ACTIVE",
        },
      ],
    });

    // Relocation posts
    await prisma.relocationPost.createMany({
      data: [
        {
          authorId: studentB.id,
          cityId: greaterNoida.id,
          localityId: kpId,
          title: "Vacating Single Room in Knowledge Park 3 — Looking for Replacement",
          description: "Moving to Bengaluru for my final-semester internship. Looking for a clean, quiet student to take over my room. Study chair and bucket available optionally.",
          addressHint: "Near GL Bajaj Gate 2, Knowledge Park 3",
          accommodationType: "PG",
          vacancyDate: new Date("2027-01-31"),
          currentMonthlyRent: 8500,
          securityDeposit: 8500,
          furnitureAvailable: true,
          furnitureDetails: "Study chair, extension board, and laundry basket available at ₹600 combo.",
          ownerApprovalStatus: "OWNER_APPROVED",
          status: "ACTIVE",
        },
        {
          authorId: studentA.id,
          cityId: greaterNoida.id,
          localityId: d1Id,
          title: "1 Bed Slot Open in 2BHK Shared Flat — Delta 1",
          description: "My roommate is shifting closer to her office in Noida Sector 62. We are checking with the landlord about direct name transfer.",
          addressHint: "Sector Delta 1, 7 min walk to Delta 1 Metro",
          accommodationType: "SHARED_FLAT",
          vacancyDate: new Date("2027-02-15"),
          currentMonthlyRent: 5800,
          securityDeposit: 6000,
          furnitureAvailable: false,
          ownerApprovalStatus: "PENDING_OWNER_APPROVAL",
          status: "ACTIVE",
        },
      ],
    });

    // Finance budgets & sample transactions for studentA
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    await prisma.budget.createMany({
      data: [
        { userId: studentA.id, year: y, month: m, category: "ACCOMMODATION", limitAmount: 7500, alertThreshold: 95 },
        { userId: studentA.id, year: y, month: m, category: "FOOD", limitAmount: 3500, alertThreshold: 80 },
        { userId: studentA.id, year: y, month: m, category: "TRANSPORTATION", limitAmount: 1500, alertThreshold: 80 },
        { userId: studentA.id, year: y, month: m, category: "EDUCATION", limitAmount: 1200, alertThreshold: 80 },
        { userId: studentA.id, year: y, month: m, category: "INTERNET", limitAmount: 500, alertThreshold: 90 },
      ],
    });

    const mkDate = (day: number) => new Date(y, m - 1, Math.min(day, Math.max(1, now.getDate())));
    await prisma.expense.createMany({
      data: [
        { userId: studentA.id, type: "INCOME", category: "ALLOWANCE", amount: 15000, description: "Monthly family transfer", date: mkDate(1) },
        { userId: studentA.id, type: "INCOME", category: "PART_TIME", amount: 3000, description: "Weekend tutoring stipend", date: mkDate(5) },
        { userId: studentA.id, type: "EXPENSE", category: "ACCOMMODATION", amount: 7500, description: "Sunrise PG monthly rent", merchant: "Sunrise PG", date: mkDate(2) },
        { userId: studentA.id, type: "EXPENSE", category: "FOOD", amount: 1450, description: "Jagat Farm tiffin & snacks", merchant: "Local Tiffin", date: mkDate(4) },
        { userId: studentA.id, type: "EXPENSE", category: "FOOD", amount: 1680, description: "Groceries & canteen meals", merchant: "Alpha Market", date: mkDate(8) },
        { userId: studentA.id, type: "EXPENSE", category: "TRANSPORTATION", amount: 640, description: "Aqua Line metro card recharge", merchant: "NMRC", date: mkDate(6) },
        { userId: studentA.id, type: "EXPENSE", category: "EDUCATION", amount: 420, description: "DSA notes spiral binding & lab printouts", merchant: "KP Print Hub", date: mkDate(10) },
        { userId: studentA.id, type: "EXPENSE", category: "INTERNET", amount: 399, description: "Mobile data recharge", merchant: "Jio", date: mkDate(3) },
      ],
    });

    // Academic Resources & Announcements
    await prisma.academicResource.createMany({
      data: [
        {
          subjectId: subjects["BCS301"]!.id,
          collegeId: niet.id,
          uploaderId: studentB.id,
          approvedById: admin.id,
          title: "AKTU BCS301 Data Structures End-Sem PYQ (2024–25)",
          description: "Official university question paper PDF compiled cleanly with unit tags.",
          resourceType: "PYQ",
          examYear: 2025,
          fileUrl: "/api/academics/sample-pdf/bcs301",
          fileSizeBytes: 245760,
          copyrightAttested: true,
          verificationStatus: "VERIFIED",
          approvedAt: new Date(),
          downloadsCount: 84,
        },
        {
          subjectId: subjects["BCS401"]!.id,
          collegeId: niet.id,
          uploaderId: studentA.id,
          approvedById: admin.id,
          title: "Operating Systems Unit 1–5 Revision Notes",
          description: "Handwritten-to-PDF concise exam notes covering scheduling, deadlocks, and paging.",
          resourceType: "NOTES",
          examYear: 2026,
          fileUrl: "/api/academics/sample-pdf/bcs401",
          fileSizeBytes: 512000,
          copyrightAttested: true,
          verificationStatus: "VERIFIED",
          approvedAt: new Date(),
          downloadsCount: 52,
        },
        {
          subjectId: subjects["BCS501"]!.id,
          collegeId: glBajaj.id,
          uploaderId: studentB.id,
          title: "DBMS Practical File & SQL Viva Questions",
          description: "Pending moderator review — includes ER diagrams and normalization viva bank.",
          resourceType: "VIVA_QUESTIONS",
          examYear: 2026,
          fileUrl: "/api/academics/sample-pdf/bcs501",
          fileSizeBytes: 318400,
          copyrightAttested: true,
          verificationStatus: "PENDING",
        },
      ],
    });

    await prisma.academicAnnouncement.createMany({
      data: [
        {
          universityId: aktu.id,
          collegeId: niet.id,
          authorId: admin.id,
          title: "Even Semester Exam Form Window Open",
          content: "Students are advised to verify their subject codes in the ERP portal before submitting the semester examination form to avoid late fees.",
          category: "Exam Update",
          isPinned: true,
        },
        {
          universityId: aktu.id,
          authorId: admin.id,
          title: "Updated Lab Manual Format for CSE 3rd Year",
          content: "Please check the latest practical file formatting guidelines with your respective department coordinator before internal viva.",
          category: "Syllabus",
          isPinned: false,
        },
      ],
    });

    // Community Posts
    const cp1 = await prisma.communityPost.create({
      data: {
        authorId: studentB.id,
        cityId: greaterNoida.id,
        localityId: jfId,
        collegeId: niet.id,
        type: "FOOD_SPOT",
        title: "Best budget-friendly veg thali spots near Jagat Farm",
        body: "For new 1st-year students tired of mess food: check out the small family kitchens behind the central market lanes. Clean ₹70–₹90 thalis with fresh rotis are open till 10 PM.",
        tags: ["food", "jagat-farm", "budget"],
        upvotes: 18,
      },
    });

    await prisma.communityPost.create({
      data: {
        authorId: studentA.id,
        cityId: greaterNoida.id,
        localityId: localities["pari-chowk"]!.id,
        type: "TRANSPORT",
        title: "Quick guide: Aqua Line Metro + shared e-rickshaw fares from Pari Chowk",
        body: "From Pari Chowk metro station to Knowledge Park II/III colleges, shared e-rickshaws usually charge ₹15–₹20. Keep your NMRC metro card topped up for 10% fare discount.",
        tags: ["transport", "metro", "pari-chowk"],
        upvotes: 24,
      },
    });

    await prisma.communityPost.create({
      data: {
        authorId: studentB.id,
        cityId: greaterNoida.id,
        localityId: kpId,
        type: "ESSENTIAL_SERVICE",
        title: "Late-night spiral binding & printout shops near Knowledge Park 2",
        body: "During practical submission weeks, the print stalls opposite Gate 1 stay open till 9:30 PM. Bulk black-and-white printouts are ₹1/page.",
        tags: ["printing", "knowledge-park", "labs"],
        upvotes: 12,
      },
    });

    await prisma.communityComment.create({
      data: {
        postId: cp1.id,
        authorId: studentA.id,
        body: "Thanks! Also check the South Indian stall near Alpha 1 commercial belt for quick breakfast before 8:30 AM lectures.",
      },
    });
  }

  // Backfill product images for seeded marketplace items (idempotent)
  const marketplaceImageMap: Record<string, string> = {
    STUDY_TABLE:
      "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80",
    INDUCTION_COOKTOP:
      "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80",
    COOLER:
      "https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=900&q=80",
    LAB_EQUIPMENT:
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80",
    CHAIR:
      "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=900&q=80",
    BOOKS:
      "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=900&q=80",
    ELECTRONICS:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
  };

  const allItems = await prisma.marketplaceItem.findMany({
    include: { images: { select: { id: true } } },
  });
  for (const item of allItems) {
    if (item.images.length === 0) {
      const url =
        marketplaceImageMap[item.category] ??
        "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80";
      await prisma.marketplaceImage.create({
        data: { itemId: item.id, url, sortOrder: 0 },
      });
    }
  }

  // Seed multi-course / multi-branch academic subjects & verified resources (idempotent)
  const extraSubjects = [
    { uni: aktu.id, course: "B.Tech", branch: "CSE", year: 1, sem: 1, code: "BAS101", name: "Engineering Physics" },
    { uni: aktu.id, course: "B.Tech", branch: "IT", year: 2, sem: 3, code: "BIT301", name: "Object Oriented Programming with Java" },
    { uni: aktu.id, course: "B.Tech", branch: "ECE", year: 2, sem: 3, code: "BEC301", name: "Electronic Devices & Circuits" },
    { uni: aktu.id, course: "B.Tech", branch: "ME", year: 2, sem: 4, code: "BME401", name: "Applied Thermodynamics" },
    { uni: shardaUni.id, course: "BCA", branch: "General", year: 1, sem: 2, code: "BCA201", name: "Database Concepts & SQL" },
    { uni: shardaUni.id, course: "BBA", branch: "Finance", year: 2, sem: 3, code: "BBA301", name: "Corporate Financial Management" },
    { uni: galgotiasUni.id, course: "MBA", branch: "Marketing", year: 1, sem: 1, code: "MBA101", name: "Marketing Management" },
  ];

  const extraSubjectMap: Record<string, { id: string; code: string; name: string; course: string; branch: string }> = {};
  for (const s of extraSubjects) {
    const subj = await prisma.academicSubject.upsert({
      where: { universityId_subjectCode: { universityId: s.uni, subjectCode: s.code } },
      update: { course: s.course, branch: s.branch, academicYear: s.year, semester: s.sem },
      create: {
        universityId: s.uni,
        course: s.course,
        branch: s.branch,
        academicYear: s.year,
        semester: s.sem,
        subjectCode: s.code,
        subjectName: s.name,
      },
    });
    extraSubjectMap[s.code] = { id: subj.id, code: s.code, name: s.name, course: s.course, branch: s.branch };
  }

  const extraResources: {
    code: string;
    title: string;
    type: "PYQ" | "NOTES" | "SYLLABUS" | "LAB_MANUAL";
    year: number;
    desc: string;
  }[] = [
    {
      code: "BAS101",
      title: "BAS101 Engineering Physics Unit 1–5 Formula Sheet",
      type: "NOTES",
      year: 2026,
      desc: "Concise revision sheet for B.Tech 1st Year students covering optics, quantum mechanics, and lasers.",
    },
    {
      code: "BIT301",
      title: "BIT301 Core Java OOP Lab Manual & Viva Prep",
      type: "LAB_MANUAL",
      year: 2026,
      desc: "Step-by-step lab programs with inheritance, interfaces, and exception handling exercises.",
    },
    {
      code: "BEC301",
      title: "BEC301 Electronic Devices PYQ Compilation (2024–25)",
      type: "PYQ",
      year: 2025,
      desc: "Solved question bank outline covering diodes, BJTs, and MOSFET biasing circuits.",
    },
    {
      code: "BME401",
      title: "BME401 Applied Thermodynamics Syllabus & Notes",
      type: "SYLLABUS",
      year: 2026,
      desc: "Updated unit-wise syllabus and key cycle derivations for 2nd-year ME students.",
    },
    {
      code: "BCA201",
      title: "BCA201 SQL Queries & Normalization Study Pack",
      type: "NOTES",
      year: 2026,
      desc: "Practical SQL joins, indexing notes, and 1NF–BCNF examples for BCA Sem 2.",
    },
    {
      code: "BBA301",
      title: "BBA301 Corporate Finance Mid-Sem & End-Sem PYQ",
      type: "PYQ",
      year: 2025,
      desc: "Capital budgeting, NPV/IRR, and ratio analysis practice questions.",
    },
    {
      code: "MBA101",
      title: "MBA101 Marketing Management Case Study Notes",
      type: "NOTES",
      year: 2026,
      desc: "STP framework, 4Ps, and consumer behavior summaries for MBA 1st Year.",
    },
  ];

  for (const r of extraResources) {
    const subj = extraSubjectMap[r.code];
    if (!subj) continue;
    const exists = await prisma.academicResource.findFirst({ where: { title: r.title } });
    if (!exists) {
      await prisma.academicResource.create({
        data: {
          subjectId: subj.id,
          uploaderId: studentA.id,
          approvedById: admin.id,
          title: r.title,
          description: r.desc,
          resourceType: r.type,
          examYear: r.year,
          fileUrl: `/api/academics/sample-pdf/${r.code.toLowerCase()}`,
          fileSizeBytes: 286720,
          copyrightAttested: true,
          verificationStatus: "VERIFIED",
          approvedAt: new Date(),
          downloadsCount: 19,
        },
      });
    }
  }

  console.log("✅ CampusEase seed completed successfully.");
  console.log(`   Admin login:   ${adminEmail}`);
  console.log(`   Owner login:   owner@campusease.local`);
  console.log(`   Student login: student@campusease.local`);
  console.log("   (Passwords use SEED_ADMIN_PASSWORD or local dev default.)");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
