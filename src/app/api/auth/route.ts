import { db } from "@/db";
import { users } from "@/db/schema";
import { buildDemoUser, deriveNameFromEmail, getDemoStore } from "@/lib/demo-store";
import { eq } from "drizzle-orm";
import { createHash } from "crypto";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function hashPw(pw: string) {
  return createHash("sha256").update("smartinvoice::" + pw).digest("hex");
}

function pub(u: typeof users.$inferSelect) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    company: u.company || "",
    gstin: u.gstin || "",
    phone: u.phone || "",
    currency: u.currency || "INR",
  };
}

function getOrCreateDemoUser(cleanEmail: string, name?: string) {
  const store = getDemoStore();
  const existing = store.usersByEmail.get(cleanEmail);
  if (existing) {
    if (name?.trim()) {
      existing.name = name.trim();
      store.usersById.set(existing.id, existing);
    }
    return existing;
  }
  const user = buildDemoUser(cleanEmail, name);
  store.usersByEmail.set(cleanEmail, user);
  store.usersById.set(user.id, user);
  return user;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { action, name, email, password } = body;
  const cleanEmail = String(email || "").toLowerCase().trim();

  if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
    return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  if (action === "forgot") {
    return Response.json({
      ok: true,
      message: `Demo mode is active — you can sign in immediately using ${cleanEmail} with any password.`,
    });
  }

  if (action !== "login" && action !== "register") {
    return Response.json({ error: "Unknown action" }, { status: 400 });
  }

  if (!String(password || "").trim()) {
    return Response.json({ error: "Please enter a password." }, { status: 400 });
  }

  const displayName = String(name || "").trim() || deriveNameFromEmail(cleanEmail);

  // Showcase / demo auth: accept any valid email and password, persisting to DB if available or falling back to demo store.
  if (db) {
    try {
      const [existing] = await db.select().from(users).where(eq(users.email, cleanEmail));
      if (existing) {
        if (action === "register" && String(name || "").trim() && existing.name !== String(name).trim()) {
          const [updated] = await db
            .update(users)
            .set({ name: String(name).trim() })
            .where(eq(users.id, existing.id))
            .returning();
          return Response.json({ user: pub(updated), demo: true });
        }
        return Response.json({ user: pub(existing), demo: true });
      }
      const [created] = await db
        .insert(users)
        .values({
          name: displayName,
          email: cleanEmail,
          passwordHash: hashPw(String(password)),
        })
        .returning();
      return Response.json({ user: pub(created), demo: true });
    } catch {
      // Fall back to in-memory demo store when DB is not reachable
    }
  }

  const demoUser = getOrCreateDemoUser(cleanEmail, action === "register" ? displayName : undefined);
  return Response.json({ user: demoUser, demo: true });
}

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { id, name, company, gstin, phone, currency, newPassword } = body;
  if (!id) return Response.json({ error: "Missing user" }, { status: 400 });
  const numId = Number(id);

  if (db) {
    try {
      const patch: Partial<typeof users.$inferInsert> = {};
      if (name !== undefined) patch.name = String(name);
      if (company !== undefined) patch.company = String(company);
      if (gstin !== undefined) patch.gstin = String(gstin);
      if (phone !== undefined) patch.phone = String(phone);
      if (currency !== undefined) patch.currency = String(currency);
      if (newPassword) patch.passwordHash = hashPw(String(newPassword));
      const [u] = await db.update(users).set(patch).where(eq(users.id, numId)).returning();
      if (u) return Response.json({ user: pub(u) });
    } catch {
      // Fall back to in-memory demo store
    }
  }

  const store = getDemoStore();
  const existing = store.usersById.get(numId);
  const updated = {
    id: numId,
    name: name !== undefined ? String(name) : (existing?.name || "Demo User"),
    email: existing?.email || String(body.email || "demo@smartinvoice.ai"),
    company: company !== undefined ? String(company) : (existing?.company || ""),
    gstin: gstin !== undefined ? String(gstin) : (existing?.gstin || ""),
    phone: phone !== undefined ? String(phone) : (existing?.phone || ""),
    currency: currency !== undefined ? String(currency) : (existing?.currency || "INR"),
  };
  store.usersById.set(numId, updated);
  if (updated.email) store.usersByEmail.set(updated.email, updated);
  return Response.json({ user: updated });
}
