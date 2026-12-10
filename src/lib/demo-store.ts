import type { AppUser, Invoice } from "./core";

const DEMO_VENDORS: [string, string, string, number, number, string][] = [
  ["Zoho Corporation Pvt Ltd", "Software Subscriptions", "33AACCK1234F1Z5", 14999, 18, "ZC-4821"],
  ["Amazon Web Services India", "Software Subscriptions", "29AADCA8472D1ZP", 38500, 18, "AWS-90210"],
  ["MakeMyTrip India Pvt Ltd", "Travel Expenses", "06AAACM2940M1Z8", 18900, 12, "MMT-7741"],
  ["Dell India Pvt Ltd", "Equipment Purchases", "29AAECD3518G1Z6", 54900, 18, "DL-3110"],
  ["Swiggy Corporate", "Food & Accommodation", "36ABECS1234F1ZP", 6800, 5, "SW-2210"],
  ["Staples India Office Supplies", "Office Expenses", "07AAECS9876B1Z4", 9600, 18, "ST-8840"],
  ["Slack Technologies India", "Software Subscriptions", "29AAKCS4567H1Z9", 14200, 18, "SL-5560"],
  ["HP Sales India Pvt Ltd", "Equipment Purchases", "09AAJCH2345K1Z3", 42000, 18, "HP-1187"],
  ["Blue Dart Express", "Office Expenses", "33AAECB8765P1Z1", 4900, 18, "BD-9024"],
  ["Indian Railways (IRCTC)", "Travel Expenses", "07AAACI1682D1Z2", 11800, 12, "IR-6632"],
];

const DEMO_PLAN: { idx: number; daysAgo: number }[] = [
  { idx: 0, daysAgo: 2 }, { idx: 1, daysAgo: 5 }, { idx: 4, daysAgo: 3 },
  { idx: 2, daysAgo: 12 }, { idx: 5, daysAgo: 18 },
  { idx: 0, daysAgo: 34 }, { idx: 6, daysAgo: 41 }, { idx: 2, daysAgo: 47 },
  { idx: 3, daysAgo: 55 },
  { idx: 1, daysAgo: 68 }, { idx: 4, daysAgo: 74 },
  { idx: 5, daysAgo: 89 }, { idx: 8, daysAgo: 96 },
  { idx: 7, daysAgo: 112 }, { idx: 9, daysAgo: 121 },
  { idx: 0, daysAgo: 139 }, { idx: 2, daysAgo: 152 }, { idx: 3, daysAgo: 168 },
];

function daysAgoISO(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function deriveNameFromEmail(email: string): string {
  const clean = email.toLowerCase().trim();
  if (clean === "demo@smartinvoice.ai") return "Aarav Mehta";
  const local = clean.split("@")[0] || "Demo User";
  const parts = local
    .replace(/[._-]+/g, " ")
    .replace(/\d+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "Demo User";
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
}

export function deterministicUserId(email: string): number {
  const clean = email.toLowerCase().trim();
  let h = 5381;
  for (let i = 0; i < clean.length; i++) {
    h = ((h << 5) + h + clean.charCodeAt(i)) >>> 0;
  }
  return 1000 + (h % 899000);
}

export function buildDemoUser(email: string, name?: string): AppUser {
  const cleanEmail = email.toLowerCase().trim();
  const displayName = name?.trim() ? name.trim() : deriveNameFromEmail(cleanEmail);
  return {
    id: deterministicUserId(cleanEmail),
    name: displayName,
    email: cleanEmail,
    company: "",
    gstin: "",
    phone: "",
    currency: "INR",
  };
}

export function buildDemoInvoices(userId: number, startId = 1): Invoice[] {
  return DEMO_PLAN.map((p, i) => {
    const [vendor, category, gstin, baseSub, rate, suffix] = DEMO_VENDORS[p.idx];
    const jitter = (((i * 37) % 5) - 2) * 450;
    const subtotal = Math.max(1200, baseSub + jitter);
    const gstAmount = Math.round((subtotal * rate) / 100);
    const interstate = i % 3 === 0;
    const cgst = interstate ? 0 : Math.round(gstAmount / 2);
    const sgst = interstate ? 0 : gstAmount - cgst;
    const igst = interstate ? gstAmount : 0;
    const invoiceDate = daysAgoISO(p.daysAgo);
    const dueDate = daysAgoISO(p.daysAgo - 21);
    const status = p.daysAgo <= 7 ? "unpaid" : p.daysAgo >= 100 ? (i % 2 === 0 ? "paid" : "unpaid") : "paid";
    const specificOverdue = i === 3;
    return {
      id: startId + i,
      userId,
      invoiceNumber: `INV-2026-${suffix}`,
      vendorName: vendor,
      vendorEmail: "",
      gstin,
      invoiceDate,
      dueDate: specificOverdue ? daysAgoISO(4) : dueDate,
      subtotal,
      cgst,
      sgst,
      igst,
      gstAmount,
      totalAmount: subtotal + gstAmount,
      category,
      paymentStatus: specificOverdue ? "unpaid" : status,
      fileName: `${vendor.split(" ")[0]}_Invoice_INV-2026-${suffix}.pdf`,
      fileType: "application/pdf",
      fileSize: 180000 + i * 17000,
      notes: "",
      confidence: 93 + (i % 6),
    };
  });
}

export interface DemoReport {
  id: number;
  userId: number;
  reportType: string;
  period: string;
  format: string;
  summary: Record<string, unknown>;
  createdAt: string;
}

interface DemoMemoryStore {
  usersByEmail: Map<string, AppUser>;
  usersById: Map<number, AppUser>;
  invoicesByUser: Map<number, Invoice[]>;
  reportsByUser: Map<number, DemoReport[]>;
  nextInvoiceId: number;
  nextReportId: number;
}

const globalForDemo = globalThis as typeof globalThis & {
  __smartInvoiceDemoStore?: DemoMemoryStore;
};

export function getDemoStore(): DemoMemoryStore {
  if (!globalForDemo.__smartInvoiceDemoStore) {
    globalForDemo.__smartInvoiceDemoStore = {
      usersByEmail: new Map(),
      usersById: new Map(),
      invoicesByUser: new Map(),
      reportsByUser: new Map(),
      nextInvoiceId: 100,
      nextReportId: 1,
    };
  }
  return globalForDemo.__smartInvoiceDemoStore;
}
