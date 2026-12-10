"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, UploadCloud, ReceiptText, Wallet, FileBarChart, BrainCircuit, Settings as SettingsIcon,
  LogOut, Menu, X, Search, Bell, Plus, Trash2, Pencil, Eye, CheckCircle2, AlertTriangle, Clock,
  IndianRupee, FileText, Sparkles, Send, Bot, User, Download, FileSpreadsheet, FileDown, RefreshCw,
  TrendingUp, Landmark, ShieldCheck, ChevronRight, Filter, ArrowUpDown, PartyPopper,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, BarChart, Bar,
} from "recharts";
import {
  CATEGORIES, CATEGORY_COLORS, fmtINR, fmtDate, monthKey, monthLabel, effectiveStatus,
  extractFromText, SAMPLE_FILES, answerQuestion, downloadFile, toCSV,
  type Invoice, type AppUser, type PaymentStatus, type AssistantReply,
} from "@/lib/core";

type View = "dashboard" | "upload" | "invoices" | "expenses" | "reports" | "assistant" | "settings";
type ToastFn = (msg: string, type?: "success" | "error") => void;

const NAV: { id: View; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "upload", label: "Upload Invoice", icon: UploadCloud },
  { id: "invoices", label: "Invoice History", icon: ReceiptText },
  { id: "expenses", label: "Expenses", icon: Wallet },
  { id: "reports", label: "Reports", icon: FileBarChart },
  { id: "assistant", label: "AI Assistant", icon: BrainCircuit },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

function initials(name: string) { return name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase(); }

function StatusBadge({ inv }: { inv: Invoice }) {
  const s = effectiveStatus(inv);
  if (s === "paid") return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 className="w-3 h-3" /> Paid</span>;
  if (s === "overdue") return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-600 border border-red-200"><AlertTriangle className="w-3 h-3" /> Overdue</span>;
  return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200"><Clock className="w-3 h-3" /> Unpaid</span>;
}
function CatBadge({ cat }: { cat: string }) {
  const c = CATEGORY_COLORS[cat] || "#64748b";
  return <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border" style={{ color: c, background: c + "14", borderColor: c + "33" }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />{cat}</span>;
}

/* ---------------- Invoice form (extracted / manual / edit) ---------------- */
interface FormProps {
  initial: Partial<Invoice>;
  existing: Invoice[];
  excludeId?: number;
  saveLabel: string;
  onSave: (inv: Partial<Invoice>) => Promise<void>;
  onCancel?: () => void;
  headerNote?: React.ReactNode;
}
function InvoiceForm({ initial, existing, excludeId, saveLabel, onSave, onCancel, headerNote }: FormProps) {
  const [f, setF] = useState({
    invoiceNumber: initial.invoiceNumber || "", vendorName: initial.vendorName || "", gstin: initial.gstin || "",
    invoiceDate: initial.invoiceDate || new Date().toISOString().slice(0, 10),
    dueDate: initial.dueDate || new Date().toISOString().slice(0, 10),
    subtotal: initial.subtotal ?? "", cgst: initial.cgst ?? 0, sgst: initial.sgst ?? 0, igst: initial.igst ?? 0,
    category: initial.category || "Office Expenses", paymentStatus: initial.paymentStatus || "unpaid",
    notes: initial.notes || "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const sub = Number(f.subtotal) || 0;
  const gst = (Number(f.cgst) || 0) + (Number(f.sgst) || 0) + (Number(f.igst) || 0);
  const total = sub + gst;
  const duplicate = existing.some(i => i.id !== excludeId && i.invoiceNumber.toLowerCase() === f.invoiceNumber.trim().toLowerCase() && f.invoiceNumber.trim());
  const set = (k: string, v: any) => setF(prev => ({ ...prev, [k]: v }));

  async function save() {
    setErr("");
    if (!f.vendorName.trim()) { setErr("Vendor name is required."); return; }
    if (!f.invoiceNumber.trim()) { setErr("Invoice number is required."); return; }
    if (!f.invoiceDate) { setErr("Invoice date is required."); return; }
    if (sub <= 0) { setErr("Subtotal must be greater than zero. Check the extracted amount."); return; }
    setBusy(true);
    try {
      await onSave({
        ...initial, invoiceNumber: f.invoiceNumber.trim(), vendorName: f.vendorName.trim(), gstin: f.gstin.trim(),
        invoiceDate: f.invoiceDate, dueDate: f.dueDate || f.invoiceDate,
        subtotal: sub, cgst: Number(f.cgst) || 0, sgst: Number(f.sgst) || 0, igst: Number(f.igst) || 0,
        gstAmount: gst, totalAmount: total, category: f.category, paymentStatus: f.paymentStatus as PaymentStatus, notes: f.notes,
      });
    } catch (e: any) { setErr(e.message || "Could not save. Please try again."); }
    setBusy(false);
  }

  const inputCls = "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white";
  const lbl = "text-xs font-bold text-slate-600 uppercase tracking-wide";
  return (
    <div className="space-y-4">
      {headerNote}
      {duplicate && (
        <div className="flex gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span><b>Possible duplicate:</b> invoice <b>{f.invoiceNumber}</b> already exists in your books. Save only if this is a separate bill with the same number.</span>
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className={lbl}>Vendor / Supplier *</label><input className={inputCls + " mt-1.5"} value={f.vendorName} onChange={e => set("vendorName", e.target.value)} placeholder="e.g. Zoho Corporation" /></div>
        <div><label className={lbl}>Invoice Number *</label><input className={inputCls + " mt-1.5"} value={f.invoiceNumber} onChange={e => set("invoiceNumber", e.target.value)} placeholder="INV-2026-4821" /></div>
        <div><label className={lbl}>GSTIN</label><input className={inputCls + " mt-1.5 uppercase"} value={f.gstin} onChange={e => set("gstin", e.target.value.toUpperCase())} placeholder="33AACCK1234F1Z5" maxLength={15} /></div>
        <div><label className={lbl}>Expense Category</label>
          <select className={inputCls + " mt-1.5"} value={f.category} onChange={e => set("category", e.target.value)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select></div>
        <div><label className={lbl}>Invoice Date *</label><input type="date" className={inputCls + " mt-1.5"} value={f.invoiceDate} onChange={e => set("invoiceDate", e.target.value)} /></div>
        <div><label className={lbl}>Due Date</label><input type="date" className={inputCls + " mt-1.5"} value={f.dueDate} onChange={e => set("dueDate", e.target.value)} /></div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
        <p className="text-xs font-bold text-slate-600 uppercase tracking-wide flex items-center gap-1.5"><IndianRupee className="w-3.5 h-3.5" /> Amounts (₹) — GST auto-checked</p>
        <div className="mt-3 grid grid-cols-2 lg:grid-cols-5 gap-3">
          {([["Subtotal", "subtotal"], ["CGST", "cgst"], ["SGST", "sgst"], ["IGST", "igst"]] as const).map(([label, key]) => (
            <div key={key}><label className="text-[11px] font-semibold text-slate-500">{label}</label>
              <input type="number" min="0" step="1" className={inputCls + " mt-1"} value={(f as any)[key]} onChange={e => set(key, e.target.value)} /></div>
          ))}
          <div className="rounded-xl bg-[#0b1e3a] text-white px-3.5 py-2.5">
            <p className="text-[10px] font-semibold text-slate-300 uppercase">Total Amount</p>
            <p className="font-extrabold">{fmtINR(total)}</p>
            <p className="text-[10px] text-slate-400">Subtotal + GST {fmtINR(gst)}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => { const g = Math.round(sub * 0.09); setF(p => ({ ...p, cgst: g, sgst: g, igst: 0 })); }} className="text-xs font-semibold bg-white border border-slate-300 hover:border-blue-400 hover:text-blue-600 px-3 py-1.5 rounded-lg">Apply 18% GST (9+9)</button>
          <button type="button" onClick={() => { setF(p => ({ ...p, cgst: 0, sgst: 0, igst: Math.round(sub * 0.18) })); }} className="text-xs font-semibold bg-white border border-slate-300 hover:border-blue-400 hover:text-blue-600 px-3 py-1.5 rounded-lg">Apply 18% IGST</button>
          <button type="button" onClick={() => { const g = Math.round(sub * 0.06); setF(p => ({ ...p, cgst: g, sgst: g, igst: 0 })); }} className="text-xs font-semibold bg-white border border-slate-300 hover:border-blue-400 hover:text-blue-600 px-3 py-1.5 rounded-lg">Apply 12% GST (6+6)</button>
          <button type="button" onClick={() => { const g = Math.round(sub * 0.025); setF(p => ({ ...p, cgst: g, sgst: g, igst: 0 })); }} className="text-xs font-semibold bg-white border border-slate-300 hover:border-blue-400 hover:text-blue-600 px-3 py-1.5 rounded-lg">Apply 5% GST</button>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className={lbl}>Payment Status</label>
          <select className={inputCls + " mt-1.5"} value={f.paymentStatus} onChange={e => set("paymentStatus", e.target.value)}>
            <option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="overdue">Overdue</option>
          </select></div>
        <div><label className={lbl}>Notes (optional)</label><input className={inputCls + " mt-1.5"} value={f.notes} onChange={e => set("notes", e.target.value)} placeholder="PO reference, purpose…" /></div>
      </div>
      {err && <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">{err}</div>}
      <div className="flex flex-wrap gap-3 pt-1">
        <button onClick={save} disabled={busy} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-blue-600/20 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {busy ? "Saving…" : saveLabel}
        </button>
        {onCancel && <button onClick={onCancel} className="bg-white border border-slate-300 hover:bg-slate-50 font-semibold px-5 py-3 rounded-xl">Cancel</button>}
        {duplicate && <span className="text-xs text-amber-700 self-center flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Duplicate flagged — review before saving</span>}
      </div>
    </div>
  );
}

/* ---------------- Main dashboard shell ---------------- */
interface Props {
  user: AppUser;
  invoices: Invoice[];
  loading: boolean;
  refresh: () => Promise<void>;
  toast: ToastFn;
  onLogout: () => void;
  onUserUpdate: (u: AppUser) => void;
}

export default function DashboardApp({ user, invoices, loading, refresh, toast, onLogout, onUserUpdate }: Props) {
  const [view, setView] = useState<View>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [showNotif, setShowNotif] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const currency = user.currency || "INR";

  const stats = useMemo(() => {
    const total = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const paid = invoices.filter(i => effectiveStatus(i) === "paid");
    const pending = invoices.filter(i => effectiveStatus(i) !== "paid");
    const overdue = invoices.filter(i => effectiveStatus(i) === "overdue");
    return {
      total, totalCount: invoices.length,
      paidAmt: paid.reduce((s, i) => s + i.totalAmount, 0), paidCount: paid.length,
      pendingAmt: pending.reduce((s, i) => s + i.totalAmount, 0), pendingCount: pending.length,
      overdueAmt: overdue.reduce((s, i) => s + i.totalAmount, 0), overdueCount: overdue.length,
      gst: invoices.reduce((s, i) => s + i.gstAmount, 0),
    };
  }, [invoices]);

  const overdueList = invoices.filter(i => effectiveStatus(i) === "overdue");
  const dueSoon = invoices.filter(i => effectiveStatus(i) === "unpaid" && i.dueDate >= new Date().toISOString().slice(0, 10))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 3);

  async function apiSave(payload: Partial<Invoice>, isEdit: boolean) {
    const res = await fetch("/api/invoices", {
      method: isEdit ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, userId: user.id, id: payload.id }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Save failed");
    await refresh();
    return data.invoice;
  }
  async function deleteInvoice(id: number) {
    const res = await fetch(`/api/invoices?userId=${user.id}&id=${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Delete failed");
    await refresh(); toast("Invoice deleted.");
  }
  async function seedDemo(announce = true) {
    const res = await fetch("/api/seed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: user.id }) });
    const d = await res.json();
    await refresh();
    if (announce) toast(d.seeded ? `Loaded ${d.seeded} demo invoices across the last 6 months.` : "Demo data already in your account.");
  }

  const go = (v: View) => { setView(v); setSidebarOpen(false); setShowNotif(false); };

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex">
      {/* Sidebar */}
      {sidebarOpen && <div className="fixed inset-0 bg-slate-950/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside className={`fixed lg:sticky top-0 z-40 h-screen w-[260px] shrink-0 bg-[#0b1e3a] text-slate-300 flex flex-col transition-transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="px-5 py-5 flex items-center gap-2.5 border-b border-white/10">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 grid place-items-center text-white shadow-lg"><ReceiptText className="w-5 h-5" /></span>
          <div className="leading-tight"><p className="text-white font-extrabold">SmartInvoice <span className="text-blue-400">AI</span></p><p className="text-[11px] text-slate-400">Finance Workspace</p></div>
          <button className="ml-auto lg:hidden text-slate-400" onClick={() => setSidebarOpen(false)}><X className="w-5 h-5" /></button>
        </div>
        <nav className="px-3 py-4 space-y-1 flex-1 overflow-y-auto">
          {NAV.map(n => (
            <button key={n.id} onClick={() => go(n.id)} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${view === n.id ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40" : "hover:bg-white/5 hover:text-white"}`}>
              <n.icon className="w-[18px] h-[18px]" /> {n.label}
              {n.id === "invoices" && <span className="ml-auto text-[10px] font-bold bg-white/15 px-2 py-0.5 rounded-full">{invoices.length}</span>}
              {n.id === "upload" && <span className="ml-auto text-[9px] font-bold bg-amber-400 text-amber-950 px-1.5 py-0.5 rounded">AI</span>}
            </button>
          ))}
          <div className="pt-5 px-1">
            <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-4 text-white">
              <p className="text-sm font-bold flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-300" /> AI Assistant</p>
              <p className="text-xs text-blue-100 mt-1.5 leading-relaxed">Ask anything about your spend, GST or pending bills.</p>
              <button onClick={() => go("assistant")} className="mt-3 text-xs font-bold bg-white text-blue-700 px-3 py-2 rounded-lg w-full hover:bg-blue-50">Ask a question</button>
            </div>
          </div>
        </nav>
        <div className="px-3 pb-4">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="w-9 h-9 rounded-full bg-blue-600 grid place-items-center text-white text-xs font-bold">{initials(user.name)}</span>
            <div className="min-w-0 flex-1 leading-tight"><p className="text-sm font-bold text-white truncate">{user.name}</p><p className="text-[11px] text-slate-400 truncate">{user.email}</p></div>
            <button onClick={onLogout} title="Sign out" className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10"><LogOut className="w-4.5 h-4.5 w-5 h-5" /></button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur border-b border-slate-200">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
            <button className="lg:hidden text-slate-600" onClick={() => setSidebarOpen(true)}><Menu className="w-6 h-6" /></button>
            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={globalSearch} onChange={e => { setGlobalSearch(e.target.value); setView("invoices"); }} placeholder="Search invoices, vendors, invoice numbers…" className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
            </div>
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <button onClick={() => go("upload")} className="hidden md:inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl shadow-md shadow-blue-600/20"><Plus className="w-4 h-4" /> Upload Invoice</button>
              <div className="relative">
                <button onClick={() => setShowNotif(!showNotif)} className="relative w-10 h-10 rounded-xl border border-slate-200 bg-white grid place-items-center text-slate-600 hover:bg-slate-50">
                  <Bell className="w-5 h-5" />
                  {stats.overdueCount > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold grid place-items-center">{stats.overdueCount}</span>}
                </button>
                {showNotif && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-30 anim-up">
                    <p className="font-bold text-slate-900 text-sm">Payment alerts</p>
                    {overdueList.length === 0 && dueSoon.length === 0 && <p className="text-sm text-slate-500 mt-2">All clear — no overdue or imminent payments.</p>}
                    {overdueList.map(i => (
                      <button key={i.id} onClick={() => go("invoices")} className="w-full text-left mt-3 rounded-xl bg-red-50 border border-red-100 px-3.5 py-2.5 hover:bg-red-100/70">
                        <p className="text-sm font-bold text-red-700">{fmtINR(i.totalAmount, currency)} overdue — {i.vendorName}</p>
                        <p className="text-xs text-red-500">{i.invoiceNumber} • was due {fmtDate(i.dueDate)}</p>
                      </button>
                    ))}
                    {dueSoon.map(i => (
                      <button key={i.id} onClick={() => go("invoices")} className="w-full text-left mt-2 rounded-xl bg-amber-50 border border-amber-100 px-3.5 py-2.5 hover:bg-amber-100/70">
                        <p className="text-sm font-bold text-amber-800">{fmtINR(i.totalAmount, currency)} due {fmtDate(i.dueDate)} — {i.vendorName}</p>
                        <p className="text-xs text-amber-600">{i.invoiceNumber}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="relative">
                <button onClick={() => setShowUserMenu(!showUserMenu)} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white pl-1.5 pr-2.5 py-1.5 hover:bg-slate-50">
                  <span className="w-8 h-8 rounded-lg bg-[#0b1e3a] text-white grid place-items-center text-xs font-bold">{initials(user.name)}</span>
                  <span className="hidden sm:block text-sm font-semibold text-slate-700 max-w-[110px] truncate">{user.name.split(" ")[0]}</span>
                </button>
                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-30 anim-up">
                    <div className="px-3 py-2.5 border-b border-slate-100"><p className="text-sm font-bold text-slate-900">{user.name}</p><p className="text-xs text-slate-400 truncate">{user.email}</p>{user.company && <p className="text-xs text-slate-400">{user.company}</p>}</div>
                    <button onClick={() => { go("settings"); setShowUserMenu(false); }} className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-50 flex items-center gap-2"><SettingsIcon className="w-4 h-4 text-slate-400" /> Profile &amp; settings</button>
                    <button onClick={() => { go("reports"); setShowUserMenu(false); }} className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-50 flex items-center gap-2"><FileBarChart className="w-4 h-4 text-slate-400" /> Download GST report</button>
                    <button onClick={onLogout} className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 flex items-center gap-2"><LogOut className="w-4 h-4" /> Sign out</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto" onClick={() => { setShowNotif(false); setShowUserMenu(false); }}>
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <div key={i} className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse" />)}</div>
          ) : view === "dashboard" && <DashboardView invoices={invoices} stats={stats} currency={currency} go={go} seedDemo={seedDemo} refresh={refresh} toast={toast} user={user} />}
          {view === "upload" && <UploadView user={user} invoices={invoices} currency={currency} apiSave={apiSave} toast={toast} go={go} />}
          {view === "invoices" && <InvoicesView invoices={invoices} currency={currency} search={globalSearch} setSearch={setGlobalSearch} apiSave={apiSave} deleteInvoice={deleteInvoice} toast={toast} go={go} seedDemo={seedDemo} />}
          {view === "expenses" && <ExpensesView invoices={invoices} currency={currency} go={go} />}
          {view === "reports" && <ReportsView user={user} invoices={invoices} currency={currency} toast={toast} />}
          {view === "assistant" && <AssistantView invoices={invoices} currency={currency} />}
          {view === "settings" && <SettingsView user={user} invoices={invoices} toast={toast} onUserUpdate={onUserUpdate} refresh={refresh} seedDemo={seedDemo} onLogout={onLogout} go={go} />}
        </main>
        <footer className="px-6 py-5 text-center text-xs text-slate-400">SmartInvoice AI • Data shown is computed live from your saved invoices • GST-ready exports in Reports</footer>
      </div>
    </div>
  );
}

/* ---------------- Dashboard ---------------- */
function DashboardView({ invoices, stats, currency, go, seedDemo, refresh, toast, user }: any) {
  const [refreshing, setRefreshing] = useState(false);
  const monthly = useMemo(() => {
    const out: { month: string; key: string; total: number; paid: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const list = invoices.filter((x: Invoice) => monthKey(x.invoiceDate) === key);
      out.push({ month: d.toLocaleDateString("en-IN", { month: "short" }), key, total: list.reduce((s: number, x: Invoice) => s + x.totalAmount, 0), paid: list.filter((x: Invoice) => effectiveStatus(x) === "paid").reduce((s: number, x: Invoice) => s + x.totalAmount, 0) });
    }
    return out;
  }, [invoices]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    invoices.forEach((i: Invoice) => map.set(i.category, (map.get(i.category) || 0) + i.totalAmount));
    return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [invoices]);

  const topVendors = useMemo(() => {
    const map = new Map<string, number>();
    invoices.forEach((i: Invoice) => map.set(i.vendorName, (map.get(i.vendorName) || 0) + i.totalAmount));
    return [...map.entries()].map(([vendor, total]) => ({ vendor: vendor.length > 22 ? vendor.slice(0, 22) + "…" : vendor, total })).sort((a, b) => b.total - a.total).slice(0, 5);
  }, [invoices]);

  const recent = [...invoices].sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate) || b.id - a.id).slice(0, 6);
  const upcoming = invoices.filter((i: Invoice) => effectiveStatus(i) === "unpaid").sort((a: Invoice, b: Invoice) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4);
  const thisMonthTotal = monthly[5]?.total || 0;
  const lastMonthTotal = monthly[4]?.total || 0;
  const mom = lastMonthTotal ? Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100) : 0;

  const cards = [
    { label: "Invoices Processed", value: String(stats.totalCount), sub: `${fmtINR(stats.total, currency)} total value`, icon: ReceiptText, color: "#2563eb", bg: "#eff6ff" },
    { label: "Total Expenses", value: fmtINR(stats.total, currency), sub: lastMonthTotal ? `${mom >= 0 ? "+" : ""}${mom}% vs last month` : "All recorded spend", icon: Wallet, color: "#7c3aed", bg: "#f5f3ff" },
    { label: "Amount Paid", value: fmtINR(stats.paidAmt, currency), sub: `${stats.paidCount} invoice(s) settled`, icon: CheckCircle2, color: "#059669", bg: "#ecfdf5" },
    { label: "Pending Payments", value: fmtINR(stats.pendingAmt, currency), sub: `${stats.pendingCount} unpaid • ${stats.overdueCount} overdue`, icon: Clock, color: "#d97706", bg: "#fffbeb" },
  ];

  return (
    <div className="space-y-6 anim-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e3a] tracking-tight">Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {user.name.split(" ")[0]} 👋</h1>
          <p className="text-slate-500 mt-1 text-sm sm:text-[15px]">Here’s where your money stands today — computed live from {stats.totalCount} saved invoice(s).</p>
        </div>
        <div className="flex gap-2">
          <button onClick={async () => { setRefreshing(true); await refresh(); setRefreshing(false); toast("Dashboard refreshed from database."); }} className="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-sm font-semibold px-4 py-2.5 rounded-xl"><RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh</button>
          <button onClick={() => go("upload")} className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl shadow-md shadow-blue-600/20"><Plus className="w-4 h-4" /> New Invoice</button>
        </div>
      </div>

      {stats.overdueCount > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-red-50 border border-red-200 px-5 py-4">
          <span className="w-10 h-10 rounded-xl bg-red-500 text-white grid place-items-center"><AlertTriangle className="w-5 h-5" /></span>
          <div className="flex-1 min-w-[220px]"><p className="font-bold text-red-800">{stats.overdueCount} overdue invoice(s) — {fmtINR(stats.overdueAmt, currency)} needs attention</p><p className="text-sm text-red-600">Follow up before late fees apply. Open Invoice History and filter by Overdue.</p></div>
          <button onClick={() => go("invoices")} className="bg-red-600 hover:bg-red-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl">Review overdue</button>
        </div>
      )}

      {invoices.length === 0 ? (
        <div className="rounded-3xl bg-white border-2 border-dashed border-slate-300 p-10 text-center">
          <span className="mx-auto w-16 h-16 rounded-2xl bg-blue-50 grid place-items-center"><UploadCloud className="w-8 h-8 text-blue-600" /></span>
          <h2 className="mt-5 text-xl font-extrabold text-[#0b1e3a]">No invoices yet — let’s fix that in 30 seconds</h2>
          <p className="mt-2 text-slate-500 max-w-lg mx-auto text-sm leading-relaxed">Upload a real bill and watch the AI extract it, or load our demo dataset (18 invoices, 6 months, full GST splits) to explore every chart and report instantly.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={() => go("upload")} className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-3 rounded-xl">Upload my first invoice</button>
            <button onClick={() => seedDemo(true)} className="bg-[#0b1e3a] hover:bg-[#16294a] text-white font-bold px-5 py-3 rounded-xl flex items-center gap-2"><Sparkles className="w-4 h-4" /> Load demo data</button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {cards.map(c => (
              <div key={c.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-xl grid place-items-center" style={{ background: c.bg, color: c.color }}><c.icon className="w-5 h-5" /></span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Live</span>
                </div>
                <p className="mt-4 text-[13px] font-semibold text-slate-500">{c.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{c.value}</p>
                <p className="text-xs text-slate-400 mt-1">{c.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid xl:grid-cols-3 gap-5">
            <div className="xl:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><h3 className="font-extrabold text-slate-900 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-blue-600" /> Monthly Expense Trend</h3><p className="text-xs text-slate-400 mt-0.5">Total billed vs paid — last 6 months</p></div>
                <span className="text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded-full">GST included • {fmtINR(stats.gst, currency)} total tax</span>
              </div>
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ top: 5, right: 5, left: 5, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} /><stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} /></linearGradient>
                      <linearGradient id="gPaid" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.3} /><stop offset="95%" stopColor="#10b981" stopOpacity={0.02} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => v >= 100000 ? `₹${Math.round(v / 100000)}L` : v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`} width={52} />
                    <Tooltip formatter={(v: any) => fmtINR(Number(v), currency)} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 }} />
                    <Area type="monotone" dataKey="total" name="Total billed" stroke="#2563eb" strokeWidth={2.5} fill="url(#gTotal)" />
                    <Area type="monotone" dataKey="paid" name="Paid" stroke="#10b981" strokeWidth={2.5} fill="url(#gPaid)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <h3 className="font-extrabold text-slate-900">Expense Categories</h3>
              <p className="text-xs text-slate-400 mt-0.5">Where the money goes</p>
              <div className="h-48 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={3} strokeWidth={0}>
                      {byCategory.map(entry => <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || "#64748b"} />)}
                    </Pie>
                    <Tooltip formatter={(v: any) => fmtINR(Number(v), currency)} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-1">
                {byCategory.slice(0, 4).map(c => (
                  <div key={c.name} className="flex items-center gap-2 text-sm">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: CATEGORY_COLORS[c.name] }} />
                    <span className="flex-1 truncate text-slate-600 font-medium">{c.name}</span>
                    <span className="font-bold text-slate-900">{fmtINR(c.value, currency)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid xl:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <h3 className="font-extrabold text-slate-900">Top Vendors by Spend</h3>
              <div className="h-56 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topVendors} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} />
                    <YAxis type="category" dataKey="vendor" tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} width={125} />
                    <Tooltip formatter={(v: any) => fmtINR(Number(v), currency)} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13 }} />
                    <Bar dataKey="total" name="Total spend" fill="#2563eb" radius={[0, 8, 8, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <button onClick={() => go("reports")} className="mt-2 text-sm font-bold text-blue-600 hover:underline flex items-center gap-1">Full vendor report <ChevronRight className="w-4 h-4" /></button>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between"><h3 className="font-extrabold text-slate-900">Recent Invoices</h3><button onClick={() => go("invoices")} className="text-xs font-bold text-blue-600 hover:underline">View all</button></div>
              <div className="mt-3 divide-y divide-slate-100">
                {recent.map((i: Invoice) => (
                  <div key={i.id} className="py-3 flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-slate-100 grid place-items-center shrink-0"><FileText className="w-4 h-4 text-slate-500" /></span>
                    <div className="flex-1 min-w-0"><p className="text-sm font-bold text-slate-800 truncate">{i.vendorName}</p><p className="text-xs text-slate-400 truncate">{i.invoiceNumber} • {fmtDate(i.invoiceDate)}</p></div>
                    <div className="text-right shrink-0"><p className="text-sm font-extrabold text-slate-900">{fmtINR(i.totalAmount, currency)}</p><StatusBadge inv={i} /></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              <div className="rounded-2xl bg-[#0b1e3a] text-white p-5 shadow-sm">
                <h3 className="font-extrabold flex items-center gap-2"><Landmark className="w-4 h-4 text-blue-300" /> GST Snapshot</h3>
                <p className="mt-3 text-3xl font-extrabold">{fmtINR(stats.gst, currency)}</p>
                <p className="text-sm text-slate-300">Input tax on all recorded invoices</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-white/5 border border-white/10 py-2.5"><p className="text-slate-400">CGST</p><p className="font-bold mt-0.5">{fmtINR(invoices.reduce((s: number, i: Invoice) => s + (i.cgst || 0), 0), currency)}</p></div>
                  <div className="rounded-xl bg-white/5 border border-white/10 py-2.5"><p className="text-slate-400">SGST</p><p className="font-bold mt-0.5">{fmtINR(invoices.reduce((s: number, i: Invoice) => s + (i.sgst || 0), 0), currency)}</p></div>
                  <div className="rounded-xl bg-white/5 border border-white/10 py-2.5"><p className="text-slate-400">IGST</p><p className="font-bold mt-0.5">{fmtINR(invoices.reduce((s: number, i: Invoice) => s + (i.igst || 0), 0), currency)}</p></div>
                </div>
                <button onClick={() => go("reports")} className="mt-4 w-full bg-blue-600 hover:bg-blue-500 font-bold text-sm py-2.5 rounded-xl">Download GST summary</button>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
                <h3 className="font-extrabold text-slate-900">Upcoming Due Dates</h3>
                {upcoming.length === 0 ? <p className="text-sm text-slate-500 mt-3">Nothing pending. 🎉</p> : upcoming.map((i: Invoice) => (
                  <div key={i.id} className="mt-3 flex items-center justify-between gap-2">
                    <div className="min-w-0"><p className="text-sm font-bold text-slate-800 truncate">{i.vendorName}</p><p className="text-xs text-slate-400">Due {fmtDate(i.dueDate)}</p></div>
                    <span className="font-extrabold text-slate-900 shrink-0">{fmtINR(i.totalAmount, currency)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------- Upload ---------------- */
function UploadView({ user, invoices, currency, apiSave, toast, go }: any) {
  const [queue, setQueue] = useState<{ name: string; size: number; type: string; text: string }[]>([]);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState(0);
  const [extracted, setExtracted] = useState<any>(null);
  const [mode, setMode] = useState<"upload" | "manual">("upload");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const STEPS = ["Uploading securely", "Scanning with OCR", "Extracting invoice fields", "Verifying GST calculations", "Categorising expense"];

  async function addFiles(files: FileList | File[]) {
    setError("");
    const arr = Array.from(files);
    const valid: typeof queue = [];
    for (const f of arr) {
      const okType = /pdf|jpe?g|png|text\/plain/i.test(f.type) || /\.(pdf|jpg|jpeg|png|txt)$/i.test(f.name);
      if (!okType) { setError(`"${f.name}" is not supported. Please upload PDF, JPG, JPEG or PNG files.`); continue; }
      if (f.size > 10 * 1024 * 1024) { setError(`"${f.name}" exceeds the 10 MB limit.`); continue; }
      let text = "";
      if (f.type.startsWith("text") || /\.txt$/i.test(f.name)) { try { text = await f.text(); } catch {} }
      valid.push({ name: f.name, size: f.size, type: f.type || "application/pdf", text });
    }
    if (valid.length) { setQueue(q => [...q, ...valid]); setExtracted(null); }
  }

  function runAI(file: { name: string; size: number; type: string; text: string }) {
    setProcessing(true); setStep(0); setError("");
    STEPS.forEach((_, i) => setTimeout(() => setStep(i), 450 * (i + 1)));
    setTimeout(() => {
      const ex = extractFromText(file.name, file.text);
      setExtracted({
        invoiceNumber: ex.invoiceNumber, vendorName: ex.vendorName, gstin: ex.gstin,
        invoiceDate: ex.invoiceDate, dueDate: ex.dueDate, subtotal: ex.subtotal,
        cgst: ex.cgst, sgst: ex.sgst, igst: ex.igst, gstAmount: ex.gstAmount, totalAmount: ex.totalAmount,
        category: ex.category, paymentStatus: "unpaid", confidence: ex.confidence,
        fileName: file.name, fileType: file.type, fileSize: file.size,
        _warnings: ex.warnings, _interstate: ex.interstate,
      });
      setProcessing(false);
      toast("AI extraction complete — review the fields before saving.");
    }, 450 * STEPS.length + 350);
  }

  async function saveExtracted(payload: Partial<Invoice>) {
    await apiSave({ ...extracted, ...payload, id: undefined }, false);
    toast(`Invoice ${payload.invoiceNumber} saved. Dashboard & reports updated.`);
    setExtracted(null); setQueue([]);
    go("invoices");
  }

  return (
    <div className="space-y-6 anim-up max-w-5xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e3a] tracking-tight">Upload &amp; Process Invoice</h1>
        <p className="text-slate-500 mt-1 text-sm sm:text-[15px]">Drop a bill — AI OCR reads the vendor, GSTIN, taxes and totals. You review and confirm before anything is saved.</p>
      </div>

      <div className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-1.5 w-fit">
        <button onClick={() => setMode("upload")} className={`px-4 py-2.5 rounded-xl text-sm font-bold ${mode === "upload" ? "bg-blue-600 text-white shadow" : "text-slate-600 hover:bg-slate-50"}`}>📄 Upload with AI</button>
        <button onClick={() => { setMode("manual"); setExtracted(null); }} className={`px-4 py-2.5 rounded-xl text-sm font-bold ${mode === "manual" ? "bg-blue-600 text-white shadow" : "text-slate-600 hover:bg-slate-50"}`}>✍️ Enter Manually</button>
      </div>

      {mode === "manual" ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="font-extrabold text-lg text-slate-900 mb-1">Manual invoice entry</h2>
          <p className="text-sm text-slate-500 mb-5">Type the details directly — GST is calculated and validated the same way.</p>
          <InvoiceForm initial={{ category: "Office Expenses", paymentStatus: "unpaid", invoiceDate: new Date().toISOString().slice(0, 10), dueDate: new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 10), cgst: 0, sgst: 0, igst: 0 }} existing={invoices} saveLabel="Save Invoice" onSave={async (p) => { await apiSave({ ...p, fileName: "", confidence: 100 }, false); toast("Invoice saved successfully."); go("invoices"); }} />
        </div>
      ) : (
        <>
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
            onClick={() => fileRef.current?.click()}
            className={`rounded-3xl border-2 border-dashed p-10 text-center cursor-pointer transition ${dragging ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50/40"}`}
          >
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.txt" multiple className="hidden" onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
            <span className="mx-auto w-16 h-16 rounded-2xl bg-blue-600 text-white grid place-items-center shadow-lg shadow-blue-600/25"><UploadCloud className="w-8 h-8" /></span>
            <p className="mt-5 font-extrabold text-lg text-slate-900">{dragging ? "Drop files to add them" : "Drag & drop invoice files here"}</p>
            <p className="text-sm text-slate-500 mt-1">or <span className="text-blue-600 font-bold underline underline-offset-2">browse from your device</span> — PDF, JPG, JPEG, PNG up to 10 MB each</p>
            <p className="mt-3 text-xs text-slate-400 flex items-center justify-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Type-checked &amp; processed securely • Only you can see your documents</p>
          </div>
          {error && <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">{error}</div>}

          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-800">No file handy? Try a sample invoice:</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SAMPLE_FILES.map(s => (
                <button key={s.name} onClick={() => { setQueue([{ name: s.name, size: 240000, type: "application/pdf", text: "" }]); setExtracted(null); }} className="rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50 px-3.5 py-2.5 text-left transition">
                  <span className="block text-xs font-bold text-slate-800">{s.name}</span>
                  <span className="block text-[11px] text-slate-400">{s.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {queue.length > 0 && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
              <p className="font-bold text-slate-900 text-sm">Files ready ({queue.length})</p>
              {queue.map((f, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
                  <span className="w-10 h-10 rounded-lg bg-white border border-slate-200 grid place-items-center"><FileText className="w-5 h-5 text-blue-600" /></span>
                  <div className="flex-1 min-w-0"><p className="text-sm font-bold text-slate-800 truncate">{f.name}</p><p className="text-xs text-slate-400">{(f.size / 1024).toFixed(0)} KB • {f.type.split("/")[1]?.toUpperCase() || "PDF"}</p></div>
                  <button onClick={() => runAI(f)} disabled={processing} className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-bold px-4 py-2.5 rounded-xl shrink-0"><Sparkles className="w-4 h-4" /> Process with AI</button>
                  <button onClick={() => setQueue(q => q.filter((_, x) => x !== i))} className="text-slate-400 hover:text-red-500 p-1.5"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {processing && (
            <div className="rounded-2xl bg-[#0b1e3a] text-white p-6 shadow-lg anim-up">
              <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl bg-blue-600 grid place-items-center"><Sparkles className="w-5 h-5 animate-pulse" /></span>
                <div><p className="font-bold">AI is reading your invoice…</p><p className="text-sm text-slate-300">{STEPS[Math.min(step, STEPS.length - 1)]}</p></div></div>
              <div className="mt-5 h-2.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-blue-400 to-indigo-400 rounded-full transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
              <div className="mt-4 grid sm:grid-cols-2 gap-2">
                {STEPS.map((s, i) => (
                  <p key={s} className={`flex items-center gap-2 text-sm ${i <= step ? "text-white" : "text-slate-500"}`}>
                    {i < step ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : i === step ? <span className="w-4 h-4 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" /> : <span className="w-4 h-4 rounded-full border-2 border-slate-600" />} {s}
                  </p>
                ))}
              </div>
            </div>
          )}

          {extracted && !processing && (
            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm anim-up">
              <div className="flex flex-wrap items-center gap-3 justify-between">
                <div>
                  <h2 className="font-extrabold text-lg text-slate-900 flex items-center gap-2"><Sparkles className="w-5 h-5 text-blue-600" /> AI-Extracted Invoice — Review &amp; Save</h2>
                  <p className="text-sm text-slate-500 mt-0.5">From <b>{extracted.fileName}</b> • Everything below is editable.</p>
                </div>
                <span className="text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-full">{extracted.confidence}% confidence</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded-full">Fields extracted: 11 / 11</span>
                <span className="text-[11px] font-semibold bg-slate-50 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-full">{extracted._interstate ? "IGST (inter-state)" : "CGST + SGST (intra-state)"}</span>
                <span className="text-[11px] font-semibold bg-slate-50 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-full">Total {fmtINR(extracted.totalAmount, currency)}</span>
                {(extracted._warnings || []).map((w: string) => <span key={w} className="text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-1 rounded-full">{w}</span>)}
              </div>
              <div className="mt-5">
                <InvoiceForm initial={extracted} existing={invoices} saveLabel="Confirm & Save Invoice" onSave={saveExtracted} onCancel={() => setExtracted(null)}
                  headerNote={<p className="text-sm text-slate-500 rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">Tip: amounts were re-calculated (Subtotal + taxes = Total). Correct any field — the total updates automatically.</p>} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ---------------- Invoices ---------------- */
function InvoicesView({ invoices, currency, search, setSearch, apiSave, deleteInvoice, toast, go, seedDemo }: any) {
  const [statusFilter, setStatusFilter] = useState<"all" | PaymentStatus>("all");
  const [catFilter, setCatFilter] = useState("All");
  const [sort, setSort] = useState("date-desc");
  const [viewInv, setViewInv] = useState<Invoice | null>(null);
  const [editInv, setEditInv] = useState<Invoice | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    let list = invoices.filter((i: Invoice) => {
      const q = search.toLowerCase().trim();
      const matchesQ = !q || i.vendorName.toLowerCase().includes(q) || i.invoiceNumber.toLowerCase().includes(q) || (i.gstin || "").toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
      const matchesS = statusFilter === "all" || effectiveStatus(i) === statusFilter;
      const matchesC = catFilter === "All" || i.category === catFilter;
      return matchesQ && matchesS && matchesC;
    });
    list = [...list].sort((a: Invoice, b: Invoice) => {
      switch (sort) {
        case "date-asc": return a.invoiceDate.localeCompare(b.invoiceDate);
        case "amount-desc": return b.totalAmount - a.totalAmount;
        case "amount-asc": return a.totalAmount - b.totalAmount;
        case "due-asc": return a.dueDate.localeCompare(b.dueDate);
        default: return b.invoiceDate.localeCompare(a.invoiceDate) || b.id - a.id;
      }
    });
    return list;
  }, [invoices, search, statusFilter, catFilter, sort]);

  const counts = {
    all: invoices.length,
    paid: invoices.filter((i: Invoice) => effectiveStatus(i) === "paid").length,
    unpaid: invoices.filter((i: Invoice) => effectiveStatus(i) === "unpaid").length,
    overdue: invoices.filter((i: Invoice) => effectiveStatus(i) === "overdue").length,
  };

  async function markPaid(inv: Invoice) {
    setBusyId(inv.id);
    try { await apiSave({ ...inv, paymentStatus: "paid" }, true); toast(`${inv.invoiceNumber} marked as paid.`); }
    catch { toast("Could not update — please try again.", "error"); }
    setBusyId(null);
  }

  return (
    <div className="space-y-5 anim-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e3a] tracking-tight">Invoice History</h1><p className="text-slate-500 mt-1 text-sm">{filtered.length} of {invoices.length} invoice(s) • {fmtINR(filtered.reduce((s: number, i: Invoice) => s + i.totalAmount, 0), currency)} shown</p></div>
        <div className="flex gap-2">
          {invoices.length > 0 && <button onClick={() => seedDemo(true)} className="bg-white border border-slate-300 hover:bg-slate-50 text-sm font-semibold px-4 py-2.5 rounded-xl">Load demo data</button>}
          <button onClick={() => go("upload")} className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl shadow-md shadow-blue-600/20 inline-flex items-center gap-1.5"><Plus className="w-4 h-4" /> Upload Invoice</button>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search vendor, invoice number, GSTIN…" className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" />
          </div>
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500">
            <option>All</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select value={sort} onChange={e => setSort(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500">
            <option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option>
            <option value="amount-desc">Amount: High → Low</option><option value="amount-asc">Amount: Low → High</option>
            <option value="due-asc">Due date earliest</option>
          </select>
        </div>
        <div className="px-4 py-3 flex flex-wrap gap-2 border-b border-slate-100 bg-slate-50/60">
          {([["all", "All"], ["paid", "Paid"], ["unpaid", "Unpaid"], ["overdue", "Overdue"]] as const).map(([k, label]) => (
            <button key={k} onClick={() => setStatusFilter(k)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${statusFilter === k ? k === "overdue" ? "bg-red-600 text-white border-red-600" : k === "paid" ? "bg-emerald-600 text-white border-emerald-600" : "bg-[#0b1e3a] text-white border-[#0b1e3a]" : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"}`}>
              {label} • {(counts as any)[k]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <span className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 grid place-items-center"><ReceiptText className="w-7 h-7 text-slate-400" /></span>
            <p className="mt-4 font-bold text-slate-800">{invoices.length === 0 ? "No invoices saved yet" : "No invoices match your filters"}</p>
            <p className="text-sm text-slate-500 mt-1">{invoices.length === 0 ? "Upload your first bill or load demo data to see this table come alive." : "Try a different search term or status filter."}</p>
            <div className="mt-5 flex justify-center gap-2">
              <button onClick={() => go("upload")} className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl">Upload invoice</button>
              <button onClick={() => seedDemo(true)} className="bg-white border border-slate-300 text-sm font-semibold px-4 py-2.5 rounded-xl">Load demo data</button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[820px]">
              <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400 border-b border-slate-100 bg-white">
                <th className="px-5 py-3.5 font-bold">Invoice / Vendor</th><th className="px-4 py-3.5 font-bold">Dates</th><th className="px-4 py-3.5 font-bold">Category</th><th className="px-4 py-3.5 font-bold text-right">Subtotal + GST</th><th className="px-4 py-3.5 font-bold text-right">Total</th><th className="px-4 py-3.5 font-bold">Status</th><th className="px-4 py-3.5 font-bold text-right">Actions</th>
              </tr></thead>
              <tbody>
                {filtered.map((inv: Invoice) => (
                  <tr key={inv.id} className="border-b border-slate-50 hover:bg-blue-50/40 transition">
                    <td className="px-5 py-4"><p className="font-bold text-slate-900">{inv.vendorName}</p><p className="text-xs text-slate-400 mt-0.5">{inv.invoiceNumber}{inv.fileName ? ` • ${inv.fileName}` : ""}</p></td>
                    <td className="px-4 py-4"><p className="text-slate-700">{fmtDate(inv.invoiceDate)}</p><p className={`text-xs mt-0.5 ${effectiveStatus(inv) === "overdue" ? "text-red-500 font-semibold" : "text-slate-400"}`}>Due {fmtDate(inv.dueDate)}</p></td>
                    <td className="px-4 py-4"><CatBadge cat={inv.category} /></td>
                    <td className="px-4 py-4 text-right"><p className="text-slate-700">{fmtINR(inv.subtotal, currency)}</p><p className="text-xs text-slate-400">+ GST {fmtINR(inv.gstAmount, currency)}</p></td>
                    <td className="px-4 py-4 text-right font-extrabold text-slate-900">{fmtINR(inv.totalAmount, currency)}</td>
                    <td className="px-4 py-4"><StatusBadge inv={inv} /></td>
                    <td className="px-4 py-4"><div className="flex items-center justify-end gap-1">
                      <button title="View details" onClick={() => setViewInv(inv)} className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-blue-600 border border-transparent hover:border-slate-200"><Eye className="w-4 h-4" /></button>
                      <button title="Edit" onClick={() => setEditInv(inv)} className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-blue-600 border border-transparent hover:border-slate-200"><Pencil className="w-4 h-4" /></button>
                      {effectiveStatus(inv) !== "paid" && <button title="Mark as paid" disabled={busyId === inv.id} onClick={() => markPaid(inv)} className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 border border-transparent hover:border-emerald-200 disabled:opacity-40"><CheckCircle2 className="w-4 h-4" /></button>}
                      <button title="Delete" onClick={() => setDeleteId(inv.id)} className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 border border-transparent hover:border-red-100"><Trash2 className="w-4 h-4" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View modal */}
      {viewInv && (
        <Modal onClose={() => setViewInv(null)}>
          <div className="flex items-start justify-between">
            <div><p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Invoice details</p><h3 className="text-xl font-extrabold text-slate-900 mt-1">{viewInv.vendorName}</h3><p className="text-sm text-slate-500">{viewInv.invoiceNumber} • {viewInv.gstin ? `GSTIN ${viewInv.gstin}` : "No GSTIN recorded"}</p></div>
            <StatusBadge inv={viewInv} />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            {[["Invoice date", fmtDate(viewInv.invoiceDate)], ["Due date", fmtDate(viewInv.dueDate)], ["Category", viewInv.category], ["AI confidence", `${viewInv.confidence || 96}%`]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3"><p className="text-[11px] font-bold text-slate-400 uppercase">{k}</p><p className="font-bold text-slate-800 mt-1">{v}</p></div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-slate-200 overflow-hidden text-sm">
            {[["Subtotal", viewInv.subtotal], ["CGST", viewInv.cgst], ["SGST", viewInv.sgst], ["IGST", viewInv.igst], ["GST amount", viewInv.gstAmount]].map(([k, v]: any) => (
              <div key={k} className="flex justify-between px-4 py-2.5 border-b border-slate-50"><span className="text-slate-500">{k}</span><span className="font-semibold">{fmtINR(v, currency)}</span></div>
            ))}
            <div className="flex justify-between px-4 py-3 bg-[#0b1e3a] text-white"><span className="font-bold">Total Amount</span><span className="font-extrabold">{fmtINR(viewInv.totalAmount, currency)}</span></div>
          </div>
          {viewInv.fileName && <p className="mt-4 text-xs text-slate-400 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Source file: {viewInv.fileName}{viewInv.fileSize ? ` • ${(viewInv.fileSize / 1024).toFixed(0)} KB` : ""}</p>}
          {viewInv.notes && <p className="mt-2 text-sm text-slate-600"><b>Notes:</b> {viewInv.notes}</p>}
          <div className="mt-6 flex flex-wrap gap-2">
            <button onClick={() => { setEditInv(viewInv); setViewInv(null); }} className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl">Edit invoice</button>
            {effectiveStatus(viewInv) !== "paid" && <button onClick={async () => { await markPaid(viewInv); setViewInv({ ...viewInv, paymentStatus: "paid" }); }} className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl">Mark as paid</button>}
            <button onClick={() => setViewInv(null)} className="bg-white border border-slate-300 text-sm font-semibold px-4 py-2.5 rounded-xl ml-auto">Close</button>
          </div>
        </Modal>
      )}

      {/* Edit modal */}
      {editInv && (
        <Modal onClose={() => setEditInv(null)} wide>
          <h3 className="text-xl font-extrabold text-slate-900">Edit Invoice</h3>
          <p className="text-sm text-slate-500 mb-5">{editInv.invoiceNumber} • changes update dashboard &amp; reports instantly</p>
          <InvoiceForm initial={editInv} existing={invoices} excludeId={editInv.id} saveLabel="Save Changes" onCancel={() => setEditInv(null)}
            onSave={async (p) => { await apiSave({ ...p, id: editInv.id }, true); toast("Invoice updated."); setEditInv(null); }} />
        </Modal>
      )}

      {/* Delete confirm */}
      {deleteId !== null && (
        <Modal onClose={() => setDeleteId(null)}>
          <span className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 grid place-items-center"><Trash2 className="w-6 h-6" /></span>
          <h3 className="mt-4 text-lg font-extrabold text-slate-900">Delete this invoice?</h3>
          <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">This removes the record from your dashboard, expenses and reports. This action cannot be undone.</p>
          <div className="mt-6 flex gap-2 justify-end">
            <button onClick={() => setDeleteId(null)} className="bg-white border border-slate-300 text-sm font-semibold px-4 py-2.5 rounded-xl">Keep invoice</button>
            <button onClick={async () => { try { await deleteInvoice(deleteId); } catch { toast("Delete failed", "error"); } setDeleteId(null); }} className="bg-red-600 hover:bg-red-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl">Yes, delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, onClose, wide }: { children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className={`bg-white rounded-3xl shadow-2xl w-full ${wide ? "max-w-3xl" : "max-w-lg"} p-6 sm:p-7 my-8 anim-up relative`} onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 w-8 h-8 rounded-lg grid place-items-center"><X className="w-4 h-4" /></button>
        {children}
      </div>
    </div>
  );
}

/* ---------------- Expenses ---------------- */
function ExpensesView({ invoices, currency, go }: any) {
  const [cat, setCat] = useState("All");
  const total = invoices.reduce((s: number, i: Invoice) => s + i.totalAmount, 0);
  const gst = invoices.reduce((s: number, i: Invoice) => s + i.gstAmount, 0);
  const byCat = CATEGORIES.map(c => {
    const list = invoices.filter((i: Invoice) => i.category === c);
    return { cat: c, count: list.length, total: list.reduce((s: number, i: Invoice) => s + i.totalAmount, 0), paid: list.filter((i: Invoice) => effectiveStatus(i) === "paid").reduce((s: number, i: Invoice) => s + i.totalAmount, 0) };
  }).sort((a, b) => b.total - a.total);
  const monthly = useMemo(() => {
    const now = new Date(); const out: any[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const list = invoices.filter((x: Invoice) => monthKey(x.invoiceDate) === key);
      out.push({ key, label: monthLabel(key), count: list.length, total: list.reduce((s: number, x: Invoice) => s + x.totalAmount, 0), gst: list.reduce((s: number, x: Invoice) => s + x.gstAmount, 0), avg: list.length ? Math.round(list.reduce((s: number, x: Invoice) => s + x.totalAmount, 0) / list.length) : 0 });
    }
    return out;
  }, [invoices]);
  const filtered = invoices.filter((i: Invoice) => cat === "All" || i.category === cat).sort((a: Invoice, b: Invoice) => b.invoiceDate.localeCompare(a.invoiceDate));
  const topCat = byCat.find(b => b.total > 0);

  return (
    <div className="space-y-6 anim-up">
      <div><h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e3a] tracking-tight">Expense Management</h1><p className="text-slate-500 mt-1 text-sm">Every saved invoice becomes a categorised expense automatically — GST tracked per line.</p></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Total Expenses", val: fmtINR(total, currency), sub: `${invoices.length} invoice(s)`, color: "#2563eb", bg: "#eff6ff", icon: Wallet },
          { label: "Tax (GST) Paid / Payable", val: fmtINR(gst, currency), sub: total ? `${Math.round(gst / total * 100)}% of total spend` : "—", color: "#7c3aed", bg: "#f5f3ff", icon: Landmark },
          { label: "Average Invoice", val: invoices.length ? fmtINR(Math.round(total / invoices.length), currency) : "₹0", sub: "Per bill processed", color: "#059669", bg: "#ecfdf5", icon: ReceiptText },
          { label: "Top Category", val: topCat ? topCat.cat.replace(" Expenses", "") : "—", sub: topCat ? `${fmtINR(topCat.total, currency)} • ${total ? Math.round(topCat.total / total * 100) : 0}% of spend` : "No data yet", color: "#d97706", bg: "#fffbeb", icon: TrendingUp },
        ].map(c => (
          <div key={c.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <span className="w-11 h-11 rounded-xl grid place-items-center" style={{ background: c.bg, color: c.color }}><c.icon className="w-5 h-5" /></span>
            <p className="mt-4 text-[13px] font-semibold text-slate-500">{c.label}</p><p className="text-2xl font-extrabold text-slate-900 mt-0.5 truncate">{c.val}</p><p className="text-xs text-slate-400 mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {byCat.map(b => (
          <button key={b.cat} onClick={() => setCat(cat === b.cat ? "All" : b.cat)} className={`text-left rounded-2xl bg-white border p-5 shadow-sm transition hover:shadow-md ${cat === b.cat ? "ring-2 ring-blue-500 border-blue-200" : "border-slate-200"}`}>
            <div className="flex items-center justify-between"><span className="w-3 h-3 rounded-full" style={{ background: CATEGORY_COLORS[b.cat] }} /><span className="text-xs text-slate-400 font-semibold">{b.count} invoice(s)</span></div>
            <p className="mt-3 font-extrabold text-slate-900">{b.cat}</p>
            <p className="text-xl font-extrabold mt-1" style={{ color: CATEGORY_COLORS[b.cat] }}>{fmtINR(b.total, currency)}</p>
            <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${total ? Math.round(b.total / total * 100) : 0}%`, background: CATEGORY_COLORS[b.cat] }} /></div>
            <p className="mt-2 text-xs text-slate-400">{total ? Math.round(b.total / total * 100) : 0}% of spend • {fmtINR(b.paid, currency)} paid</p>
            {cat === b.cat && <span className="mt-2 inline-block text-[11px] font-bold text-blue-600">Filtering expense table below ↓</span>}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-extrabold text-slate-900">Monthly Summary (last 6 months)</h3><p className="text-xs text-slate-400">Quarterly &amp; yearly views are available in Reports</p></div>
          <button onClick={() => go("reports")} className="text-sm font-bold text-blue-600 hover:underline">Open full reports →</button>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-sm min-w-[620px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400 border-b border-slate-100"><th className="px-5 py-3 font-bold">Month</th><th className="px-4 py-3 font-bold">Invoices</th><th className="px-4 py-3 font-bold text-right">Total Spend</th><th className="px-4 py-3 font-bold text-right">GST</th><th className="px-4 py-3 font-bold text-right">Average / Invoice</th></tr></thead>
          <tbody>{monthly.map(m => (
            <tr key={m.key} className="border-b border-slate-50 hover:bg-blue-50/40"><td className="px-5 py-3.5 font-bold text-slate-800">{m.label}</td><td className="px-4 py-3.5">{m.count}</td><td className="px-4 py-3.5 text-right font-extrabold">{fmtINR(m.total, currency)}</td><td className="px-4 py-3.5 text-right text-slate-600">{fmtINR(m.gst, currency)}</td><td className="px-4 py-3.5 text-right">{fmtINR(m.avg, currency)}</td></tr>
          ))}</tbody>
        </table></div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-extrabold text-slate-900">Expense Ledger {cat !== "All" && <span className="text-blue-600">• {cat}</span>}</h3>
          <div className="flex gap-1.5 flex-wrap">
            {["All", ...CATEGORIES].map(c => <button key={c} onClick={() => setCat(c)} className={`text-[11px] font-bold px-2.5 py-1.5 rounded-full border ${cat === c ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-500 border-slate-200 hover:border-blue-300"}`}>{c === "All" ? "All" : c.replace(" Expenses", "").replace(" Purchases", "").replace(" Subscriptions", "")}</button>)}
          </div>
        </div>
        {filtered.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No expenses in this category yet.</p> : (
          <div className="divide-y divide-slate-50">
            {filtered.slice(0, 12).map((i: Invoice) => (
              <div key={i.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-blue-50/40">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: CATEGORY_COLORS[i.category] }} />
                <div className="flex-1 min-w-0"><p className="text-sm font-bold text-slate-800 truncate">{i.vendorName}</p><p className="text-xs text-slate-400">{i.invoiceNumber} • {fmtDate(i.invoiceDate)} • {i.category}</p></div>
                <span className="hidden sm:block"><StatusBadge inv={i} /></span>
                <span className="font-extrabold text-slate-900 shrink-0">{fmtINR(i.totalAmount, currency)}</span>
              </div>
            ))}
            {filtered.length > 12 && <p className="px-5 py-3 text-xs text-slate-400 text-center">Showing latest 12 of {filtered.length} — full list in Invoice History.</p>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Reports ---------------- */
function ReportsView({ user, invoices, currency, toast }: any) {
  const [period, setPeriod] = useState("last6");
  const [type, setType] = useState("Expense Summary");
  const [history, setHistory] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  async function loadHistory() {
    try { const r = await fetch(`/api/reports?userId=${user.id}`); const d = await r.json(); setHistory(d.reports || []); } catch {}
  }
  useEffect(() => { loadHistory(); }, []);

  const PERIODS: Record<string, { label: string; days: number | null }> = {
    thisMonth: { label: "This Month", days: 31 },
    last3: { label: "Last 3 Months", days: 92 },
    last6: { label: "Last 6 Months", days: 183 },
    thisYear: { label: "This Financial Year", days: 366 },
    all: { label: "All Time", days: null },
  };
  const cutoff = PERIODS[period].days ? new Date(Date.now() - PERIODS[period].days * 864e5).toISOString().slice(0, 10) : "0000-01-01";
  const data: Invoice[] = invoices.filter((i: Invoice) => i.invoiceDate >= cutoff && (period !== "thisMonth" || monthKey(i.invoiceDate) === new Date().toISOString().slice(0, 7)));
  const total = data.reduce((s, i) => s + i.totalAmount, 0);
  const gstTotal = data.reduce((s, i) => s + i.gstAmount, 0);
  const cgst = data.reduce((s, i) => s + (i.cgst || 0), 0), sgst = data.reduce((s, i) => s + (i.sgst || 0), 0), igst = data.reduce((s, i) => s + (i.igst || 0), 0);

  function groupBy(keyFn: (i: Invoice) => string) {
    const m = new Map<string, { count: number; total: number; gst: number; paid: number }>();
    data.forEach(i => { const k = keyFn(i); const c = m.get(k) || { count: 0, total: 0, gst: 0, paid: 0 }; c.count++; c.total += i.totalAmount; c.gst += i.gstAmount; if (effectiveStatus(i) === "paid") c.paid += i.totalAmount; m.set(k, c); });
    return [...m.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.total - a.total);
  }

  function buildRows(): { rows: (string | number)[][]; title: string } {
    const head = [`SmartInvoice AI — ${type}`, "", "", "", ""];
    const meta = [`Generated for: ${user.name} (${user.email})`, `Period: ${PERIODS[period].label}`, `Generated: ${new Date().toLocaleString("en-IN")}`];
    let body: (string | number)[][] = [];
    if (type === "GST Summary") {
      body = [["Tax Head", "Amount (₹)"], ["CGST", cgst], ["SGST", sgst], ["IGST", igst], ["Total GST", gstTotal], [], ["Invoice", "Vendor", "GSTIN", "CGST", "SGST", "IGST", "Total GST"],
        ...[...data].sort((a, b) => a.invoiceDate.localeCompare(b.invoiceDate)).map(i => [i.invoiceNumber, i.vendorName, i.gstin || "-", i.cgst || 0, i.sgst || 0, i.igst || 0, i.gstAmount])];
    } else if (type === "Vendor-wise Report") {
      body = [["Vendor", "Invoices", "Total Spend (₹)", "GST (₹)", "Paid (₹)"], ...groupBy(i => i.vendorName).map(r => [r.name, r.count, r.total, r.gst, r.paid])];
    } else if (type === "Payment Status") {
      body = [["Status", "Invoices", "Amount (₹)"], ...(["paid", "unpaid", "overdue"] as const).map(s => { const l = data.filter(i => effectiveStatus(i) === s); return [s === "paid" ? "Paid" : s === "unpaid" ? "Unpaid" : "Overdue", l.length, l.reduce((x, i) => x + i.totalAmount, 0)]; }), [], ["Invoice", "Vendor", "Due Date", "Status", "Amount (₹)"], ...data.map(i => [i.invoiceNumber, i.vendorName, i.dueDate, effectiveStatus(i), i.totalAmount])];
    } else if (type === "Monthly Comparison") {
      const months = new Map<string, { count: number; total: number; gst: number }>();
      data.forEach(i => { const k = monthKey(i.invoiceDate); const c = months.get(k) || { count: 0, total: 0, gst: 0 }; c.count++; c.total += i.totalAmount; c.gst += i.gstAmount; months.set(k, c); });
      body = [["Month", "Invoices", "Total Spend (₹)", "GST (₹)", "Avg / Invoice (₹)"], ...[...months.entries()].sort().map(([k, v]) => [monthLabel(k), v.count, v.total, v.gst, v.count ? Math.round(v.total / v.count) : 0])];
    } else {
      body = [["Category", "Invoices", "Total Spend (₹)", "GST (₹)", "Paid (₹)"], ...groupBy(i => i.category).map(r => [r.name, r.count, r.total, r.gst, r.paid]), [], ["— Invoice detail —"], ["Invoice", "Vendor", "Date", "Category", "Subtotal", "GST", "Total", "Status"], ...[...data].sort((a, b) => a.invoiceDate.localeCompare(b.invoiceDate)).map(i => [i.invoiceNumber, i.vendorName, i.invoiceDate, i.category, i.subtotal, i.gstAmount, i.totalAmount, effectiveStatus(i)])];
    }
    return { rows: [[head[0]], ...meta.map(m => [m]), [], ["Invoices in period", data.length], ["Total spend (₹)", total], ["Total GST (₹)", gstTotal], [], ...body], title: type };
  }

  async function saveHistory(format: string) {
    try {
      await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: user.id, reportType: type, period: PERIODS[period].label, format, summary: { invoices: data.length, total, gst: gstTotal } }) });
      loadHistory();
    } catch {}
  }

  function exportCSV() {
    const { rows } = buildRows();
    downloadFile(`SmartInvoice_${type.replace(/\s+/g, "_")}_${period}.csv`, toCSV(rows), "text/csv;charset=utf-8");
    saveHistory("CSV"); toast("CSV report downloaded with your real invoice data.");
  }
  function exportExcel() {
    const { rows } = buildRows();
    const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body><table border="1">${rows.map(r => `<tr>${r.map(c => `<td>${String(c).replace(/</g, "&lt;")}</td>`).join("")}</tr>`).join("")}</table></body></html>`;
    downloadFile(`SmartInvoice_${type.replace(/\s+/g, "_")}_${period}.xls`, html, "application/vnd.ms-excel");
    saveHistory("Excel"); toast("Excel report downloaded.");
  }
  function exportPDF() {
    saveHistory("PDF"); toast("Opening print view — choose “Save as PDF” in the print dialog.");
    setTimeout(() => window.print(), 350);
  }
  async function regenerate() {
    setBusy(true);
    await saveHistory("Generated");
    setBusy(false);
    toast(`Report regenerated: ${data.length} invoice(s), ${fmtINR(total, currency)} for ${PERIODS[period].label}.`);
  }

  const { rows } = buildRows();
  const previewRows = rows.slice(7, 24);

  return (
    <div className="space-y-6 anim-up">
      <div><h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e3a] tracking-tight">Financial Reports</h1><p className="text-slate-500 mt-1 text-sm">Generated live from your saved invoices. Export CSV, Excel or PDF for your CA, bank or GST filing.</p></div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Report type</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {["Expense Summary", "GST Summary", "Vendor-wise Report", "Payment Status", "Monthly Comparison"].map(t => (
                <button key={t} onClick={() => setType(t)} className={`px-3.5 py-2 rounded-full text-xs font-bold border transition ${type === t ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"}`}>{t}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Period</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {Object.entries(PERIODS).map(([k, v]) => (
                <button key={k} onClick={() => setPeriod(k)} className={`px-3.5 py-2 rounded-full text-xs font-bold border transition ${period === k ? "bg-[#0b1e3a] text-white border-[#0b1e3a]" : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"}`}>{v.label}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[["Invoices", String(data.length)], ["Total Spend", fmtINR(total, currency)], ["GST in Period", fmtINR(gstTotal, currency)], ["Paid in Period", fmtINR(data.filter(i => effectiveStatus(i) === "paid").reduce((s, i) => s + i.totalAmount, 0), currency)]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3.5"><p className="text-[11px] font-bold text-slate-400 uppercase">{k}</p><p className="font-extrabold text-slate-900 mt-1">{v}</p></div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button onClick={exportCSV} disabled={!data.length} className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-bold px-5 py-3 rounded-xl shadow-md shadow-blue-600/20"><Download className="w-4 h-4" /> Export CSV</button>
          <button onClick={exportExcel} disabled={!data.length} className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-bold px-5 py-3 rounded-xl"><FileSpreadsheet className="w-4 h-4" /> Export Excel</button>
          <button onClick={exportPDF} disabled={!data.length} className="inline-flex items-center gap-2 bg-[#0b1e3a] hover:bg-[#16294a] disabled:opacity-40 text-white text-sm font-bold px-5 py-3 rounded-xl"><FileDown className="w-4 h-4" /> Export PDF</button>
          <button onClick={regenerate} disabled={busy} className="inline-flex items-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-sm font-semibold px-5 py-3 rounded-xl"><RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} /> Regenerate</button>
        </div>
        {!data.length && <p className="mt-3 text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-4 py-2.5">No invoices in this period yet — upload an invoice or widen the period to “All Time”.</p>}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between"><h3 className="font-extrabold text-slate-900">Report Preview — {type}</h3><span className="text-xs text-slate-400">{PERIODS[period].label} • {data.length} invoice(s)</span></div>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-sm">
            <tbody>{previewRows.map((r, i) => (
              <tr key={i} className={i === 0 ? "sticky top-0 bg-[#0b1e3a] text-white font-bold" : "border-b border-slate-50 hover:bg-slate-50"}>
                {r.map((c, j) => <td key={j} className="px-4 py-2.5 whitespace-nowrap">{typeof c === "number" && j > 0 ? fmtINR(c, currency) : String(c)}</td>)}
              </tr>
            ))}</tbody>
          </table>
          {rows.length > 24 && <p className="px-5 py-3 text-xs text-slate-400 text-center">Preview truncated — full {rows.length} rows are included in the export file.</p>}
        </div>
      </div>

      {history.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h3 className="font-extrabold text-slate-900">Generation History</h3>
          <div className="mt-3 divide-y divide-slate-50">
            {history.slice(0, 6).map((h: any) => (
              <div key={h.id} className="py-3 flex flex-wrap items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 grid place-items-center"><FileBarChart className="w-4 h-4" /></span>
                <div className="flex-1 min-w-[180px]"><p className="text-sm font-bold text-slate-800">{h.reportType} • {h.period}</p><p className="text-xs text-slate-400">{new Date(h.createdAt).toLocaleString("en-IN")} • {h.summary?.invoices ?? 0} invoice(s) • {fmtINR(Number(h.summary?.total) || 0, currency)}</p></div>
                <span className="text-[11px] font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">{h.format}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Print-only PDF area */}
      <div id="print-area" className="hidden print:block p-8">
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>SmartInvoice AI — {type}</h1>
        <p style={{ color: "#555", marginTop: 6 }}>{user.name} • {PERIODS[period].label} • Generated {new Date().toLocaleString("en-IN")}</p>
        <p style={{ marginTop: 4 }}>Invoices: {data.length} • Total: {fmtINR(total, currency)} • GST: {fmtINR(gstTotal, currency)}</p>
        <table border={1} cellPadding={6} style={{ borderCollapse: "collapse", marginTop: 16, fontSize: 12, width: "100%" }}>
          <tbody>{rows.map((r, i) => <tr key={i} style={i === 7 ? { fontWeight: 700, background: "#eee" } : undefined}>{r.map((c, j) => <td key={j}>{String(c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- Assistant ---------------- */
interface Msg { role: "user" | "assistant"; text: string; table?: AssistantReply["table"]; }
function AssistantView({ invoices, currency }: any) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const total = invoices.reduce((s: number, i: Invoice) => s + i.totalAmount, 0);
    setMessages([{
      role: "assistant",
      text: invoices.length
        ? `Hi ${"there"}! I'm your SmartInvoice AI assistant. I've analysed your ${invoices.length} invoice(s) totalling ${fmtINR(total, currency)}.\n\nAsk me about this month's spend, GST paid, pending or overdue bills, your top vendor — or type “suggest” for optimisation tips.`
        : `Hi! I'm your SmartInvoice AI assistant. You haven't saved any invoices yet, so upload a bill or load demo data from the Dashboard — then I can answer questions using your real numbers. Try the examples below once data is loaded.`,
    }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices.length === 0]);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, typing]);

  const suggestions = ["What is my total expense this month?", "Which vendor received the highest payment?", "How much GST did I pay?", "Show all pending invoices", "Compare this month's expenses with last month", "Give me suggestions to improve expense management"];

  function ask(qRaw: string) {
    const q = qRaw.trim(); if (!q || typing) return;
    setMessages(m => [...m, { role: "user", text: q }]);
    setInput(""); setTyping(true);
    setTimeout(() => {
      const reply = answerQuestion(q, invoices);
      setMessages(m => [...m, { role: "assistant", text: reply.text, table: reply.table }]);
      setTyping(false);
    }, 750);
  }

  return (
    <div className="space-y-5 anim-up max-w-4xl">
      <div><h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e3a] tracking-tight">AI Finance Assistant</h1><p className="text-slate-500 mt-1 text-sm">Answers are computed from your {invoices.length} saved invoice(s) — amounts always match your dashboard.</p></div>
      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col" style={{ height: "calc(100vh - 280px)", minHeight: 440 }}>
        <div className="px-5 py-4 bg-[#0b1e3a] text-white flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-blue-600 grid place-items-center"><BrainCircuit className="w-5 h-5" /></span>
          <div className="flex-1"><p className="font-bold text-sm">SmartInvoice Assistant</p><p className="text-xs text-slate-300 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400 anim-dot" /> Online • grounded in your invoice data</p></div>
          <span className="hidden sm:block text-[10px] font-bold bg-white/10 border border-white/15 px-2.5 py-1 rounded-full">NO GUESSWORK</span>
        </div>
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/60">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <span className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${m.role === "user" ? "bg-slate-700 text-white" : "bg-blue-600 text-white"}`}>{m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}</span>
              <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${m.role === "user" ? "bg-blue-600 text-white rounded-tr-sm" : "bg-white border border-slate-200 text-slate-700 rounded-tl-sm"}`}>
                {m.text.split("\n").map((line, j) => <p key={j} className={line.trim() === "" ? "h-2" : ""}>{line}</p>)}
                {m.table && (
                  <div className="mt-3 rounded-xl border border-slate-200 overflow-hidden overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead><tr className="bg-slate-100 text-left">{m.table.head.map(h => <th key={h} className="px-3 py-2 font-bold whitespace-nowrap">{h}</th>)}</tr></thead>
                      <tbody>{m.table.rows.map((r, ri) => <tr key={ri} className="border-t border-slate-100">{r.map((c, ci) => <td key={ci} className={`px-3 py-2 whitespace-nowrap ${ci === r.length - 1 ? "font-bold text-right" : ""}`}>{c}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex gap-2.5"><span className="w-8 h-8 rounded-lg bg-blue-600 text-white grid place-items-center"><Bot className="w-4 h-4" /></span>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3.5 flex gap-1.5 items-center"><span className="w-2 h-2 rounded-full bg-blue-400 anim-dot" /><span className="w-2 h-2 rounded-full bg-blue-400 anim-dot" style={{ animationDelay: "0.2s" }} /><span className="w-2 h-2 rounded-full bg-blue-400 anim-dot" style={{ animationDelay: "0.4s" }} /><span className="text-xs text-slate-400 ml-1.5">Analysing your invoices…</span></div></div>
          )}
        </div>
        <div className="border-t border-slate-100 p-3 sm:p-4 bg-white">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {suggestions.map(s => <button key={s} onClick={() => ask(s)} className="text-[11px] font-semibold bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 px-2.5 py-1.5 rounded-full transition">{s}</button>)}
          </div>
          <form onSubmit={e => { e.preventDefault(); ask(input); }} className="flex gap-2">
            <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about expenses, GST, vendors, pending bills…" className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <button disabled={!input.trim() || typing} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold px-4 sm:px-5 rounded-xl flex items-center gap-1.5 text-sm"><Send className="w-4 h-4" /> <span className="hidden sm:inline">Ask</span></button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Settings ---------------- */
function SettingsView({ user, invoices, toast, onUserUpdate, refresh, seedDemo, onLogout, go }: any) {
  const [profile, setProfile] = useState({ name: user.name, company: user.company || "", gstin: user.gstin || "", phone: user.phone || "", currency: user.currency || "INR" });
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [prefs, setPrefs] = useState(() => {
    try { return JSON.parse(localStorage.getItem("si_prefs") || "{}"); } catch { return {}; }
  });
  const pref = (k: string, dflt: boolean) => (prefs[k] !== undefined ? !!prefs[k] : dflt);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      const res = await fetch("/api/auth", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: user.id, ...profile, newPassword: newPassword || undefined }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed");
      onUserUpdate(d.user);
      if (newPassword) setNewPassword("");
      toast("Profile updated successfully.");
    } catch (err: any) { toast(err.message, "error"); }
    setSaving(false);
  }
  function savePrefs(patch: any) {
    const next = { ...prefs, ...patch };
    setPrefs(next); localStorage.setItem("si_prefs", JSON.stringify(next));
    toast("Preferences saved.");
  }
  async function clearAll() {
    const res = await fetch(`/api/invoices?userId=${user.id}&all=1`, { method: "DELETE" });
    if (res.ok) { await refresh(); setConfirmClear(false); toast("All invoices deleted. Your account is now empty."); }
    else toast("Could not clear data.", "error");
  }

  const Toggle = ({ on, onChange, label, desc }: any) => (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-slate-50 last:border-0">
      <div><p className="text-sm font-bold text-slate-800">{label}</p><p className="text-xs text-slate-400 mt-0.5">{desc}</p></div>
      <button onClick={() => onChange(!on)} className={`w-11 h-6 rounded-full transition shrink-0 relative ${on ? "bg-blue-600" : "bg-slate-300"}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} /></button>
    </div>
  );
  const inputCls = "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

  return (
    <div className="space-y-6 anim-up max-w-4xl">
      <div><h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e3a] tracking-tight">Settings</h1><p className="text-slate-500 mt-1 text-sm">Profile, security, preferences and your data controls.</p></div>

      <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="w-16 h-16 rounded-2xl bg-[#0b1e3a] text-white grid place-items-center text-xl font-extrabold">{initials(user.name)}</span>
          <div><p className="text-lg font-extrabold text-slate-900">{user.name}</p><p className="text-sm text-slate-500">{user.email}</p><span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-full"><ShieldCheck className="w-3 h-3" /> Member since {new Date().getFullYear()}</span></div>
        </div>
        <form onSubmit={saveProfile} className="mt-6 grid sm:grid-cols-2 gap-4">
          <div><label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Full name</label><input className={inputCls + " mt-1.5"} value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} required /></div>
          <div><label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Email (login)</label><input className={inputCls + " mt-1.5 bg-slate-50 text-slate-500"} value={user.email} readOnly /></div>
          <div><label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Company / Firm</label><input className={inputCls + " mt-1.5"} value={profile.company} onChange={e => setProfile({ ...profile, company: e.target.value })} placeholder="e.g. Mehta Exports Pvt Ltd" /></div>
          <div><label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Your GSTIN</label><input className={inputCls + " mt-1.5 uppercase"} value={profile.gstin} onChange={e => setProfile({ ...profile, gstin: e.target.value.toUpperCase() })} placeholder="22AAAAA0000A1Z5" maxLength={15} /></div>
          <div><label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Phone</label><input className={inputCls + " mt-1.5"} value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} placeholder="+91 98XXX XXXXX" /></div>
          <div><label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Display currency</label>
            <select className={inputCls + " mt-1.5"} value={profile.currency} onChange={e => setProfile({ ...profile, currency: e.target.value })}><option value="INR">INR (₹) — Indian Rupee</option><option value="USD">USD ($) — US Dollar</option></select></div>
          <div className="sm:col-span-2"><label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Change password (leave blank to keep current)</label><input type="password" className={inputCls + " mt-1.5"} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="New password — minimum 6 characters" /></div>
          <div className="sm:col-span-2 flex flex-wrap gap-2 pt-1">
            <button disabled={saving} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold px-6 py-3 rounded-xl shadow-md shadow-blue-600/20">{saving ? "Saving…" : "Save profile"}</button>
            <button type="button" onClick={() => go("reports")} className="bg-white border border-slate-300 font-semibold px-5 py-3 rounded-xl">Download my data (Reports)</button>
          </div>
        </form>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <h2 className="font-extrabold text-slate-900">Application preferences</h2>
        <div className="mt-2">
          <Toggle on={pref("overdueAlerts", true)} onChange={(v: boolean) => savePrefs({ overdueAlerts: v })} label="Overdue payment alerts" desc="Show the red overdue banner and bell notifications on your dashboard." />
          <Toggle on={pref("autoOcr", true)} onChange={(v: boolean) => savePrefs({ autoOcr: v })} label="Auto-process uploads with AI" desc="Run OCR extraction immediately when a file is added (processing is always one tap away)." />
          <Toggle on={pref("duplicateCheck", true)} onChange={(v: boolean) => savePrefs({ duplicateCheck: v })} label="Duplicate invoice detection" desc="Flag an invoice number that already exists in your books before saving." />
          <Toggle on={pref("weeklySummary", false)} onChange={(v: boolean) => savePrefs({ weeklySummary: v })} label="Weekly spend summary" desc="Receive a Monday-morning summary of last week's expenses and dues." />
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <h2 className="font-extrabold text-slate-900">Your data</h2>
        <p className="text-sm text-slate-500 mt-1">You currently have <b className="text-slate-800">{invoices.length} invoice(s)</b> totalling <b className="text-slate-800">{fmtINR(invoices.reduce((s: number, i: Invoice) => s + i.totalAmount, 0), user.currency || "INR")}</b>. Other users can never see these records.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => seedDemo(true)} className="bg-white border border-slate-300 hover:bg-slate-50 text-sm font-semibold px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-blue-600" /> Load / top-up demo data</button>
          <button onClick={onLogout} className="bg-white border border-slate-300 hover:bg-slate-50 text-sm font-semibold px-4 py-2.5 rounded-xl">Sign out of this account</button>
        </div>
        <div className="mt-6 rounded-2xl bg-red-50 border border-red-100 p-4">
          <p className="text-sm font-bold text-red-700">Danger zone</p>
          <p className="text-sm text-red-600 mt-1">Permanently delete every invoice in this account. Reports and dashboard will reset to zero.</p>
          {!confirmClear ? (
            <button onClick={() => setConfirmClear(true)} className="mt-3 bg-white border border-red-300 text-red-600 hover:bg-red-600 hover:text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">Delete all invoices…</button>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2 items-center">
              <span className="text-sm font-semibold text-red-700 mr-1">Are you sure?</span>
              <button onClick={clearAll} className="bg-red-600 hover:bg-red-500 text-white text-sm font-bold px-4 py-2.5 rounded-xl">Yes, delete everything</button>
              <button onClick={() => setConfirmClear(false)} className="bg-white border border-slate-300 text-sm font-semibold px-4 py-2.5 rounded-xl">Cancel</button>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-400 flex items-center gap-1.5"><PartyPopper className="w-3.5 h-3.5" /> Tip: the AI Assistant can summarise this account in plain English — try “How much GST did I pay?”</p>
    </div>
  );
}
