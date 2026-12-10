import { db } from "@/db";
import { reports } from "@/db/schema";
import { getDemoStore } from "@/lib/demo-store";
import { eq, desc } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const userId = Number(req.nextUrl.searchParams.get("userId"));
  if (!userId) return Response.json({ reports: [] });

  if (db) {
    try {
      const rows = await db.select().from(reports).where(eq(reports.userId, userId)).orderBy(desc(reports.id));
      return Response.json({ reports: rows });
    } catch {
      // Fall back to in-memory demo store
    }
  }

  const store = getDemoStore();
  return Response.json({ reports: store.reportsByUser.get(userId) || [], demo: true });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (!body.userId) return Response.json({ error: "userId required" }, { status: 400 });
  const userId = Number(body.userId);

  if (db) {
    try {
      const [row] = await db
        .insert(reports)
        .values({
          userId,
          reportType: String(body.reportType || "Expense Summary"),
          period: String(body.period || "All"),
          format: String(body.format || "CSV"),
          summary: body.summary || {},
        })
        .returning();
      return Response.json({ report: row }, { status: 201 });
    } catch {
      // Fall back to in-memory demo store
    }
  }

  const store = getDemoStore();
  const report = {
    id: store.nextReportId++,
    userId,
    reportType: String(body.reportType || "Expense Summary"),
    period: String(body.period || "All"),
    format: String(body.format || "CSV"),
    summary: body.summary || {},
    createdAt: new Date().toISOString(),
  };
  const existing = store.reportsByUser.get(userId) || [];
  store.reportsByUser.set(userId, [report, ...existing]);
  return Response.json({ report, demo: true }, { status: 201 });
}
