import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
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
  metadataBase: new URL("https://hellopx.app"),
  title: "HelloPx | Tu recepcionista virtual con IA y voz natural",
  description:
    "Tu recepcionista virtual para consultorios y clínicas. Atiende llamadas, gestiona citas y ofrece atención a tus pacientes las 24 horas, los 7 días de la semana.",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    siteName: "HelloPx",
    locale: "es_MX",
    url: "/",
    title: "HelloPx | Tu recepcionista virtual con IA y voz natural",
    description:
      "Tu recepcionista virtual para consultorios y clínicas. Atiende llamadas, gestiona citas y ofrece atención a tus pacientes las 24 horas, los 7 días de la semana.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "HelloPx, tu recepcionista virtual con IA y voz natural" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "HelloPx | Tu recepcionista virtual con IA y voz natural",
    description:
      "Tu recepcionista virtual para consultorios y clínicas. Atiende llamadas, gestiona citas y ofrece atención a tus pacientes las 24 horas, los 7 días de la semana.",
    images: [{ url: "/opengraph-image", alt: "HelloPx, tu recepcionista virtual con IA y voz natural" }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es-MX"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
