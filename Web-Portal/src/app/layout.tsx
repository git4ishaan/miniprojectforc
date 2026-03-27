import type { Metadata } from "next";
import { Wix_Madefor_Display, DM_Sans, DM_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const wixMadeforDisplay = Wix_Madefor_Display({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Campus Distributed Computing System",
  description: "Your campus supercomputer, finally online.",
  /** Favicon: `src/app/icon.svg` — compact mark from `public/computelink_cdcs_logo.html`. Static copy: `/favicon.svg`. */
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml", sizes: "48x48" }],
  },
};

import { ClerkProvider } from "@clerk/nextjs";
import { dark } from '@clerk/themes';
import ConvexClientProvider from "../components/ConvexClientProvider";


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider appearance={{ baseTheme: dark }}>
      <html lang="en">
        <body className={cn(
          wixMadeforDisplay.variable,
          dmSans.variable,
          dmMono.variable,
          "antialiased min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]"
        )}>
          <ConvexClientProvider>
            {children}
          </ConvexClientProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
