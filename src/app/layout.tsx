import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";
import { QueryProvider } from "@/components/query-provider";

const inter = Inter({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Minhas Receitas",
    template: "%s · Minhas Receitas",
  },
  description:
    "Seu livro de receitas pessoal no celular — medidas, ajuste de porções, timers e compartilhamento prático.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Minhas Receitas",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#2F5AD9" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1320" },
  ],
  width: "device-width",
  initialScale: 1,
};

const colorSchemeScript = `
try {
  var saved = localStorage.getItem("color-scheme");
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = saved === "light" || saved === "dark" ? saved : "light dark";
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: colorSchemeScript }} />
      </head>
      <body className="min-h-dvh bg-canvas text-ink antialiased selection:bg-brand/15">
        <PwaRegister />
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
