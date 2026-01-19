export default function Badge({ text }: { text: string }) {
  const base = "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold border";

  const t = (text || "").toUpperCase();

  // Payment statuses
  if (t === "UNPAID") return <span className={`${base} border-red-200 bg-red-50 text-red-700`}>UNPAID</span>;
  if (t === "PART") return <span className={`${base} border-amber-200 bg-amber-50 text-amber-700`}>PART</span>;
  if (t === "PAID") return <span className={`${base} border-green-200 bg-green-50 text-green-700`}>PAID</span>;

  // Work statuses
  if (t === "PENDING") return <span className={`${base} border-slate-200 bg-slate-50 text-slate-700`}>PENDING</span>;
  if (t === "READY") return <span className={`${base} border-blue-200 bg-blue-50 text-blue-700`}>READY</span>;
  if (t === "COLLECTED") return <span className={`${base} border-green-200 bg-green-50 text-green-700`}>COLLECTED</span>;

  // Fallback
  return <span className={`${base} border-slate-200 bg-slate-50 text-slate-700`}>{t}</span>;
}
