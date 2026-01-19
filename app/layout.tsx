import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import AuthGate from "../components/AuthGate";


export const metadata: Metadata = {
  title: "Wankin Hula Manager",
  description: "Manage receipts, caps, and payments",
  manifest: "/manifest.json",
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
        <body className="min-h-screen bg-slate-100 text-slate-900 antialiased">

          <AuthGate>
            <Sidebar />
            <main className="md:ml-64">
              <div className="max-w-5xl mx-auto px-4 py-6">{children}</div>
            </main>
          </AuthGate>
        </body>

    </html>
  );
}
