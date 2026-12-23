import type { Metadata } from "next";
import { Home } from "@/components/Home";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** The same journey, moved by the visitor's scrolling. */
export default function ScrollPage() {
  return <Home mode="scroll" />;
}
