import type { Metadata, Viewport } from "next";
import { JsonLd } from "@/components/JsonLd";
import { homeData } from "@/data/structured";
import { MobileHome } from "@/mobile/MobileHome";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** The bars of the browser continue the light first screen. */
export const viewport: Viewport = { themeColor: "#ffffff" };

/** Phones get this page at the main address: see `rewrites` in next.config.ts. */
export default function PhonePage() {
  return (
    <>
      <JsonLd data={homeData} />
      <MobileHome />
    </>
  );
}
