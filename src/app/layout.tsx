import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VRAP — Vendor Risk Assessment Portal",
  description:
    "Traceable, evidence led third party risk assessment: intake, questionnaires, evidence freshness, explainable scoring, resilience readiness, actions, and reassessment.",
  openGraph: {
    title: "VRAP — Vendor Risk Assessment Portal",
    description:
      "Traceable, evidence led third party risk assessment with explainable scoring and human accountability.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#000000] text-zinc-100 antialiased selection:bg-teal-400/30">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#181818] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-teal-300 focus:ring-2 focus:ring-teal-400"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
