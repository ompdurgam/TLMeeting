import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { cssVariables } from "@/theme/cssVariables";
import { fontClasses } from "@/theme/fonts";
import MuiProvider from "@/theme/MuiProvider";
import Translator from "@/components/i18n/Translator";
import { DEFAULT_LANG } from "@/config/language";
import { PrefsProvider } from "@/providers/PreferencesProvider";
import { ToastProvider } from "@/providers/ToastProvider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  applicationName: "TL Meeting Portal",
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
  title: { default: "TL Meeting Management Portal", template: "%s · TL Portal" },
  description: "Multi-level TL meeting management for State, department, district and Zila Panchayat offices",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Applies saved display preferences before first paint (no flash of wrong theme / size).
const prefsScript = `try{var p=JSON.parse(localStorage.getItem('tl-prefs')||'{}');var d=document.documentElement;
d.dataset.theme=p.theme||'light';if(p.contrast)d.dataset.contrast=p.contrast;
d.lang=p.v===2&&p.lang?p.lang:'${DEFAULT_LANG}';if(p.scale)d.style.setProperty('--scale',p.scale);}catch(e){}`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" className={fontClasses} suppressHydrationWarning>
      <head>
        {/* Fixes cascade order: resets, Tailwind base, Material UI, then Tailwind utilities */}
        <style dangerouslySetInnerHTML={{ __html: "@layer reset, theme, base, mui, components, utilities;" }} />
        {/* Every colour in the app, from theme/colors.ts */}
        <style dangerouslySetInnerHTML={{ __html: cssVariables }} />
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: prefsScript }} />
      </head>
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <PrefsProvider>
            <Translator />
            <MuiProvider>
              <ToastProvider>{children}</ToastProvider>
            </MuiProvider>
          </PrefsProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
