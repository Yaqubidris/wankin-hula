"use client";

import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";

function todayISODate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function yyyymmdd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function toIntSafe(v: string) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.floor(n));
}

function toMoneySafe(v: string) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, n);
}

export default function NewReceiptPage() {
  // client
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  // cap quantities
  const [zanna, setZanna] = useState("0");
  const [damanga, setDamanga] = useState("0");
  const [minister, setMinister] = useState("0");
  const [others, setOthers] = useState("0");

  // dates
  const [dateReceived, setDateReceived] = useState(todayISODate());
  const [collectionDate, setCollectionDate] = useState("");

  // money
  const [amountTotal, setAmountTotal] = useState("0");
  const [amountPaid, setAmountPaid] = useState("0");

  // ui
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [receiptNo, setReceiptNo] = useState<string | null>(null);

  const z = toIntSafe(zanna);
  const d = toIntSafe(damanga);
  const m = toIntSafe(minister);
  const o = toIntSafe(others);
  const totalCaps = z + d + m + o;

  const totalN = toMoneySafe(amountTotal);
  const paidN = toMoneySafe(amountPaid);
  const balanceN = useMemo(() => Math.max(0, totalN - paidN), [totalN, paidN]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setReceiptNo(null);

    if (!fullName.trim()) {
      setMessage("Please enter client name.");
      return;
    }

    if (!collectionDate) {
      setMessage("Please select a collection date.");
      return;
    }

    if (collectionDate < dateReceived) {
      setMessage("Collection date cannot be before the received date.");
      return;
    }

    const today = todayISODate();
    if (dateReceived < today) {
      setMessage("Received date cannot be before today.");
      return;
    }

    if (totalCaps < 1) {
      setMessage("You must enter at least one cap quantity (Zanna/Damanga/Minister/Others).");
      return;
    }

    if (totalN <= 0) {
      setMessage("Total amount must be greater than zero.");
      return;
    }

    if (paidN > totalN) {
      setMessage("Amount paid cannot be greater than total.");
      return;
    }

    const paymentStatus = paidN === 0 ? "UNPAID" : paidN < totalN ? "PART" : "PAID";

    setLoading(true);
    try {
      // 1) create client
      const { data: client, error: clientErr } = await supabase
        .from("clients")
        .insert({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
        })
        .select("id")
        .single();

      if (clientErr) throw clientErr;

      // 2) receipt number
      const stamp = yyyymmdd(new Date());
      const rand = Math.floor(1000 + Math.random() * 9000);
      const newReceiptNo = `WH-${stamp}-${rand}`;

      // 3) create order and get id
      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .insert({
          receipt_no: newReceiptNo,
          client_id: client.id,

          zanna_qty: z,
          damanga_qty: d,
          minister_qty: m,
          others_qty: o,

          date_received: dateReceived,
          collection_date: collectionDate,

          amount_total: totalN,
          amount_paid: paidN,
          payment_status: paymentStatus,
          work_status: "PENDING",
        })
        .select("id")
        .single();

      if (orderErr) throw orderErr;

      // 4) log initial payment if any
      if (paidN > 0) {
        const { error: payErr } = await supabase.from("payments").insert({
          order_id: order.id,
          amount: paidN,
          method: "CASH",
        });
        if (payErr) throw payErr;
      }

      setReceiptNo(newReceiptNo);
      setMessage("✅ Receipt created successfully!");

      // reset
      setFullName("");
      setPhone("");
      setZanna("0");
      setDamanga("0");
      setMinister("0");
      setOthers("0");
      setCollectionDate("");
      setAmountTotal("0");
      setAmountPaid("0");
    } catch (err: any) {
      setMessage("❌ Error: " + (err?.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">New Receipt</h1>
        <p className="text-sm text-slate-600 mt-1">
          Enter cap quantities (at least one &gt; 0). Collection date is required.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">Client</h2>

          <Input label="Full Name" required value={fullName} onChange={setFullName} placeholder="e.g. Musa Ali" />
          <Input label="Phone (optional)" value={phone} onChange={setPhone} placeholder="e.g. 0803..." />
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">Caps Brought</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Zanna" value={zanna} onChange={setZanna} inputMode="numeric" />
            <Input label="Damanga" value={damanga} onChange={setDamanga} inputMode="numeric" />
            <Input label="Minister" value={minister} onChange={setMinister} inputMode="numeric" />
            <Input label="Others" value={others} onChange={setOthers} inputMode="numeric" />
          </div>

          <p className="text-sm text-slate-600">
            Total caps: <span className="font-semibold">{totalCaps}</span>
          </p>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">Dates</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Date Received" type="date" value={dateReceived} onChange={setDateReceived} />
            <Input
              label="Collection Date"
              required
              type="date"
              value={collectionDate}
              onChange={setCollectionDate}
              min={dateReceived}
            />
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">Payment</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Total Amount (₦)" value={amountTotal} onChange={setAmountTotal} inputMode="decimal" />
            <Input label="Amount Paid Now (₦)" value={amountPaid} onChange={setAmountPaid} inputMode="decimal" />
          </div>

          <p className="text-sm text-slate-600">
            Balance:{" "}
            <span className="font-semibold">
              ₦{balanceN.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </span>
          </p>
        </Card>

        <div className="flex items-center gap-2">
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Create Receipt"}
          </Button>

          {receiptNo && (
            <a className="text-sm underline" href={`/receipt/${encodeURIComponent(receiptNo)}`}>
              View Receipt
            </a>
          )}
        </div>

        {message && (
          <Card className="p-4">
            <p>{message}</p>
            {receiptNo && (
              <p className="mt-2 font-mono text-sm">
                Receipt No: <span className="font-bold">{receiptNo}</span>
              </p>
            )}
          </Card>
        )}
      </form>
    </main>
  );
}
