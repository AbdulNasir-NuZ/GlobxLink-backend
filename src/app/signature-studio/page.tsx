import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Employee Signature Studio | GlobxLink",
  description: "Create and manage employee email signatures.",
};

export default function SignatureStudioPage() {
  return (
    <main className="prototype-page">
      <iframe
        title="GlobxLink employee signature studio"
        src="/signature-studio.html"
      />
    </main>
  );
}
