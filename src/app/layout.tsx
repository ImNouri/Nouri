import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "openstatus-lite",
  description: "Open-source status pages for your services",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen">
        <header className="sticky top-0 z-10 border-b border-line/70 bg-base/80 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
            <Link href="/" className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_12px] shadow-accent/60" />
              <span className="font-semibold tracking-tight">
                openstatus<span className="text-muted">-lite</span>
              </span>
            </Link>
            <nav className="flex items-center gap-5 text-sm text-muted">
              <Link href="/dashboard" className="transition hover:text-ink">
                Dashboard
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-line px-3 py-1.5 transition hover:border-muted hover:text-ink"
              >
                Sign in
              </Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="mx-auto max-w-3xl px-6 py-10 text-xs text-muted">
          openstatus-lite · AGPL-3.0
        </footer>
      </body>
    </html>
  );
}
