"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import Input from "../../../components/ui/Input";

type ReceiptRow = {
  id: string;
  receipt_no: string;
  date_received: string;
  collection_date: string;
  amount_total: number;
  amount_paid: number;
  payment_status: "UNPAID" | "PART" | "PAID" | string;
  work_status: "PENDING" | "READY" | "COLLECTED" | string;

  zanna_qty: number;
  damanga_qty: number;
  minister_qty: number;
  others_qty: number;

  clients: {
    full_name: string;
    phone: string | null;
  } | null;
};

export default function ReceiptDetailsPage() {
  const params = useParams<{ receiptNo: string }>();
  const router = useRouter();
  const receiptNo = decodeURIComponent(params.receiptNo);

  const [loading, setLoading] = useState(true);
  const [row, setRow] = useState<ReceiptRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [addPayment, setAddPayment] = useState("0");
  const [savingPayment, setSavingPayment] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [savingStatus, setSavingStatus] = useState(false);

  const totals = useMemo(() => {
    if (!row) return null;
    const totalCaps =
      (row.zanna_qty || 0) + (row.damanga_qty || 0) + (row.minister_qty || 0) + (row.others_qty || 0);

    const total = Number(row.amount_total || 0);
    const paid = Number(row.amount_paid || 0);
    const balance = Math.max(0, total - paid);

    return { totalCaps, total, paid, balance };
  }, [row]);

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
      .eq("receipt_no", receiptNo)
      .maybeSingle();

    if (error) {
      setError(error.message);
      setRow(null);
      setLoading(false);
      return;
    }

    if (!data) {
      setError("Receipt not found.");
      setRow(null);
      setLoading(false);
      return;
    }

    setRow(data as unknown as ReceiptRow);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receiptNo]);

  async function handleAddPayment() {
    if (!row || !totals) return;

    setMsg(null);
    const add = Number(addPayment || 0);

    if (!Number.isFinite(add) || add <= 0) {
      setMsg("Enter a valid amount greater than 0.");
      return;
    }

    const newPaid = totals.paid + add;
    if (newPaid > totals.total) {
      setMsg("Payment would exceed total amount. Reduce the amount.");
      return;
    }

    const newStatus = newPaid < totals.total ? "PART" : "PAID";

    setSavingPayment(true);
    try {
      // 1) log payment
      const { error: payErr } = await supabase.from("payments").insert({
        order_id: row.id,
        amount: add,
        method: "CASH",
      });
      if (payErr) throw payErr;

      // 2) update order totals
      const { error } = await supabase
        .from("orders")
        .update({
          amount_paid: newPaid,
          payment_status: newStatus,
        })
        .eq("id", row.id);

      if (error) throw error;

      setAddPayment("0");
      setMsg("✅ Payment recorded.");
      await load();
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "Error recording payment"));
    } finally {
      setSavingPayment(false);
    }
  }

  async function updateWorkStatus(next: "PENDING" | "READY" | "COLLECTED") {
    if (!row) return;

    const current = row.work_status;
    const allowed =
      (current === "PENDING" && next === "READY") || (current === "READY" && next === "COLLECTED");

    if (!allowed) {
      setMsg("You can only move from PENDING → READY → COLLECTED.");
      return;
    }

    setSavingStatus(true);
    setMsg(null);
    try {
      const { error } = await supabase.from("orders").update({ work_status: next }).eq("id", row.id);
      if (error) throw error;

      setMsg("✅ Status updated.");
      await load();
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "Error updating status"));
    } finally {
      setSavingStatus(false);
    }
  }

  if (loading) return <main className="text-slate-600">Loading...</main>;

  if (error || !row || !totals) {
    return (
      <main className="space-y-4">
        <h1 className="text-2xl font-bold">Receipt</h1>
        <p className="text-red-600">{error || "Unknown error"}</p>
        <Button variant="secondary" onClick={() => router.push("/receipts")}>
          Back to Receipts
        </Button>
      </main>
    );
  }

  return (
    <main className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Receipt</h1>
          <p className="mt-1 font-mono text-sm">
            Receipt No: <span className="font-bold">{row.receipt_no}</span>
          </p>
          <p className="text-sm text-slate-600 mt-1">
            Client: <span className="font-semibold">{row.clients?.full_name || "Unknown"}</span>
            {row.clients?.phone ? ` • ${row.clients.phone}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => window.print()}>
            Print
          </Button>
          <Badge text={row.work_status} />
          <Badge text={row.payment_status} />
        </div>
      </div>

      {/* Print-friendly receipt card */}
      <Card className="p-5 print-area">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Wankin Hula</p>
            <p className="text-xs text-slate-600">Receipt</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-600">Receipt No</p>
            <p className="font-mono text-sm font-bold">{row.receipt_no}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-600">Client</p>
            <p className="font-semibold">{row.clients?.full_name || "Unknown"}</p>
            {row.clients?.phone ? <p>{row.clients.phone}</p> : null}
          </div>
          <div>
            <p className="text-slate-600">Dates</p>
            <p>Received: <span className="font-semibold">{row.date_received}</span></p>
            <p>Collection: <span className="font-semibold">{row.collection_date}</span></p>
          </div>
        </div>

        <div className="mt-4 border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-600 mb-2">Caps</p>
            <div className="space-y-1">
              <p>Zanna: <span className="font-semibold">{row.zanna_qty}</span></p>
              <p>Damanga: <span className="font-semibold">{row.damanga_qty}</span></p>
              <p>Minister: <span className="font-semibold">{row.minister_qty}</span></p>
              <p>Others: <span className="font-semibold">{row.others_qty}</span></p>
              <p className="pt-2 border-t">
                Total caps: <span className="font-semibold">{totals.totalCaps}</span>
              </p>
            </div>
          </div>

          <div>
            <p className="text-slate-600 mb-2">Payment</p>
            <div className="space-y-1">
              <p>Total: <span className="font-semibold">₦{totals.total.toLocaleString()}</span></p>
              <p>Paid: <span className="font-semibold">₦{totals.paid.toLocaleString()}</span></p>
              <p>
                Balance:{" "}
                <span
                  className={[
                    "font-bold",
                    totals.balance > 0 ? "text-red-700" : "text-green-700",
                  ].join(" ")}
                >
                  ₦{totals.balance.toLocaleString()}
                </span>
              </p>

              <p className="pt-2 text-xs text-slate-600">
                Status: {row.payment_status} • Work: {row.work_status}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-600">
          Please bring this receipt for collection.
        </p>
      </Card>

      {/* Actions (not for print) */}
      <Card className="p-5 space-y-4 no-print">
        <h2 className="font-semibold">Add Payment (Installment)</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <Input
              label="Amount received now (₦)"
              value={addPayment}
              onChange={setAddPayment}
              inputMode="decimal"
            />
          </div>
          <div className="pt-6 sm:pt-7">
            <Button onClick={handleAddPayment} disabled={savingPayment}>
              {savingPayment ? "Saving..." : "Add Payment"}
            </Button>
          </div>
        </div>
        <p className="text-xs text-slate-600">
          This adds to the already paid amount and updates balance automatically.
        </p>
      </Card>

      <Card className="p-5 space-y-3 no-print">
        <h2 className="font-semibold">Work Status</h2>
        <p className="text-sm text-slate-600">Flow: PENDING → READY → COLLECTED</p>

        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            variant="secondary"
            disabled={savingStatus || row.work_status !== "PENDING"}
            onClick={() => updateWorkStatus("READY")}
          >
            Mark READY
          </Button>

          <Button
            variant="secondary"
            disabled={savingStatus || row.work_status !== "READY"}
            onClick={() => updateWorkStatus("COLLECTED")}
          >
            Mark COLLECTED
          </Button>
        </div>
      </Card>

      {msg && <Card className="p-4 no-print"><p>{msg}</p></Card>}

      <div className="flex gap-2 no-print">
        <Button variant="secondary" onClick={() => router.push("/receipts")}>
          Back to Receipts
        </Button>
        <Button onClick={() => router.push("/new")}>New Receipt</Button>
      </div>

      {/* Print CSS */}
     <style jsx global>{`
  @media print {
    /* Hide app chrome */
    .no-print,
    header,
    aside,
    nav,
    button {
      display: none !important;
    }

    /* Make print clean */
    html,
    body {
      background: #fff !important;
      color: #000 !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* Layout */
    main {
      margin: 0 !important;
      padding: 0 !important;
    }

    /* Receipt card should look like a receipt */
    .print-area {
      border: 1px solid #000 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      padding: 14px !important;
    }

    /* Make all text slightly darker for print */
    .print-area * {
      color: #000 !important;
    }
  }
`}</style>
    </main>
  );
}
