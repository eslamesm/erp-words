import type { Metadata, Viewport } from "next";
import Script from "next/script";
import Link from "next/link";
import "./globals.css";
import "@/erp-ui.css";
import { Nav } from "@/components/Nav";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { CloudSync } from "@/components/CloudSync";
import { ScheduleReminder } from "@/components/ScheduleReminder";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { VoicePreference } from "@/components/VoicePreference";
import { WelcomeSplash } from "@/components/WelcomeSplash";
import { AssistantWidget } from "@/components/AssistantWidget";

export const metadata: Metadata = {
  title: "ERP Words — تعلم مفردات إنجليزية لنظم ERP",
  description: "تطبيق لتعلم وتثبيت المفردات الإنجليزية الخاصة بأنظمة ERP وإدارتها",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "ERP Words",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#059669",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `try{(function(){var s=JSON.parse(localStorage.getItem("erp-vocab:settings")||"{}");var t=s.theme||"system";var d=t==="dark"||(t==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");var L=s.language==="en"?"en":"ar";var e=document.documentElement;e.lang=L;e.dir=L==="ar"?"rtl":"ltr";})()}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <ThemeProvider />
        <LanguageProvider />
        <VoicePreference />
        <CloudSync />
        <ScheduleReminder />
        <Nav />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-slate-200 pt-4 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>ERP Words — تعلم المفردات الإنجليزية لأنظمة Enterprise Resource Planning</span>
          <span className="mx-2">·</span>
          <Link href="/about" className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400">
            عن التطبيق
          </Link>
        </footer>
        <ServiceWorkerRegister />
        <WelcomeSplash />
        <AssistantWidget />
      </body>
    </html>
  );
}
