import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { CopilotDrawer } from "@/components/CopilotDrawer";
import { MotionShell } from "@/components/motion/MotionPrimitives";
import { LocaleProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { SavedProvider } from "@/lib/saved-store";
import { AuthProvider } from "@/lib/auth-context";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PropSphere AI — Trust-First Real Estate Discovery & Property Management",
  description:
    "Verified property marketplace and property management operating system. Evidence-backed listings, transparent carpet area, and fair-housing compliance.",
  icons: {
    icon: "/favicon.ico",
    apple: "/brand/logo.png",
  },
  openGraph: {
    title: "PropSphere AI — Intelligent Property Ecosystem",
    description:
      "Verified property marketplace and property management operating system. Evidence-backed listings, transparent carpet area, and fair-housing compliance.",
    images: [{ url: "/brand/og-cover.png", width: 1200, height: 630, alt: "PropSphere AI" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PropSphere AI — Intelligent Property Ecosystem",
    images: ["/brand/og-cover.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`dark ${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('ps_theme')==='light'?'light':'dark';document.documentElement.setAttribute('data-theme',t);document.documentElement.classList.toggle('dark',t==='dark');}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col overflow-x-clip">
        <AuthProvider>
          <ThemeProvider>
            <SavedProvider>
              <LocaleProvider>
                <a
                  href="#main-content"
                  className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-[8px] focus:bg-[var(--brand-primary)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
                >
                  Skip to main content
                </a>
                <MotionShell>
                  <div
                    role="status"
                    className="border-b border-amber-500/35 bg-amber-500/15 px-4 py-1.5 text-center text-[11px] font-semibold tracking-wide text-amber-200"
                  >
                    DEMO / SIMULATED ENVIRONMENT — Sample listings, RERA badges, payments &amp; ledgers are simulated. Do not enter real money or PII.
                  </div>
                  <Navbar />
                  <main id="main-content" className="flex-1 overflow-x-clip">
                    {children}
                  </main>
                  <CopilotDrawer />
                </MotionShell>
                <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-raised)] py-8 text-sm text-[var(--text-muted)]">
                  <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                    <p>
                      PropSphere AI — Equal Housing &amp; Anti-Discrimination Policy (TRUST-05):
                      Protected attributes are never filterable or rankable.
                    </p>
                    <p className="text-xs">Multi-Market · India / UAE / UK / US · JWT + RLS Secured</p>
                  </div>
                </footer>
              </LocaleProvider>
            </SavedProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
