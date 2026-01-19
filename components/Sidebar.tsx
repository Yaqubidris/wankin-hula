"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Button from "./ui/Button";

type Profile = {
  role: "OWNER" | "WORKER" | string;
  full_name: string | null;
};

function Item({
  href,
  label,
  onClick,
}: {
  href: string;
  label: string;
  onClick?: () => void;
}) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/" && pathname?.startsWith(href));

  return (
    <Link
      href={href}
      onClick={onClick}
      className={[
        "flex items-center justify-between px-3 py-2 rounded-xl text-sm font-semibold border transition",
        active
          ? "bg-black text-white border-black shadow-sm"
          : "bg-white text-slate-900 border-slate-200 hover:bg-slate-50",
      ].join(" ")}
    >
      <span>{label}</span>
      {active ? <span className="text-xs opacity-80">●</span> : null}
    </Link>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
return (
  <p className="text-xs font-bold text-slate-700 uppercase tracking-wide mt-5 mb-2">
    {children}
  </p>
);
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);

  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  useEffect(() => {
    let isMounted = true;

    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!isMounted) return;

      setEmail(user?.email ?? null);

      if (user?.id) {
        const { data: p } = await supabase
          .from("profiles")
          .select("role, full_name")
          .eq("id", user.id)
          .maybeSingle();

        if (!isMounted) return;
        setProfile((p as any) || null);
      } else {
        setProfile(null);
      }
    }

    loadUser();

    const sub = supabase.auth.onAuthStateChange(() => {
      loadUser();
    }).data.subscription;

    return () => {
      isMounted = false;
      sub.unsubscribe();
    };
  }, []);

  const DesktopSidebar = (
    <aside className="hidden md:flex md:flex-col md:fixed md:left-0 md:top-0 md:h-screen md:w-64 md:border-r md:bg-white">
      <div className="p-4">
        <Link href="/dashboard" className="block">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-lg font-bold leading-tight">Wankin Hula</p>
            <p className="text-xs text-slate-600 mt-1">Manager</p>
          </div>
        </Link>

        <SectionTitle>Navigation</SectionTitle>
        <nav className="space-y-2">
          <Item href="/dashboard" label="Dashboard" />
          <Item href="/receipts" label="Receipts" />
          <Item href="/new" label="New Receipt" />
        </nav>

        <SectionTitle>Account</SectionTitle>
        <div className="rounded-2xl border border-slate-200 p-3">
          <p className="text-sm font-semibold text-slate-900">
            {profile?.full_name?.trim() ? profile.full_name : "User"}
          </p>
          <p className="text-xs text-slate-700 mt-1">{email || "—"}</p>
          <div className="mt-2">
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
              {profile?.role || "WORKER"}
            </span>
          </div>

          <div className="mt-3">
            <Button variant="secondary" className="w-full" onClick={logout}>
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-auto p-4 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Wankin Hula</p>
        <p className="mt-1">PWA Ready</p>
      </div>
    </aside>
  );

  const MobileHeader = (
    <div className="md:hidden sticky top-0 z-40 bg-white border-b">
      <div className="flex items-center justify-between px-4 py-3">
        <button className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold" onClick={() => setOpen(true)}>
          ☰ Menu
        </button>

        <Link href="/dashboard" className="font-bold">
          Wankin Hula
        </Link>

        <div className="w-[72px]" />
      </div>
    </div>
  );

  const MobileDrawer = open ? (
    <div className="md:hidden fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
      <div className="absolute left-0 top-0 h-full w-80 max-w-[85vw] bg-white border-r">
        <div className="p-4 border-b flex items-center justify-between">
          <div>
            <p className="font-bold">Wankin Hula</p>
            <p className="text-xs text-slate-600">Manager</p>
          </div>
          <button className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold" onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>

        <div className="p-4">
          <SectionTitle>Navigation</SectionTitle>
          <nav className="space-y-2">
            <Item href="/dashboard" label="Dashboard" onClick={() => setOpen(false)} />
            <Item href="/receipts" label="Receipts" onClick={() => setOpen(false)} />
            <Item href="/new" label="New Receipt" onClick={() => setOpen(false)} />
          </nav>

          <SectionTitle>Account</SectionTitle>
          <div className="rounded-2xl border border-slate-200 p-3">
            <p className="text-sm font-semibold">{profile?.full_name?.trim() ? profile.full_name : "User"}</p>
            <p className="text-xs text-slate-600 mt-1">{email || "—"}</p>
            <div className="mt-2">
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                {profile?.role || "WORKER"}
              </span>
            </div>

            <div className="mt-3">
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-auto p-4 text-xs text-slate-500 border-t">
          <p>PWA Ready</p>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {MobileHeader}
      {DesktopSidebar}
      {MobileDrawer}
    </>
  );
}
