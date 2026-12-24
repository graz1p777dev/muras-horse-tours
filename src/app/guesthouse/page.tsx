import type { Metadata } from "next";
import { Cursor } from "@/components/Cursor";
import { Footer } from "@/components/Footer";
import { Guesthouse } from "@/components/guesthouse/Guesthouse";
import { Header } from "@/components/Header";
import { Reveal } from "@/components/Reveal";
import { guesthouse, guesthousePhotos } from "@/data/guesthouse";
import { JsonLd } from "@/components/JsonLd";
import { site } from "@/data/site";
import { guesthouseData } from "@/data/structured";

const { title, description } = guesthouse.meta;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/guesthouse" },
  openGraph: {
    url: "/guesthouse",
    locale: "en_US",
    title,
    description,
    siteName: site.name,
    type: "website",
    images: [{ url: guesthousePhotos.table.src, alt: guesthousePhotos.table.alt.en }],
  },
};

export default function GuesthousePage() {
  return (
    <>
      <JsonLd data={guesthouseData} />
      <Header base="/" />
      <main id="main">
        <Guesthouse />
      </main>
      <Footer base="/" />
      <Reveal />
      <Cursor />
    </>
  );
}
