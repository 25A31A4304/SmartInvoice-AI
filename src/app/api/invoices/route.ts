import { db } from "@/db";
import { invoices } from "@/db/schema";
import { getDemoStore } from "@/lib/demo-store";
import type { Invoice, PaymentStatus } from "@/lib/core";
import { eq, and, desc } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
const toRupees = (v: number) => Math.round(v) / 100;

function pub(r: typeof invoices.$inferSelect) {
  return {
    id: r.id,
    userId: r.userId,
    invoiceNumber: r.invoiceNumber,
    vendorName: r.vendorName,
    vendorEmail: r.vendorEmail || "",
    gstin: r.gstin || "",
    invoiceDate: r.invoiceDate,
    dueDate: r.dueDate,
    subtotal: toRupees(r.subtotal),
    cgst: toRupees(r.cgst),
    sgst: toRupees(r.sgst),
    igst: toRupees(r.igst),
    gstAmount: toRupees(r.gstAmount),
    totalAmount: toRupees(r.totalAmount),
    category: r.category,
    paymentStatus: r.paymentStatus,
    fileName: r.fileName || "",
    fileType: r.fileType || "",
    fileSize: r.fileSize || 0,
    notes: r.notes || "",
    confidence: r.confidence || 96,
  };
}

function normalizeFields(body: any) {
  const subtotal = Math.round(Number(body.subtotal) || 0);
  const cgst = Math.round(Number(body.cgst) || 0);
  const sgst = Math.round(Number(body.sgst) || 0);
  const igst = Math.round(Number(body.igst) || 0);
  const gst = Math.round(Number(body.gstAmount) || cgst + sgst + igst);
  const total = Math.round(Number(body.totalAmount) || subtotal + gst);
  const paymentStatus: PaymentStatus = ["paid", "unpaid", "overdue"].includes(body.paymentStatus)
    ? body.paymentStatus
    : "unpaid";

  return {
    invoiceNumber: String(body.invoiceNumber || "INV-0000").trim(),
    vendorName: String(body.vendorName || "Unknown Vendor").trim(),
    vendorEmail: String(body.vendorEmail || ""),
    gstin: String(body.gstin || ""),
    invoiceDate: String(body.invoiceDate || new Date().toISOString().slice(0, 10)),
    dueDate: String(body.dueDate || body.invoiceDate || new Date().toISOString().slice(0, 10)),
    subtotal,
    cgst,
    sgst,
    igst,
    gstAmount: gst,
    totalAmount: total,
    category: String(body.category || "Other Expenses"),
    paymentStatus,
    fileName: String(body.fileName || ""),
    fileType: String(body.fileType || ""),
    fileSize: Number(body.fileSize) || 0,
    notes: String(body.notes || ""),
    confidence: Number(body.confidence) || 96,
  };
}

function toDb(body: any) {
  const n = normalizeFields(body);
  return {
    ...n,
    subtotal: n.subtotal * 100,
    cgst: n.cgst * 100,
    sgst: n.sgst * 100,
    igst: n.igst * 100,
    gstAmount: n.gstAmount * 100,
    totalAmount: n.totalAmount * 100,
  };
}

export async function GET(req: NextRequest) {
  const userId = Number(req.nextUrl.searchParams.get("userId"));
  if (!userId) return Response.json({ error: "userId required" }, { status: 400 });

  if (db) {
    try {
      const rows = await db
        .select()
        .from(invoices)
        .where(eq(invoices.userId, userId))
        .orderBy(desc(invoices.invoiceDate), desc(invoices.id));
      return Response.json({ invoices: rows.map(pub) });
    } catch {
      // Fall back to in-memory demo store
    }
  }

  const store = getDemoStore();
  const list = [...(store.invoicesByUser.get(userId) || [])].sort(
    (a, b) => b.invoiceDate.localeCompare(a.invoiceDate) || b.id - a.id
  );
  return Response.json({ invoices: list, demo: true });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (!body.userId) return Response.json({ error: "userId required" }, { status: 400 });
  if (!body.vendorName?.trim()) return Response.json({ error: "Vendor name is required." }, { status: 400 });
  if (!body.invoiceNumber?.trim()) return Response.json({ error: "Invoice number is required." }, { status: 400 });
  const userId = Number(body.userId);

  if (db) {
    try {
      const data = toDb(body);
      const [row] = await db.insert(invoices).values({ userId, ...data }).returning();
      return Response.json({ invoice: pub(row) }, { status: 201 });
    } catch {
      // Fall back to in-memory demo store
    }
  }

  const store = getDemoStore();
  const created: Invoice = {
    id: store.nextInvoiceId++,
    userId,
    ...normalizeFields(body),
  };
  const existing = store.invoicesByUser.get(userId) || [];
  store.invoicesByUser.set(userId, [created, ...existing]);
  return Response.json({ invoice: created, demo: true }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (!body.id || !body.userId) return Response.json({ error: "id and userId required" }, { status: 400 });
  const id = Number(body.id);
  const userId = Number(body.userId);

  if (db) {
    try {
      const [row] = await db
        .update(invoices)
        .set(toDb(body))
        .where(and(eq(invoices.id, id), eq(invoices.userId, userId)))
        .returning();
      if (!row) return Response.json({ error: "Invoice not found" }, { status: 404 });
      return Response.json({ invoice: pub(row) });
    } catch {
      // Fall back to in-memory demo store
    }
  }

  const store = getDemoStore();
  const list = store.invoicesByUser.get(userId) || [];
  const idx = list.findIndex((i) => i.id === id);
  if (idx === -1) return Response.json({ error: "Invoice not found" }, { status: 404 });
  const updated: Invoice = { id, userId, ...normalizeFields(body) };
  list[idx] = updated;
  store.invoicesByUser.set(userId, list);
  return Response.json({ invoice: updated, demo: true });
}

export async function DELETE(req: NextRequest) {
  const userId = Number(req.nextUrl.searchParams.get("userId"));
  const id = Number(req.nextUrl.searchParams.get("id"));
  const all = req.nextUrl.searchParams.get("all") === "1";
  if (!userId) return Response.json({ error: "userId required" }, { status: 400 });

  if (db) {
    try {
      if (all) {
        await db.delete(invoices).where(eq(invoices.userId, userId));
        return Response.json({ ok: true });
      }
      if (!id) return Response.json({ error: "id required" }, { status: 400 });
      await db.delete(invoices).where(and(eq(invoices.id, id), eq(invoices.userId, userId)));
      return Response.json({ ok: true });
    } catch {
      // Fall back to in-memory demo store
    }
  }

  const store = getDemoStore();
  if (all) {
    store.invoicesByUser.set(userId, []);
    return Response.json({ ok: true, demo: true });
  }
  if (!id) return Response.json({ error: "id required" }, { status: 400 });
  const list = store.invoicesByUser.get(userId) || [];
  store.invoicesByUser.set(
    userId,
    list.filter((i) => i.id !== id)
  );
  return Response.json({ ok: true, demo: true });
}
