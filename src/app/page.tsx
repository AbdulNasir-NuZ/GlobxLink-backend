import Image from "next/image";

export default function Home() {
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <Image alt="GlobxLink" height={85} priority src="/globxlink-logo.png" width={170} />
      <h1>GlobxLink Backend API</h1>
      <p>API service is running. Public and internal routes are available under <code>/api</code>.</p>
    </main>
  );
}
