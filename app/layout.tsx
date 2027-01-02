import "./globals.css"
import type React from "react"
import type { Metadata } from "next"
import { archivo, mono } from "@/components/exploded/fonts"
import Backdrop from "@/components/site/Backdrop"
import Nav from "@/components/site/Nav"
import SmoothScroll from "@/components/site/SmoothScroll"
import { SITE_URL } from "@/lib/site"

export const metadata: Metadata = {
  title: "Soumya Singh, web developer in Bengaluru",
  description: "Projects, interface experiments and contact details of Soumya Singh, a web developer in Bengaluru.",
  metadataBase: new URL(SITE_URL),
  // Title and description are filled in from the fields above, and the X card from these.
  openGraph: {
    type: "website",
    siteName: "Soumya Singh",
    images: [{ url: "/og/home.jpg", width: 1200, height: 630, alt: "Soumya Singh's portfolio homepage: I build interfaces you can take apart" }],
  },
  twitter: { card: "summary_large_image" },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={archivo.className} style={{ "--x-mono": mono.style.fontFamily } as React.CSSProperties}>
        <SmoothScroll />
        <Nav />
        <Backdrop />
        {children}
      </body>
    </html>
  )
}
