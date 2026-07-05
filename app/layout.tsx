import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://signalforge-guardian.pages.dev"),
  title: "SignalForge Guardian | Runtime Trust Infrastructure",
  description: "Guardian validates QA, security and AI boundaries before production and tells teams whether they can safely deploy.",
  icons: {
    icon: "/brand/favicon.png"
  },
  openGraph: {
    title: "SignalForge Guardian",
    description: "Deploy with evidence, not assumptions. Runtime Trust Infrastructure for QA, Security, AI Validation and Release Intelligence.",
    images: ["/brand/og-image.png"]
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
