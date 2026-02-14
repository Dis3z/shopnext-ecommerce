import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";

import { Header } from "@/components/Header";
import { CartProvider } from "@/context/CartContext";
import { Toaster } from "@/components/ui/toaster";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const calSans = localFont({
  src: "../fonts/CalSans-SemiBold.woff2",
  variable: "--font-cal-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ShopNext | Modern E-Commerce",
    template: "%s | ShopNext",
  },
  description:
    "Discover premium products at ShopNext. A modern e-commerce experience with fast shipping, secure payments, and excellent customer service.",
  keywords: [
    "e-commerce",
    "online store",
    "shop",
    "next.js",
    "react",
    "typescript",
  ],
  authors: [{ name: "Nicolas Lumbert" }],
  creator: "Nicolas Lumbert",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: "ShopNext",
    title: "ShopNext | Modern E-Commerce",
    description:
      "Discover premium products at ShopNext. A modern e-commerce experience.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "ShopNext",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ShopNext | Modern E-Commerce",
    description:
      "Discover premium products at ShopNext. A modern e-commerce experience.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${calSans.variable} font-sans antialiased`}
      >
        <CartProvider>
          <div className="relative flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <footer className="border-t bg-muted/40">
              <div className="container flex flex-col items-center gap-4 py-10 md:h-24 md:flex-row md:justify-between md:py-0">
                <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
                  &copy; {new Date().getFullYear()} ShopNext. All rights
                  reserved. Built by{" "}
                  <a
                    href="https://github.com/nicolaslumbert"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium underline underline-offset-4 hover:text-primary"
                  >
                    Nicolas Lumbert
                  </a>
                  .
                </p>
                <div className="flex items-center gap-4">
                  <a
                    href="/terms"
                    className="text-sm text-muted-foreground hover:text-primary"
                  >
                    Terms
                  </a>
                  <a
                    href="/privacy"
                    className="text-sm text-muted-foreground hover:text-primary"
                  >
                    Privacy
                  </a>
                </div>
              </div>
            </footer>
          </div>
          <Toaster />
        </CartProvider>
      </body>
    </html>
  );
}
