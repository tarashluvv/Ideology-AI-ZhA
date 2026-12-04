import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ZhanaAI",
  description:
    "ZhanaAI — a trainable AI workspace: streaming chat, retrieval-augmented knowledge, and local adapter training.",
};

export const viewport: Viewport = {
  themeColor: "#4c008e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${mono.variable}`} suppressHydrationWarning>
      <body className="min-h-screen font-sans">
        {children}
        <Toaster
          position="top-center"
          theme="dark"
          toastOptions={{
            style: {
              background: "#3a006b",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#ffffff",
              borderRadius: "12px",
            },
          }}
        />
      </body>
    </html>
  );
}
