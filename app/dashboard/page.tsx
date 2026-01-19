"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

function getLocalDayRangeISO() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return { startISO: start.toISOString(), endISO: end.toISOString() };
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [moneyToday, setMoneyToday] = useState<number>(0);
  const [paymentsCount, setPaymentsCount] = useState<number>(0);

  const [dueTodayCount, setDueTodayCount] = useState<number>(0);
  const [readyNotCollectedCount, setReadyNotCollectedCount] = useState<number>(0);
  const [unpaidOrPartCount, setUnpaidOrPartCount] = useState<number>(0);

  const todayStr = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }, []);

  async function load() {
    setLoading(true);
    setError(null);

    try {
      const { startISO, endISO } = getLocalDayRangeISO();

      const { data: payments, error: payErr } = await supabase
        .from("payments")
        .select("amount, created_at")
        .gte("created_at", startISO)
        .lt("created_at", endISO)
        .limit(5000);

      if (payErr) throw payErr;

      const sum = (payments || []).reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);
      setMoneyToday(sum);
      setPaymentsCount((payments || []).length);

      const { count: dueCount, error: dueErr } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("collection_date", todayStr);

      if (dueErr) throw dueErr;
      setDueTodayCount(dueCount ?? 0);

      const { count: readyCount, error: readyErr } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("work_status", "READY");

      if (readyErr) throw readyErr;
      setReadyNotCollectedCount(readyCount ?? 0);

      const { data: up, error: upErr } = await supabase
        .from("orders")
        .select("id, payment_status")
        .in("payment_status", ["UNPAID", "PART"])
        .limit(5000);

      if (upErr) throw upErr;
      setUnpaidOrPartCount((up || []).length);
    } catch (e: any) {
      setError(e?.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <main className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">Today: {todayStr}</p>
        </div>

        <div className="flex gap-2">
          <Link href="/receipts">
            <Button variant="secondary">Receipts</Button>
          </Link>
          <Link href="/new">
            <Button>New Receipt</Button>
          </Link>
        </div>
      </div>

      {loading && <p className="text-slate-600">Loading...</p>}
      {error && <p className="text-red-600">❌ {error}</p>}

      {!loading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <p className="text-sm text-slate-600">Money received today</p>
            <p className="text-2xl font-bold mt-1">₦{moneyToday.toLocaleString()}</p>
            <p className="text-xs text-slate-500 mt-1">{paymentsCount} payment(s)</p>
          </Card>

          <Card className="p-4">
            <p className="text-sm text-slate-600">Due today</p>
            <p className="text-2xl font-bold mt-1">{dueTodayCount}</p>
            <p className="text-xs text-slate-500 mt-1">Collection date = today</p>
          </Card>

          <Card className="p-4">
            <p className="text-sm text-slate-600">Ready (not collected)</p>
            <p className="text-2xl font-bold mt-1">{readyNotCollectedCount}</p>
            <p className="text-xs text-slate-500 mt-1">Work status = READY</p>
          </Card>

          <Card className="p-4">
            <p className="text-sm text-slate-600">Unpaid / Part-paid</p>
            <p className="text-2xl font-bold mt-1">{unpaidOrPartCount}</p>
            <p className="text-xs text-slate-500 mt-1">UNPAID or PART</p>
          </Card>
        </div>
      )}

      <div>
        <Button variant="secondary" onClick={load} disabled={loading}>
          Refresh
        </Button>
      </div>
    </main>
  );
}
