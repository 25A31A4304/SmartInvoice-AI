import { db } from "@/db";
import { invoices } from "@/db/schema";
import { buildDemoInvoices, getDemoStore } from "@/lib/demo-store";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const userId = Number(body.userId);
  if (!userId) return Response.json({ error: "userId required" }, { status: 400 });

  if (db) {
    try {
      const existing = await db.select().from(invoices).where(eq(invoices.userId, userId));
      if (existing.length >= 5) {
        return Response.json({ ok: true, seeded: 0, message: "Demo data already present" });
      }
      const demo = buildDemoInvoices(userId);
      const rows: (typeof invoices.$inferInsert)[] = demo.map((d) => ({
        userId,
        invoiceNumber: d.invoiceNumber,
        vendorName: d.vendorName,
        vendorEmail: d.vendorEmail || "",
        gstin: d.gstin || "",
        invoiceDate: d.invoiceDate,
        dueDate: d.dueDate,
        subtotal: d.subtotal * 100,
        cgst: d.cgst * 100,
        sgst: d.sgst * 100,
        igst: d.igst * 100,
        gstAmount: d.gstAmount * 100,
        totalAmount: d.totalAmount * 100,
        category: d.category,
        paymentStatus: d.paymentStatus,
        fileName: d.fileName || "",
        fileType: d.fileType || "application/pdf",
        fileSize: d.fileSize || 0,
        notes: d.notes || "",
        confidence: d.confidence || 96,
      }));
      await db.insert(invoices).values(rows);
      return Response.json({ ok: true, seeded: rows.length });
    } catch {
      // Fall back to in-memory demo store
    }
  }

  const store = getDemoStore();
  const existing = store.invoicesByUser.get(userId) || [];
  if (existing.length >= 5) {
    return Response.json({ ok: true, seeded: 0, message: "Demo data already present" });
  }
  const seeded = buildDemoInvoices(userId, store.nextInvoiceId);
  store.nextInvoiceId += seeded.length;
  store.invoicesByUser.set(userId, [...seeded, ...existing]);
  return Response.json({ ok: true, seeded: seeded.length, demo: true });
}
