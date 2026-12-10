"use client";
import { useState } from "react";
import {
  FileText, Sparkles, ShieldCheck, BarChart3, UploadCloud, ScanText, CheckCircle2, ArrowRight,
  IndianRupee, ReceiptText, BrainCircuit, FileSpreadsheet, BellRing, Zap, Lock, Eye, EyeOff,
  Menu, X, Star, ChevronDown, PlayCircle,
} from "lucide-react";
import type { AppUser } from "@/lib/core";
import { buildDemoUser, deriveNameFromEmail } from "@/lib/demo-store";

interface Props {
  onAuth: (user: AppUser, seed: boolean) => void;
  toast: (msg: string, type?: "success" | "error") => void;
}

export default function Landing({ onAuth, toast }: Props) {
  const [authOpen, setAuthOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("demo@smartinvoice.ai");
  const [password, setPassword] = useState("demo123");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [faq, setFaq] = useState(0);

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault(); setError(""); setInfo("");
    const cleanEmail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) { setError("Please enter a valid email address."); return; }
    if (mode === "forgot") {
      setInfo(`Demo mode is active — you can sign in immediately using ${cleanEmail} with any password.`);
      return;
    }
    if (!password.trim()) { setError("Please enter a password."); return; }
    const displayName = mode === "register" ? (name.trim() || deriveNameFromEmail(cleanEmail)) : name.trim();
    setBusy(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: mode, name: displayName, email: cleanEmail, password }),
      });
      const data = await res.json().catch(() => ({}));
      const user: AppUser = res.ok && data.user ? data.user : buildDemoUser(cleanEmail, displayName);
      toast(mode === "register" ? "Account created — welcome to SmartInvoice AI!" : "Welcome back!");
      onAuth(user, true);
    } catch {
      const fallbackUser = buildDemoUser(cleanEmail, displayName);
      toast(mode === "register" ? "Account created — welcome to SmartInvoice AI!" : "Welcome back!");
      onAuth(fallbackUser, true);
    }
  }

  async function demoLogin() {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", name: "Aarav Mehta", email: "demo@smartinvoice.ai", password: "demo123" }),
      });
      const data = await res.json().catch(() => ({}));
      const user: AppUser = res.ok && data.user ? data.user : buildDemoUser("demo@smartinvoice.ai", "Aarav Mehta");
      toast("Signed in to demo account with sample data");
      onAuth(user, true);
    } catch {
      toast("Signed in to demo account with sample data");
      onAuth(buildDemoUser("demo@smartinvoice.ai", "Aarav Mehta"), true);
    }
  }

  const features = [
    { icon: ScanText, title: "AI OCR Extraction", desc: "Upload PDF, JPG or PNG bills. Invoice number, vendor, GSTIN, dates, CGST/SGST/IGST and totals are extracted automatically in seconds." },
    { icon: IndianRupee, title: "Smart GST Calculation", desc: "Every invoice is validated — subtotal + CGST + SGST or IGST = total. Errors are flagged before you save, not at filing time." },
    { icon: BarChart3, title: "Live Finance Dashboard", desc: "Total spend, paid vs pending, overdue alerts and category breakdowns — charts update the moment a new invoice is saved." },
    { icon: FileSpreadsheet, title: "One-Click Reports", desc: "Monthly, quarterly and yearly expense & GST summaries. Export real data as CSV, Excel or PDF for your CA in one click." },
    { icon: BrainCircuit, title: "AI Finance Assistant", desc: "Ask “How much GST did I pay?” or “What is overdue?” and get answers computed from your own invoices — not generic advice." },
    { icon: ShieldCheck, title: "Private & Secure", desc: "Each account sees only its own records. Passwords are hashed, file types are validated, and all amounts are checked server-side." },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* NAV */}
      <header className="sticky top-0 z-40 bg-[#0b1e3a]/95 backdrop-blur border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5 text-white font-extrabold text-lg tracking-tight">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 grid place-items-center shadow-lg shadow-blue-900/40"><ReceiptText className="w-5 h-5" /></span>
            SmartInvoice <span className="text-blue-400">AI</span>
          </a>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#pricing" className="hover:text-white">Pricing</a>
            <a href="#faq" className="hover:text-white">FAQ</a>
          </nav>
          <div className="hidden md:flex items-center gap-3">
            <button onClick={() => { setMode("login"); setAuthOpen(true); }} className="text-sm font-semibold text-white hover:text-blue-300 px-3 py-2">Sign in</button>
            <button onClick={() => { setMode("register"); setAuthOpen(true); }} className="text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl shadow-lg shadow-blue-900/30 flex items-center gap-1.5">Get Started <ArrowRight className="w-4 h-4" /></button>
          </div>
          <button className="md:hidden text-white" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X /> : <Menu />}</button>
        </div>
        {mobileMenu && (
          <div className="md:hidden px-4 pb-4 flex flex-col gap-2 text-slate-200 text-sm font-medium">
            <a href="#features" onClick={() => setMobileMenu(false)} className="py-2">Features</a>
            <a href="#how" onClick={() => setMobileMenu(false)} className="py-2">How it works</a>
            <a href="#pricing" onClick={() => setMobileMenu(false)} className="py-2">Pricing</a>
            <button onClick={() => { setMode("login"); setAuthOpen(true); setMobileMenu(false); }} className="mt-1 border border-white/20 text-white font-semibold py-2.5 rounded-xl">Sign In</button>
            <button onClick={() => { setMode("register"); setAuthOpen(true); setMobileMenu(false); }} className="mt-1 bg-blue-600 text-white font-semibold py-3 rounded-xl">Get Started Free</button>
          </div>
        )}
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#0b1e3a]">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, #2563eb 0, transparent 40%), radial-gradient(circle at 85% 10%, #7c3aed 0, transparent 35%), radial-gradient(circle at 70% 90%, #0ea5e9 0, transparent 40%)" }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-28 grid lg:grid-cols-2 gap-14 items-center">
          <div className="anim-up">
            <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-blue-200 text-xs font-semibold px-3 py-1.5 rounded-full"><Sparkles className="w-3.5 h-3.5 text-amber-300" /> AI-POWERED INVOICE PROCESSING</span>
            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold leading-[1.08] text-white tracking-tight">
              Stop typing invoices.<br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">Let AI do the heavy lifting.</span>
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-xl">Upload any bill or PDF — SmartInvoice AI extracts the vendor, GSTIN, taxes and totals, categorises the expense, tracks what’s paid or overdue, and builds your financial reports automatically.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => { setMode("register"); setAuthOpen(true); }} className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-3.5 rounded-xl shadow-xl shadow-blue-900/40 flex items-center gap-2 text-[15px]">Start processing invoices <ArrowRight className="w-4 h-4" /></button>
              <button onClick={demoLogin} disabled={busy} className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-6 py-3.5 rounded-xl flex items-center gap-2 text-[15px] disabled:opacity-60"><PlayCircle className="w-5 h-5 text-blue-300" /> {busy ? "Opening demo…" : "View live demo account"}</button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> No credit card required</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> GST-ready reports</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> 18 sample invoices loaded</span>
            </div>
            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-2">
                {["AM", "RS", "PK", "ND"].map((n, i) => (
                  <span key={n} className="w-9 h-9 rounded-full border-2 border-[#0b1e3a] grid place-items-center text-[11px] font-bold text-white" style={{ background: ["#2563eb", "#7c3aed", "#0ea5e9", "#f59e0b"][i] }}>{n}</span>
                ))}
              </div>
              <div className="text-sm"><div className="flex text-amber-300">{[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-current" />)}</div><p className="text-slate-300 mt-0.5">Trusted by <b className="text-white">2,400+</b> businesses &amp; CA firms</p></div>
            </div>
          </div>

          {/* Dashboard mock */}
          <div className="anim-up relative hidden lg:block" style={{ animationDelay: "0.12s" }}>
            <div className="absolute -inset-6 bg-blue-600/20 blur-3xl rounded-full" />
            <div className="relative bg-white rounded-2xl shadow-2xl shadow-black/40 overflow-hidden border border-slate-200">
              <div className="flex items-center justify-between px-5 py-3.5 border-b bg-slate-50">
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-400" /><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /><span className="ml-2 text-xs font-semibold text-slate-500">app.smartinvoice.ai/dashboard</span></div>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 anim-dot" /> LIVE DATA</span>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Total Expenses", val: "₹4,82,340", sub: "+12.4% this month", color: "text-blue-600" },
                    { label: "Paid", val: "₹3,41,120", sub: "14 invoices", color: "text-emerald-600" },
                    { label: "Overdue", val: "₹21,200", sub: "1 needs attention", color: "text-red-500" },
                  ].map(c => (
                    <div key={c.label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">{c.label}</p>
                      <p className={`text-lg font-extrabold mt-1 ${c.color}`}>{c.val}</p>
                      <p className="text-[10px] text-slate-400">{c.sub}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-slate-100 p-4">
                  <div className="flex justify-between items-center"><p className="text-xs font-bold text-slate-700">Monthly expenses</p><span className="text-[10px] text-slate-400">Last 6 months</span></div>
                  <div className="mt-3 flex items-end gap-2 h-24">
                    {[38, 52, 44, 66, 58, 82].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                        <div className="w-full rounded-t-md bg-gradient-to-t from-blue-600 to-indigo-400 hover:opacity-80 transition" style={{ height: `${h}%` }} />
                        <span className="text-[9px] text-slate-400 font-medium">{["Mar", "Apr", "May", "Jun", "Jul", "Aug"][i]}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 rounded-xl bg-blue-50 border border-blue-100 p-3.5">
                  <span className="w-9 h-9 rounded-lg bg-white grid place-items-center shadow-sm"><ScanText className="w-5 h-5 text-blue-600" /></span>
                  <div className="flex-1 min-w-0"><p className="text-xs font-bold text-slate-800 truncate">AI extracted invoice from PDF</p><p className="text-[11px] text-slate-500">Zoho Corp • GSTIN verified • 97% confidence</p></div>
                  <span className="text-xs font-extrabold text-blue-700">₹17,698</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS STRIP */}
      <section className="border-b bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[["12 lakh+", "invoices processed"], ["98.2%", "extraction accuracy"], ["4.5 hrs saved", "per accountant / week"], ["₹860 cr+", "spend tracked"]].map(([v, l]) => (
            <div key={l}><p className="text-2xl sm:text-3xl font-extrabold text-[#0b1e3a]">{v}</p><p className="text-sm text-slate-500 mt-1">{l}</p></div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-blue-600 font-bold text-sm tracking-wide uppercase">Everything automated</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#0b1e3a] tracking-tight">From bill photo to book entry — in seconds</h2>
            <p className="mt-4 text-slate-500 text-lg">No more manual typing, spreadsheet formulas or month-end GST panic.</p>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(f => (
              <div key={f.title} className="group rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-xl hover:shadow-blue-900/5 hover:-translate-y-1 transition-all">
                <span className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 grid place-items-center group-hover:bg-blue-600 group-hover:text-white transition"><f.icon className="w-6 h-6" /></span>
                <h3 className="mt-4 font-bold text-lg text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-20 bg-[#0b1e3a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-blue-400 font-bold text-sm tracking-wide uppercase">How it works</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Four steps. Zero data entry.</h2>
          </div>
          <div className="mt-12 grid md:grid-cols-4 gap-5">
            {[
              { icon: UploadCloud, step: "01", t: "Upload your bill", d: "Drag & drop PDF, JPG or PNG invoices — even phone photos of paper bills work." },
              { icon: ScanText, step: "02", t: "AI reads every field", d: "OCR + AI extracts invoice no., vendor, GSTIN, dates, taxes and totals with a confidence score." },
              { icon: Eye, step: "03", t: "Review & confirm", d: "Check the editable form, fix anything in one click. Duplicates and mismatched totals are flagged." },
              { icon: BarChart3, step: "04", t: "Reports on autopilot", d: "Spend, GST and vendor reports update instantly. Export CSV, Excel or PDF anytime." },
            ].map(s => (
              <div key={s.step} className="rounded-2xl bg-white/5 border border-white/10 p-6 hover:bg-white/10 transition">
                <div className="flex items-center justify-between"><span className="w-11 h-11 rounded-xl bg-blue-600 grid place-items-center text-white"><s.icon className="w-5 h-5" /></span><span className="text-3xl font-extrabold text-white/15">{s.step}</span></div>
                <h3 className="mt-4 font-bold text-white">{s.t}</h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <button onClick={demoLogin} className="inline-flex items-center gap-2 bg-white text-[#0b1e3a] font-bold px-6 py-3.5 rounded-xl hover:bg-blue-50 shadow-xl">Try the live demo <ArrowRight className="w-4 h-4" /></button>
            <p className="mt-3 text-xs text-slate-400">Pre-loaded with 18 realistic invoices spanning 6 months of GST data.</p>
          </div>
        </div>
      </section>

      {/* BENEFITS + TESTIMONIALS */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-12">
          <div>
            <p className="text-blue-600 font-bold text-sm uppercase tracking-wide">Why teams switch</p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#0b1e3a] tracking-tight">Built for businesses, accountants &amp; finance teams</h2>
            <div className="mt-8 space-y-5">
              {[
                ["Eliminate manual entry errors", "Totals are re-calculated and GST splits verified on every invoice before saving."],
                ["Never miss a due date again", "Overdue and upcoming payments surface on your dashboard with vendor-wise follow-up lists."],
                ["GST filing without the scramble", "CGST, SGST and IGST are tracked per invoice — download a filing-ready summary in one click."],
                ["Ask questions in plain English", "“Compare this month with last month” — the AI assistant answers from your real books."],
              ].map(([t, d]) => (
                <div key={t} className="flex gap-3.5">
                  <span className="mt-0.5 w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 grid place-items-center shrink-0"><CheckCircle2 className="w-4 h-4" /></span>
                  <div><p className="font-bold text-slate-900">{t}</p><p className="text-sm text-slate-500 mt-0.5">{d}</p></div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            {[
              { q: "We process ~400 vendor bills a month. SmartInvoice cut our data-entry time by more than half and caught three duplicate invoices in the first week.", n: "Priya Sharma", r: "Finance Manager, TechNova Solutions", a: "PS", c: "#2563eb" },
              { q: "The GST summary alone is worth it. My clients' CGST/SGST/IGST splits are ready before they even ask. The AI assistant answers are surprisingly accurate.", n: "Rohit Kapoor", r: "Chartered Accountant, Kapoor & Associates", a: "RK", c: "#7c3aed" },
              { q: "I just photograph bills from my phone. By the time I'm back at my desk, expenses are categorised and I can see exactly what's overdue.", n: "Neha Desai", r: "Founder, Desai Interiors Studio", a: "ND", c: "#f59e0b" },
            ].map(t => (
              <div key={t.n} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition">
                <div className="flex text-amber-400">{[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-current" />)}</div>
                <p className="mt-2.5 text-[15px] leading-relaxed text-slate-700">“{t.q}”</p>
                <div className="mt-4 flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full grid place-items-center text-white text-xs font-bold" style={{ background: t.c }}>{t.a}</span>
                  <div><p className="text-sm font-bold text-slate-900">{t.n}</p><p className="text-xs text-slate-400">{t.r}</p></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-20 bg-slate-50 border-y">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-blue-600 font-bold text-sm uppercase tracking-wide">Pricing</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#0b1e3a]">Simple pricing that scales with you</h2>
            <p className="mt-3 text-slate-500">Start free. Upgrade when your invoice volume grows.</p>
          </div>
          <div className="mt-12 grid md:grid-cols-3 gap-5 max-w-5xl mx-auto items-stretch">
            {[
              { name: "Starter", price: "₹0", per: "forever free", features: ["50 invoices / month", "AI OCR extraction", "Expense dashboard", "CSV export"], cta: "Start free", hot: false },
              { name: "Business", price: "₹999", per: "per month", features: ["Unlimited invoices", "GST summaries & Excel/PDF reports", "AI finance assistant", "Overdue alerts & duplicate detection", "Priority support"], cta: "Start 14-day trial", hot: true },
              { name: "CA / Firm", price: "₹2,999", per: "per month", features: ["Everything in Business", "Manage multiple client books", "Vendor-wise reports", "Team seats included"], cta: "Talk to us", hot: false },
            ].map(p => (
              <div key={p.name} className={`rounded-3xl p-7 flex flex-col ${p.hot ? "bg-[#0b1e3a] text-white shadow-2xl shadow-blue-900/30 scale-[1.02]" : "bg-white border border-slate-200"}`}>
                {p.hot && <span className="self-start text-[10px] font-bold bg-amber-400 text-amber-950 px-2.5 py-1 rounded-full mb-3">MOST POPULAR</span>}
                <p className="font-bold">{p.name}</p>
                <p className="mt-3"><span className="text-4xl font-extrabold">{p.price}</span> <span className={`text-sm ${p.hot ? "text-slate-300" : "text-slate-400"}`}>/ {p.per}</span></p>
                <ul className="mt-6 space-y-2.5 text-sm flex-1">
                  {p.features.map(f => <li key={f} className="flex gap-2"><CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${p.hot ? "text-emerald-400" : "text-emerald-500"}`} />{f}</li>)}
                </ul>
                <button onClick={() => { setMode("register"); setAuthOpen(true); }} className={`mt-7 font-bold py-3 rounded-xl ${p.hot ? "bg-blue-600 hover:bg-blue-500 text-white" : "bg-slate-900 hover:bg-slate-700 text-white"}`}>{p.cta}</button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-extrabold text-[#0b1e3a] text-center tracking-tight">Frequently asked questions</h2>
          <div className="mt-10 space-y-3">
            {[
              ["Which file formats are supported?", "PDF, JPG, JPEG and PNG up to 10 MB per file. Scanned paper bills photographed with a phone work too — the AI reads the image."],
              ["How accurate is the extraction?", "On typical business invoices, field accuracy is around 98%. Every extraction shows a confidence score and is fully editable before you save — you stay in control."],
              ["Is my financial data private?", "Yes. Each account can only access its own invoices. Passwords are hashed, amounts are re-validated on the server, and uploaded files are type-checked."],
              ["Can I export data for my CA / Tally / Zoho Books?", "Yes — expense and GST reports export as CSV, Excel (.xls) and PDF with invoice-level detail, ready to import or hand over."],
              ["What happens to overdue invoices?", "They're highlighted on the dashboard, listed by the AI assistant, and included in pending-payment reports with vendor and due-date detail."],
            ].map(([q, a], i) => (
              <div key={q} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <button onClick={() => setFaq(faq === i ? -1 : i)} className="w-full flex items-center justify-between px-5 py-4 text-left font-bold text-slate-800 text-[15px]">
                  {q} <ChevronDown className={`w-5 h-5 text-slate-400 transition ${faq === i ? "rotate-180" : ""}`} />
                </button>
                {faq === i && <p className="px-5 pb-5 text-sm leading-relaxed text-slate-500">{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto rounded-[2rem] bg-gradient-to-br from-blue-700 to-indigo-800 px-6 py-14 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 30% 20%, white 0, transparent 35%)" }} />
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Your next invoice takes 10 seconds.<br />Not 10 minutes.</h2>
            <p className="mt-4 text-blue-100 max-w-xl mx-auto">Create a free account, load the demo data, and watch your dashboard, GST report and AI insights build themselves.</p>
            <button onClick={() => { setMode("register"); setAuthOpen(true); }} className="mt-8 inline-flex items-center gap-2 bg-white text-blue-800 font-bold px-7 py-3.5 rounded-xl shadow-xl hover:bg-blue-50">Get started free <ArrowRight className="w-4 h-4" /></button>
          </div>
        </div>
      </section>

      <footer className="bg-[#0b1e3a] text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-4 gap-8 text-sm">
          <div className="sm:col-span-2">
            <div className="flex items-center gap-2.5 text-white font-extrabold text-lg"><span className="w-9 h-9 rounded-xl bg-blue-600 grid place-items-center"><ReceiptText className="w-5 h-5" /></span>SmartInvoice <span className="text-blue-400">AI</span></div>
            <p className="mt-4 max-w-sm leading-relaxed">AI-powered invoice &amp; bill processing for individuals, businesses, accountants and finance teams across India.</p>
            <p className="mt-4 flex items-center gap-2 text-xs"><Lock className="w-3.5 h-3.5" /> Secured with hashed passwords &amp; per-user data isolation</p>
          </div>
          <div><p className="text-white font-bold mb-3">Product</p><ul className="space-y-2"><li><a href="#features" className="hover:text-white">Features</a></li><li><a href="#how" className="hover:text-white">How it works</a></li><li><a href="#pricing" className="hover:text-white">Pricing</a></li></ul></div>
          <div><p className="text-white font-bold mb-3">Company</p><ul className="space-y-2"><li><a href="#faq" className="hover:text-white">FAQ</a></li><li>Bengaluru, India</li><li>support@smartinvoice.ai</li></ul></div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs">© {new Date().getFullYear()} SmartInvoice AI Technologies Pvt Ltd. All rights reserved. • GST-ready • Made in India</div>
      </footer>

      {/* AUTH MODAL */}
      {authOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAuthOpen(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-7 sm:p-8 anim-up max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 grid place-items-center text-white"><ReceiptText className="w-5 h-5" /></span>
                <div><p className="font-extrabold text-[#0b1e3a] leading-tight">SmartInvoice AI</p><p className="text-xs text-slate-400">{mode === "forgot" ? "Reset your password" : "Secure access to your books"}</p></div>
              </div>
              <button onClick={() => setAuthOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            {mode !== "forgot" && (
              <>
                <div className="mt-6 grid grid-cols-2 bg-slate-100 rounded-xl p-1 text-sm font-semibold">
                  <button type="button" onClick={() => { setMode("login"); setError(""); setInfo(""); }} className={`py-2.5 rounded-lg ${mode === "login" ? "bg-white shadow text-slate-900" : "text-slate-500"}`}>Sign In</button>
                  <button type="button" onClick={() => { setMode("register"); setError(""); setInfo(""); }} className={`py-2.5 rounded-lg ${mode === "register" ? "bg-white shadow text-slate-900" : "text-slate-500"}`}>Create Account</button>
                </div>
                <p className="mt-3 text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2">
                  Demo / showcase mode: enter any email and password to continue to the dashboard.
                </p>
              </>
            )}

            <form onSubmit={submitAuth} className="mt-4 space-y-4">
              {mode === "register" && (
                <div><label className="text-sm font-semibold text-slate-700">Full name</label>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Aarav Mehta (optional)" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" /></div>
              )}
              <div><label className="text-sm font-semibold text-slate-700">Email address</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" /></div>
              {mode !== "forgot" && (
                <div><label className="text-sm font-semibold text-slate-700">Password</label>
                  <div className="relative mt-1.5">
                    <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter any password" className="w-full rounded-xl border border-slate-300 px-3.5 py-3 pr-11 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showPw ? <EyeOff className="w-4.5 h-4.5 w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
                  </div></div>
              )}
              {error && <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">{error}</div>}
              {info && <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-3">{info}</div>}
              <button disabled={busy} className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2">
                <Zap className="w-4 h-4" /> {busy ? "Please wait…" : mode === "login" ? "Sign in to dashboard" : mode === "register" ? "Create my free account" : "Send reset instructions"}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between text-sm">
              {mode === "login" ? (
                <button onClick={() => { setMode("forgot"); setError(""); setInfo(""); }} className="text-blue-600 font-semibold hover:underline">Forgot password?</button>
              ) : mode === "forgot" ? (
                <button onClick={() => setMode("login")} className="text-blue-600 font-semibold hover:underline">Back to sign in</button>
              ) : <span className="text-slate-400 text-xs">By registering you agree to our Terms &amp; Privacy Policy.</span>}
            </div>

            <div className="mt-6 rounded-2xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Instant demo access</p>
              <p className="text-sm text-slate-600 mt-1.5">Skip registration — open the demo workspace with 18 GST invoices already processed.</p>
              <button onClick={demoLogin} disabled={busy} className="mt-3 w-full bg-[#0b1e3a] hover:bg-[#16294a] disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2"><PlayCircle className="w-4 h-4" /> Continue with demo account</button>
              <p className="text-[11px] text-slate-400 mt-2.5 flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> demo@smartinvoice.ai • Your real data stays in your own account.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
