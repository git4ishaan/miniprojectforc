import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ComputeLink brand — CDCS",
  description: "Logo variants and brand reference for the CDCS platform.",
  robots: { index: false, follow: false },
};

export default function BrandPreviewPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] p-6 md:p-10">
      <iframe
        title="ComputeLink CDCS logo reference"
        src="/computelink_cdcs_logo.html"
        className="mx-auto block w-full max-w-4xl min-h-[2200px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]"
      />
    </div>
  );
}
