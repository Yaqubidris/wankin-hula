"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function TestPage() {
  const [status, setStatus] = useState("Testing connection...");
  const [clientsCount, setClientsCount] = useState<number | null>(null);

  useEffect(() => {
    async function run() {
      // Try to read from clients table
      const { count, error } = await supabase
        .from("clients")
        .select("*", { count: "exact", head: true });

      if (error) {
        setStatus("❌ Supabase error: " + error.message);
        return;
      }

      setClientsCount(count ?? 0);
      setStatus("✅ Connected to Supabase successfully!");
    }

    run();
  }, []);

  return (
    <main style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>Supabase Connection Test</h1>
      <p style={{ marginTop: 12 }}>{status}</p>
      {clientsCount !== null && (
        <p style={{ marginTop: 8 }}>Clients table rows: {clientsCount}</p>
      )}
      <p style={{ marginTop: 16 }}>
        Open: <code>http://localhost:3000/test</code>
      </p>
    </main>
  );
}
