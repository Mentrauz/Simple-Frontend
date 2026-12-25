import "./globals.css"
import type React from "react"
import type { Metadata } from "next"
import { archivo, mono } from "@/components/exploded/fonts"
import Nav from "@/components/site/Nav"
import SmoothScroll from "@/components/site/SmoothScroll"

export const metadata: Metadata = {
  title: "Soumya Singh, web developer in Bengaluru",
  description: "Projects, interface experiments and contact details of Soumya Singh, a web developer in Bengaluru.",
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
        {children}
      </body>
    </html>
  )
}
