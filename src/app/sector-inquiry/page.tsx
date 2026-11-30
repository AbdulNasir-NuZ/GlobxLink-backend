import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sector-Based Procurement Inquiry | GlobxLink",
  description: "Build a sector-based supplier inquiry for GlobxLink procurement.",
};

export default function SectorInquiryPage() {
  return (
    <main className="prototype-page">
      <iframe
        title="GlobxLink sector-based procurement inquiry"
        src="/sector-inquiry.html"
      />
    </main>
  );
}
