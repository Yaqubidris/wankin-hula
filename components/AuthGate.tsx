"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { usePathname, useRouter } from "next/navigation";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let unsub: any;

    async function init() {
      const { data } = await supabase.auth.getSession();
      const session = data.session;

      // allow login page
      if (pathname.startsWith("/login")) {
        setReady(true);
        return;
      }

      if (!session) {
        router.replace("/login");
        return;
      }

      setReady(true);

      unsub = supabase.auth.onAuthStateChange((_event, sess) => {
        if (!sess && !pathname.startsWith("/login")) router.replace("/login");
      }).data.subscription;
    }

    init();

    return () => {
      if (unsub) unsub.unsubscribe();
    };
  }, [router, pathname]);

  if (!ready) return <div className="p-6">Loading...</div>;
  return <>{children}</>;
}
