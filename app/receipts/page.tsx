"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";

type Row = {
  id: string;
  receipt_no: string;
  date_received: string;
  collection_date: string;

  amount_total: number;
  amount_paid: number;
  payment_status: string;
  work_status: string;

  zanna_qty: number;
  damanga_qty: number;
  minister_qty: number;
  others_qty: number;

  clients: { full_name: string; phone: string | null } | null;
};

export default function ReceiptsPage() {
  const [q, setQ] = useState("");
  const [workStatus, setWorkStatus] = useState<string>("ALL");
  const [paymentStatus, setPaymentStatus] = useState<string>("ALL");

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("orders")
      .select(
        `
        id, receipt_no, date_received, collection_date,
        amount_total, amount_paid, payment_status, work_status,
        zanna_qty, damanga_qty, minister_qty, others_qty,
        clients:client_id ( full_name, phone )
      `
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      setError(error.message);
      setRows([]);
      setLoading(false);
      return;
    }

    setRows((data as any) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();

    return rows.filter((r) => {
      if (workStatus !== "ALL" && r.work_status !== workStatus) return false;
      if (paymentStatus !== "ALL" && r.payment_status !== paymentStatus) return false;

      if (!query) return true;

      const name = (r.clients?.full_name || "").toLowerCase();
      const phone = (r.clients?.phone || "").toLowerCase();
      const receipt = (r.receipt_no || "").toLowerCase();

      return receipt.includes(query) || name.includes(query) || phone.includes(query);
    });
  }, [q, rows, workStatus, paymentStatus]);

  return (
    <main className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Receipts</h1>
          <p className="text-sm text-slate-600 mt-1">
            Search by receipt number, client name, or phone.
          </p>
        </div>

        <Link href="/new">
          <Button>New Receipt</Button>
        </Link>
      </div>

      <Card className="p-4 space-y-3">
        <input
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black/20"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search: receipt / name / phone"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            value={workStatus}
            onChange={(e) => setWorkStatus(e.target.value)}
          >
            <option value="ALL">All Work Status</option>
            <option value="PENDING">PENDING</option>
            <option value="READY">READY</option>
            <option value="COLLECTED">COLLECTED</option>
          </select>

          <select
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
          >
            <option value="ALL">All Payment Status</option>
            <option value="UNPAID">UNPAID</option>
            <option value="PART">PART</option>
            <option value="PAID">PAID</option>
          </select>

          <Button variant="secondary" onClick={load} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </Button>
        </div>

        <p className="text-sm text-slate-600">
          Showing <span className="font-semibold">{filtered.length}</span> of{" "}
          <span className="font-semibold">{rows.length}</span>
        </p>
      </Card>

      {loading && <p className="text-slate-600">Loading receipts...</p>}
      {error && <p className="text-red-600">❌ {error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <p className="text-slate-600">No receipts found.</p>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((r) => {
            const totalCaps =
              (r.zanna_qty || 0) + (r.damanga_qty || 0) + (r.minister_qty || 0) + (r.others_qty || 0);

            const balance = Math.max(0, Number(r.amount_total || 0) - Number(r.amount_paid || 0));

            return (
              <Link key={r.id} href={`/receipt/${encodeURIComponent(r.receipt_no)}`}>
                <Card className="p-4 hover:bg-slate-50 transition">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <p className="font-mono text-sm">
                        <span className="font-bold">{r.receipt_no}</span>
                      </p>
                      <p className="text-sm mt-1">
                        Client: <span className="font-semibold">{r.clients?.full_name || "Unknown"}</span>
                        {r.clients?.phone ? ` • ${r.clients.phone}` : ""}
                      </p>

                      <p className="text-xs text-slate-600 mt-2">
                        Received: {r.date_received} • Collection: {r.collection_date}
                      </p>

                      <p className="text-xs text-slate-600 mt-1">
                        Caps: {totalCaps} • Balance: ₦{balance.toLocaleString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Badge text={r.work_status} />
                      <Badge text={r.payment_status} />
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
