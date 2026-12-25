import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { UserProvider } from "@/context/user-context";
import { ToastProvider } from "@/context/toast-context";
import SessionProvider from "@/components/session-provider";
import PwaProvider from "@/components/pwa-provider";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import AnalyticsProvider from '@/components/analytics-provider';
import Script from 'next/script';

// Note: Prisma backup scheduler auto-initializes when first imported

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400"],
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#09090d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "PeerRank — Cinema & Dining Leaderboard",
  description: "Your friends-weighted guide to movies, TV series, and restaurants.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PeerRank",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  formatDetection: {
    telephone: false,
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
      className={`${plusJakarta.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} dark`}
    >
      <head>
        {/* Debug Console - Loads on any device with ?debug=1 */}
        <Script
          id="debug-console"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const hasDebugParam = window.location.search.includes('debug=1');
                
                if (hasDebugParam) {
                  console.log('🔧 Debug mode detected, loading Eruda console...');
                  
                  const script = document.createElement('script');
                  script.src = 'https://cdn.jsdelivr.net/npm/eruda@3.0.1/eruda.min.js';
                  script.onload = function() {
                    if (window.eruda) {
                      window.eruda.init();
                      console.log('🛠️ Debug console loaded! Look for the floating button on the page.');
                      
                      // Make sure console is visible
                      setTimeout(() => {
                        if (window.eruda) {
                          window.eruda.show();
                        }
                      }, 1000);
                    }
                  };
                  script.onerror = function() {
                    console.error('❌ Failed to load debug console');
                  };
                  document.head.appendChild(script);
                } else {
                  console.log('💡 Add ?debug=1 to URL to enable debug console');
                }
                
                // Simple debug overlay as backup
                if (hasDebugParam) {
                  const debugDiv = document.createElement('div');
                  debugDiv.innerHTML = '🐛 DEBUG MODE ACTIVE';
                  debugDiv.style.cssText = 'position:fixed;top:10px;right:10px;background:red;color:white;padding:5px;z-index:9999;font-size:12px;border-radius:4px;';
                  document.body.appendChild(debugDiv);
                }
              })();
            `
          }}
        />
      </head>
      <body className="font-sans antialiased bg-[#09090d] text-zinc-100 selection:bg-amber-500/30 selection:text-amber-100">
        <SessionProvider>
          <UserProvider>
            <ToastProvider>
              <PwaProvider>
                <AnalyticsProvider>
                  {children}
                </AnalyticsProvider>
              </PwaProvider>
            </ToastProvider>
          </UserProvider>
        </SessionProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
