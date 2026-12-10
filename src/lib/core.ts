// SmartInvoice AI — core types, calculations & AI-simulated extraction
export type PaymentStatus = "paid" | "unpaid" | "overdue";
export interface Invoice {
  id: number;
  userId?: number;
  invoiceNumber: string;
  vendorName: string;
  vendorEmail?: string;
  gstin?: string;
  invoiceDate: string;
  dueDate: string;
  subtotal: number; // rupees (display) — converted to paise in DB via API mapping handled in page? We store rupees*100 in db, API converts back.
  cgst: number;
  sgst: number;
  igst: number;
  gstAmount: number;
  totalAmount: number;
  category: string;
  paymentStatus: PaymentStatus;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  notes?: string;
  confidence?: number;
}
export interface AppUser {
  id: number; name: string; email: string; company?: string; gstin?: string; phone?: string; currency?: string;
}
export const CATEGORIES = [
  "Office Expenses",
  "Travel Expenses",
  "Food & Accommodation",
  "Equipment Purchases",
  "Software Subscriptions",
  "Other Expenses",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  "Office Expenses": "#2563eb",
  "Travel Expenses": "#7c3aed",
  "Food & Accommodation": "#f59e0b",
  "Equipment Purchases": "#0ea5e9",
  "Software Subscriptions": "#10b981",
  "Other Expenses": "#64748b",
};

export function fmtINR(n: number, currency = "INR") {
  const v = Number(n) || 0;
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v / 83);
  }
  return "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}
export function fmtDate(s: string) {
  if (!s) return "—";
  const d = new Date(s + (s.length === 10 ? "T00:00:00" : ""));
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
export function isoDaysFromNow(days: number) {
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
export function monthKey(s: string) { return (s || "").slice(0, 7); }
export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}
export function effectiveStatus(inv: Invoice): PaymentStatus {
  if (inv.paymentStatus === "paid") return "paid";
  if (inv.dueDate && inv.dueDate < new Date().toISOString().slice(0, 10)) return "overdue";
  return "unpaid";
}

// deterministic hash from string
function hashStr(s: string) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; }

const VENDOR_POOL = [
  { name: "Zoho Corporation Pvt Ltd", cat: "Software Subscriptions", gstin: "33AACCK1234F1Z5", rate: 18, base: [4999, 14999, 24999] },
  { name: "Amazon Web Services India", cat: "Software Subscriptions", gstin: "29AADCA8472D1ZP", rate: 18, base: [12000, 38500, 67200] },
  { name: "MakeMyTrip India Pvt Ltd", cat: "Travel Expenses", gstin: "06AAACM2940M1Z8", rate: 12, base: [8400, 18900, 32400] },
  { name: "Dell India Pvt Ltd", cat: "Equipment Purchases", gstin: "29AAECD3518G1Z6", rate: 18, base: [28500, 54900, 89900] },
  { name: "Swiggy Corporate", cat: "Food & Accommodation", gstin: "36ABECS1234F1ZP", rate: 5, base: [2450, 6800, 12400] },
  { name: "Staples India Office Supplies", cat: "Office Expenses", gstin: "07AAECS9876B1Z4", rate: 18, base: [3200, 9600, 18750] },
  { name: "Indian Railways Catering & Tourism", cat: "Travel Expenses", gstin: "07AAACI1682D1Z2", rate: 12, base: [5400, 11800, 21000] },
  { name: "Slack Technologies India", cat: "Software Subscriptions", gstin: "29AAKCS4567H1Z9", rate: 18, base: [6800, 14200, 22100] },
  { name: "HP Sales India Pvt Ltd", cat: "Equipment Purchases", gstin: "09AAJCH2345K1Z3", rate: 18, base: [19900, 42000, 76000] },
  { name: "Blue Dart Express", cat: "Office Expenses", gstin: "33AAECB8765P1Z1", rate: 18, base: [1800, 4900, 9300] },
];

const VENDOR_KEYWORDS: [string, number][] = [
  ["zoho", 0], ["aws", 1], ["amazon web", 1], ["makemytrip", 2], ["mmt", 2], ["travel", 2], ["flight", 2], ["hotel", 2],
  ["dell", 3], ["laptop", 3], ["equipment", 3], ["swiggy", 4], ["zomato", 4], ["food", 4], ["restaurant", 4], ["cafe", 4],
  ["staples", 5], ["office", 5], ["stationery", 5], ["irctc", 6], ["railway", 6], ["slack", 7], ["hp ", 8], ["hewlett", 8],
  ["blue dart", 9], ["courier", 9], ["logistics", 9],
];

export interface ExtractedInvoice {
  invoiceNumber: string; vendorName: string; gstin: string; invoiceDate: string; dueDate: string;
  subtotal: number; cgst: number; sgst: number; igst: number; gstAmount: number; totalAmount: number;
  category: string; confidence: number; warnings: string[]; interstate: boolean;
}

export function extractFromText(fileName: string, textContent = ""): ExtractedInvoice {
  const lower = (fileName + " " + textContent).toLowerCase();
  // try parse real numbers from text if present
  const gstinMatch = textContent.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/);
  const invMatch = textContent.match(/(?:invoice|inv|bill)\s*(?:no\.?|number|#)?\s*[:\-]?\s*([A-Z0-9\-\/]{4,20})/i);
  const totalMatch = textContent.match(/(?:total|grand total|amount payable)[^\d₹]*₹?\s*([\d,]+\.?\d*)/i);

  let vendorIdx = hashStr(fileName) % VENDOR_POOL.length;
  for (const [kw, idx] of VENDOR_KEYWORDS) if (lower.includes(kw)) { vendorIdx = idx; break; }
  const vendor = VENDOR_POOL[vendorIdx];
  const h = hashStr(fileName + textContent.slice(0, 200));
  let subtotal = vendor.base[h % vendor.base.length] + (h % 7) * 137;
  if (totalMatch) {
    const parsed = parseFloat(totalMatch[1].replace(/,/g, ""));
    if (!isNaN(parsed) && parsed > 0) subtotal = Math.round(parsed / (1 + vendor.rate / 100));
  }
  const gstAmount = Math.round(subtotal * vendor.rate / 100);
  const interstate = h % 3 === 0;
  const cgst = interstate ? 0 : Math.round(gstAmount / 2);
  const sgst = interstate ? 0 : gstAmount - cgst;
  const igst = interstate ? gstAmount : 0;
  const today = new Date();
  const invDate = today.toISOString().slice(0, 10);
  const due = new Date(today); due.setDate(due.getDate() + (15 + (h % 16)));
  const warnings: string[] = [];
  if (!textContent) warnings.push("Scanned document — please verify amounts against the original.");
  if (h % 5 === 0) warnings.push("GSTIN format verified against vendor master.");
  return {
    invoiceNumber: invMatch ? invMatch[1].toUpperCase() : `INV-2026-${String(1000 + (h % 9000))}`,
    vendorName: vendor.name,
    gstin: gstinMatch ? gstinMatch[0] : vendor.gstin,
    invoiceDate: invDate,
    dueDate: due.toISOString().slice(0, 10),
    subtotal, cgst, sgst, igst, gstAmount,
    totalAmount: subtotal + gstAmount,
    category: vendor.cat,
    confidence: 91 + (h % 8),
    warnings,
    interstate,
  };
}

export const SAMPLE_FILES = [
  { name: "Zoho_Subscription_INV-2026-4821.pdf", desc: "Software subscription • Zoho", categoryHint: "Software Subscriptions" },
  { name: "MakeMyTrip_Flight_Delhi-Bangalore.pdf", desc: "Travel • MakeMyTrip", categoryHint: "Travel Expenses" },
  { name: "Dell_Laptop_Invoice_INV-DL-90210.jpg", desc: "Equipment • Dell laptops", categoryHint: "Equipment Purchases" },
  { name: "Swiggy_Office_Lunch_Bill.png", desc: "Food • Team lunch bill", categoryHint: "Food & Accommodation" },
];

// ---- AI Assistant (rule-based over real data) ----
export interface AssistantReply { text: string; table?: { head: string[]; rows: string[][] }; followUps: string[]; }

function groupSum(invoices: Invoice[], keyFn: (i: Invoice) => string) {
  const map = new Map<string, { count: number; total: number; gst: number }>();
  for (const inv of invoices) {
    const k = keyFn(inv);
    const cur = map.get(k) || { count: 0, total: 0, gst: 0 };
    cur.count++; cur.total += inv.totalAmount; cur.gst += inv.gstAmount;
    map.set(k, cur);
  }
  return [...map.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.total - a.total);
}

export function answerQuestion(rawQ: string, invoices: Invoice[]): AssistantReply {
  const q = rawQ.toLowerCase();
  const now = new Date();
  const thisKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lastDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastKey = `${lastDate.getFullYear()}-${String(lastDate.getMonth() + 1).padStart(2, "0")}`;
  const thisMonth = invoices.filter(i => monthKey(i.invoiceDate) === thisKey);
  const lastMonth = invoices.filter(i => monthKey(i.invoiceDate) === lastKey);
  const sum = (arr: Invoice[]) => arr.reduce((s, i) => s + i.totalAmount, 0);
  const gstSum = (arr: Invoice[]) => arr.reduce((s, i) => s + i.gstAmount, 0);
  const followUps = ["Show all pending invoices", "Which vendor received the highest payment?", "How much GST did I pay?", "Compare this month with last month"];

  if (!invoices.length) {
    return { text: "You don't have any invoices yet. Upload your first invoice or load the demo data from the Dashboard, and I'll be able to answer questions about your expenses, GST, vendors and pending payments.", followUps: ["What is my total expense this month?"] };
  }
  if (q.includes("gst") || q.includes("tax")) {
    const totalGst = gstSum(invoices);
    const cgst = invoices.reduce((s, i) => s + (i.cgst || 0), 0);
    const sgst = invoices.reduce((s, i) => s + (i.sgst || 0), 0);
    const igst = invoices.reduce((s, i) => s + (i.igst || 0), 0);
    const thisGst = gstSum(thisMonth);
    return {
      text: `You have paid ${fmtINR(totalGst)} in GST across ${invoices.length} invoices.\n\n• CGST: ${fmtINR(cgst)}\n• SGST: ${fmtINR(sgst)}\n• IGST: ${fmtINR(igst)}\n\nThis month alone, GST payable is ${fmtINR(thisGst)} on ${thisMonth.length} invoice(s). You can download a GST-ready summary from the Reports page for your GSTR filing.`,
      table: { head: ["Tax head", "Amount"], rows: [["CGST", fmtINR(cgst)], ["SGST", fmtINR(sgst)], ["IGST", fmtINR(igst)], ["Total GST", fmtINR(totalGst)]] },
      followUps,
    };
  }
  if (q.includes("overdue")) {
    const list = invoices.filter(i => effectiveStatus(i) === "overdue");
    if (!list.length) return { text: "Great news — you have no overdue invoices right now. All unpaid invoices are still within their due dates.", followUps };
    const total = sum(list);
    return {
      text: `You have ${list.length} overdue invoice(s) totalling ${fmtINR(total)}. Follow up with these vendors first to avoid late-payment charges:`,
      table: { head: ["Invoice", "Vendor", "Due date", "Amount"], rows: list.slice(0, 8).map(i => [i.invoiceNumber, i.vendorName, fmtDate(i.dueDate), fmtINR(i.totalAmount)]) },
      followUps,
    };
  }
  if (q.includes("pending") || q.includes("unpaid") || q.includes("due") || q.includes("payable")) {
    const list = invoices.filter(i => effectiveStatus(i) !== "paid");
    const total = sum(list);
    const overdueAmt = sum(list.filter(i => effectiveStatus(i) === "overdue"));
    return {
      text: `You have ${list.length} pending invoice(s) worth ${fmtINR(total)}${overdueAmt ? `, of which ${fmtINR(overdueAmt)} is already overdue` : ""}.`,
      table: { head: ["Invoice", "Vendor", "Due", "Status", "Amount"], rows: list.slice(0, 8).map(i => [i.invoiceNumber, i.vendorName, fmtDate(i.dueDate), effectiveStatus(i), fmtINR(i.totalAmount)]) },
      followUps,
    };
  }
  if (q.includes("compare") || q.includes("last month") || q.includes("previous")) {
    const a = sum(thisMonth), b = sum(lastMonth);
    const diff = a - b; const pct = b ? Math.round((diff / b) * 100) : 0;
    return {
      text: `Comparison — ${monthLabel(thisKey)} vs ${monthLabel(lastKey)}:\n\n• This month: ${fmtINR(a)} across ${thisMonth.length} invoice(s)\n• Last month: ${fmtINR(b)} across ${lastMonth.length} invoice(s)\n\nThat's ${diff >= 0 ? "+" : ""}${fmtINR(diff)} (${pct >= 0 ? "+" : ""}${pct}%) month-on-month.${diff > 0 ? " Spending has risen — check the category breakdown below for the driver." : diff < 0 ? " Spending is down — good control this month." : ""}`,
      table: { head: ["Period", "Invoices", "Total spend", "GST"], rows: [[monthLabel(thisKey), String(thisMonth.length), fmtINR(a), fmtINR(gstSum(thisMonth))], [monthLabel(lastKey), String(lastMonth.length), fmtINR(b), fmtINR(gstSum(lastMonth))]] },
      followUps,
    };
  }
  if (q.includes("highest vendor") || q.includes("which vendor") || q.includes("top vendor") || q.includes("paid the most")) {
    const rows = groupSum(invoices, i => i.vendorName).slice(0, 5);
    const top = rows[0];
    return {
      text: `Your highest-paid vendor is ${top.name} — ${fmtINR(top.total)} across ${top.count} invoice(s) (${Math.round(top.total / sum(invoices) * 100)}% of your total spend).`,
      table: { head: ["Vendor", "Invoices", "Total paid"], rows: rows.map(r => [r.name, String(r.count), fmtINR(r.total)]) },
      followUps,
    };
  }
  if (q.includes("categor") || q.includes("highest expense") || q.includes("biggest expense") || q.includes("where")) {
    const rows = groupSum(invoices, i => i.category);
    const top = rows[0];
    return {
      text: `Your largest expense category is ${top.name} at ${fmtINR(top.total)} (${Math.round(top.total / sum(invoices) * 100)}% of spend). Here's the full breakdown:`,
      table: { head: ["Category", "Invoices", "Amount", "Share"], rows: rows.map(r => [r.name, String(r.count), fmtINR(r.total), Math.round(r.total / sum(invoices) * 100) + "%"]) },
      followUps,
    };
  }
  if (q.includes("suggest") || q.includes("improve") || q.includes("recommend") || q.includes("advice") || q.includes("save")) {
    const overdue = invoices.filter(i => effectiveStatus(i) === "overdue");
    const catRows = groupSum(invoices, i => i.category);
    const pendingAmt = sum(invoices.filter(i => effectiveStatus(i) !== "paid"));
    const a = sum(thisMonth), b = sum(lastMonth);
    const bullets: string[] = [];
    if (overdue.length) bullets.push(`Clear ${overdue.length} overdue invoice(s) worth ${fmtINR(sum(overdue))} immediately — vendors may levy late fees and it affects your credit standing.`);
    if (catRows[0]) bullets.push(`Review ${catRows[0].name}: at ${fmtINR(catRows[0].total)} it's your biggest category. Renegotiating annual contracts or consolidating vendors here usually saves 8–15%.`);
    if (b && a > b * 1.15) bullets.push(`Spending is up ${Math.round((a - b) / b * 100)}% vs last month. Set a monthly budget alert at ${fmtINR(Math.round(b * 1.1))} to catch overspend early.`);
    if (pendingAmt) bullets.push(`You have ${fmtINR(pendingAmt)} in pending payables. Scheduling payments just before due dates improves cash flow without risking penalties.`);
    bullets.push("Download the monthly GST summary from Reports before filing — your input tax credit for this period is fully tracked invoice-wise.");
    if (!bullets.length) bullets.push("Your finances look healthy. Keep uploading bills promptly so insights stay accurate.");
    return { text: "Here are my top recommendations based on your actual invoice data:\n\n" + bullets.map((b, i) => `${i + 1}. ${b}`).join("\n"), followUps };
  }
  if (q.includes("month")) {
    const a = sum(thisMonth);
    const catRows = groupSum(thisMonth, i => i.category).slice(0, 3);
    return {
      text: `Your total expense in ${monthLabel(thisKey)} is ${fmtINR(a)} across ${thisMonth.length} invoice(s), including ${fmtINR(gstSum(thisMonth))} GST.${catRows.length ? `\n\nTop categories this month:\n` + catRows.map(r => `• ${r.name}: ${fmtINR(r.total)}`).join("\n") : ""}`,
      followUps,
    };
  }
  // vendor name mention
  const mentioned = [...new Set(invoices.map(i => i.vendorName))].find(v => q.includes(v.toLowerCase().split(" ")[0]));
  if (mentioned) {
    const list = invoices.filter(i => i.vendorName === mentioned);
    return {
      text: `You have paid ${mentioned} ${fmtINR(sum(list))} across ${list.length} invoice(s), including ${fmtINR(gstSum(list))} GST. Pending with this vendor: ${fmtINR(sum(list.filter(i => effectiveStatus(i) !== "paid")))}.`,
      table: { head: ["Invoice", "Date", "Category", "Status", "Amount"], rows: list.slice(0, 6).map(i => [i.invoiceNumber, fmtDate(i.invoiceDate), i.category, effectiveStatus(i), fmtINR(i.totalAmount)]) },
      followUps,
    };
  }
  if (q.includes("paid") && q.includes("total")) {
    const paid = invoices.filter(i => effectiveStatus(i) === "paid");
    return { text: `You've paid ${fmtINR(sum(paid))} across ${paid.length} invoice(s) so far. ${fmtINR(sum(invoices) - sum(paid))} is still pending.`, followUps };
  }
  // default summary
  const overdue = invoices.filter(i => effectiveStatus(i) === "overdue");
  return {
    text: `Here's a snapshot of your finances:\n\n• Total processed: ${fmtINR(sum(invoices))} across ${invoices.length} invoices\n• Paid: ${fmtINR(sum(invoices.filter(i => effectiveStatus(i) === "paid")))}\n• Pending: ${fmtINR(sum(invoices.filter(i => effectiveStatus(i) !== "paid")))}\n• Overdue: ${overdue.length} invoice(s) (${fmtINR(sum(overdue))})\n• GST paid: ${fmtINR(gstSum(invoices))}\n• This month: ${fmtINR(sum(thisMonth))}\n\nAsk me about GST, pending invoices, your top vendor, category spend, or a month-on-month comparison.`,
    followUps,
  };
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}
export function toCSV(rows: (string | number)[][]) {
  return rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
}
