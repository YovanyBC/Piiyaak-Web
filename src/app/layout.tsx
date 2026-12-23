import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import Script from "next/script";

const CF_BEACON_TOKEN = process.env.CF_BEACON_TOKEN || "c2428df5aed6475b95295f217d2ce2bb";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { SWNotices } from "@/components/pwa/sw-notices";
import { SessionProvider } from "@/components/session-provider";

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "PIIYAAK — Aprende Nasa Yuwe",
  description:
    "PIIYAAK, para aprender, preservar y fortalecer el Nasa Yuwe del pueblo Nasa de Colombia: diccionario por territorio con audios de hablantes, juegos y cursos.",
  keywords: [
    "Piiyaak",
    "Nasa Yuwe",
    "Páez",
    "diccionario",
    "lengua indígena",
    "Colombia",
    "bilingüe",
    "indigenous language",
  ],
  icons: {
    icon: "/icon-192.png?v=5",
    shortcut: "/favicon.ico?v=5",
    apple: "/apple-touch-icon-180.png?v=5",
  },
  metadataBase: new URL("https://piiyaak.com"),
  manifest: "/manifest.webmanifest",
  // iOS: sin esto, "Agregar a pantalla de inicio" abre en Safari y no standalone.
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PIIYAAK",
  },
  openGraph: {
    title: "PIIYAAK — Aprende Nasa Yuwe",
    description:
      "PIIYAAK, para aprender, preservar y fortalecer el Nasa Yuwe del pueblo Nasa de Colombia: diccionario por territorio, juegos y cursos.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#173f35",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Aplica el modo claro/oscuro elegido antes de pintar (sin parpadeo). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('piiyaak-tema');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}",
          }}
        />
      </head>
      <body
        className={`${sourceSerif.variable} ${inter.variable} font-sans antialiased min-h-screen flex flex-col bg-background text-foreground`}
      >
        <SessionProvider>
          {children}
        </SessionProvider>
        <Toaster />
        <SWNotices />
        {/* Register service worker for offline app shell */}
        <Script id="sw-register" strategy="afterInteractive">{`
          if ('serviceWorker' in navigator) {
            var lastUpdate = 0;
            var reg = function() {
              navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function(reg) {
                // Revalidar el SW al volver a la pestaña (acotado: 1 vez cada 5 min).
                document.addEventListener('visibilitychange', function() {
                  if (document.visibilityState === 'visible' && Date.now() - lastUpdate > 300000) {
                    lastUpdate = Date.now();
                    reg.update().catch(function() {});
                  }
                });
              }).catch(function(err) {
                console.warn('SW registration failed:', err);
              });
            };
            if (document.readyState === 'complete') {
              reg();
            } else {
              window.addEventListener('load', reg, { once: true });
            }
          }
        `}</Script>
        {/* Estadísticas sin cookies (Cloudflare Web Analytics). El token es
            público (va en el HTML); CF_BEACON_TOKEN="off" lo desactiva. */}
        {CF_BEACON_TOKEN !== "off" ? (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            strategy="afterInteractive"
            data-cf-beacon={JSON.stringify({ token: CF_BEACON_TOKEN })}
          />
        ) : null}
      </body>
    </html>
  );
}
