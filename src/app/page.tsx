"use client";
import { useCallback, useEffect, useState } from "react";
import Landing from "@/components/Landing";
import DashboardApp from "@/components/Dashboard";
import type { AppUser, Invoice } from "@/lib/core";
import { buildDemoInvoices } from "@/lib/demo-store";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";

interface ToastItem { id: number; msg: string; type: "success" | "error"; }

export default function Home() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [booted, setBooted] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((msg: string, type: "success" | "error" = "success") => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4200);
  }, []);

  const refresh = useCallback(async (uid?: number) => {
    const id = uid ?? user?.id;
    if (!id) return;
    try {
      const res = await fetch(`/api/invoices?userId=${id}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        const list: Invoice[] = data.invoices || [];
        setInvoices(list);
        try { localStorage.setItem(`si_has_data_${id}`, list.length > 0 ? "1" : "0"); } catch {}
      }
    } catch {
      toast("Could not load invoices. Check your connection and refresh.", "error");
    }
  }, [user?.id, toast]);

  // restore session
  useEffect(() => {
    try {
      const raw = localStorage.getItem("si_user");
      if (raw) {
        const u: AppUser = JSON.parse(raw);
        setUser(u);
        setLoading(true);
        fetch(`/api/invoices?userId=${u.id}`, { cache: "no-store" })
          .then(async r => {
            const d = await r.json();
            if (d.demo && (!d.invoices || d.invoices.length === 0) && localStorage.getItem(`si_has_data_${u.id}`) === "1") {
              await fetch("/api/seed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id }) });
              const seededRes = await fetch(`/api/invoices?userId=${u.id}`, { cache: "no-store" });
              return seededRes.json();
            }
            return d;
          })
          .then(d => setInvoices(d.invoices || []))
          .catch(() => setInvoices(buildDemoInvoices(u.id)))
          .finally(() => setLoading(false));
      }
    } catch {}
    setBooted(true);
  }, []);

  async function handleAuth(u: AppUser, seed: boolean) {
    localStorage.setItem("si_user", JSON.stringify(u));
    setUser(u);
    setLoading(true);
    try {
      const hadCleared = localStorage.getItem(`si_has_data_${u.id}`) === "0";
      if (seed && !hadCleared) {
        await fetch("/api/seed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id }) });
      }
      const res = await fetch(`/api/invoices?userId=${u.id}`, { cache: "no-store" });
      const data = await res.json();
      const list: Invoice[] = res.ok ? (data.invoices || []) : buildDemoInvoices(u.id);
      setInvoices(list);
      localStorage.setItem(`si_has_data_${u.id}`, list.length > 0 ? "1" : "0");
    } catch {
      setInvoices(buildDemoInvoices(u.id));
    } finally {
      setLoading(false);
    }
  }

  function handleUserUpdate(u: AppUser) {
    setUser(u);
    localStorage.setItem("si_user", JSON.stringify(u));
  }

  function handleLogout() {
    localStorage.removeItem("si_user");
    setUser(null);
    setInvoices([]);
    toast("Signed out. Your data is safe and waiting for you.");
  }

  if (!booted) {
    return (
      <div className="min-h-screen bg-[#0b1e3a] grid place-items-center">
        <div className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-600 grid place-items-center text-white font-extrabold text-xl animate-pulse">SI</div>
          <p className="text-slate-300 text-sm mt-4">Loading SmartInvoice AI…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {user ? (
        <DashboardApp
          user={user}
          invoices={invoices}
          loading={loading}
          refresh={() => refresh(user.id)}
          toast={toast}
          onLogout={handleLogout}
          onUserUpdate={handleUserUpdate}
        />
      ) : (
        <Landing onAuth={handleAuth} toast={toast} />
      )}

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-[60] space-y-2 w-[calc(100vw-2rem)] max-w-sm">
        {toasts.map(t => (
          <div key={t.id} className={`flex items-start gap-2.5 rounded-2xl shadow-2xl px-4 py-3.5 text-sm font-semibold anim-up ${t.type === "success" ? "bg-[#0b1e3a] text-white border border-white/10" : "bg-red-600 text-white"}`}>
            {t.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />}
            <span className="flex-1 leading-snug">{t.msg}</span>
            <button onClick={() => setToasts(x => x.filter(y => y.id !== t.id))} className="opacity-60 hover:opacity-100 shrink-0"><X className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
    </>
  );
}
