import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";

import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "OpSmith — AI-Powered Operations Platform",
  description:
    "Intelligent blackbox monitoring with automated anomaly detection, root cause analysis, and self-healing via AI-generated pull requests.",
  keywords: ["monitoring", "AI", "self-healing", "DevOps", "observability", "SRE"],
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased dark",
        GeistMono.variable,
        "font-sans",
        GeistSans.variable,
      )}
    >
      <body className="min-h-screen bg-background">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
