import type { Metadata } from "next";
import {
  IBM_Plex_Sans_Arabic,
  Inter,
  JetBrains_Mono,
  Noto_Sans_JP,
} from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { TopNav } from "@/components/layout/top-nav";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { getLocaleDirection } from "@/i18n/config";
import { getServerLocale, getServerTheme } from "@/i18n/server";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-arabic",
  display: "swap",
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jp",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ExoTech — Custom Software & AI Automation Platform",
  description:
    "Official platform for ExoTech. Custom websites, web applications, software systems, and automated sandbox provisioning.",
};

// Tiny pre-hydration script so SSR never flashes the wrong theme before mount.
const THEME_INIT_SCRIPT = `(function(){try{var k="et_theme";var t=localStorage.getItem(k);var d=document.documentElement;if(t==="light"||t==="dark"){d.dataset.theme=t;}else if(t==="system"){d.dataset.theme=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";}else if(!d.dataset.theme){d.dataset.theme="dark";}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, theme] = await Promise.all([
    getServerLocale(),
    getServerTheme(),
  ]);
  const dir = getLocaleDirection(locale);
  const initialDataTheme = theme === "light" ? "light" : "dark";

  return (
    <html
      lang={locale}
      dir={dir}
      data-theme={initialDataTheme}
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} ${ibmPlexArabic.variable} ${notoSansJp.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col bg-canvas text-ink">
        <ThemeProvider initialTheme={theme}>
          <LocaleProvider initialLocale={locale}>
            <TopNav />
            <main className="flex-1">{children}</main>
            <Footer />
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
