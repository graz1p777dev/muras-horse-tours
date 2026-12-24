import type { Metadata } from "next";
import { Cursor } from "@/components/Cursor";
import { Footer } from "@/components/Footer";
import { Guesthouse } from "@/components/guesthouse/Guesthouse";
import { Header } from "@/components/Header";
import { Reveal } from "@/components/Reveal";
import { guesthouse, guesthousePhotos } from "@/data/guesthouse";
import { site } from "@/data/site";

const { title, description } = guesthouse.meta;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/guesthouse" },
  openGraph: {
    title,
    description,
    siteName: site.name,
    type: "website",
    images: [{ url: guesthousePhotos.house.src, alt: guesthousePhotos.house.alt.en }],
  },
};

export default function GuesthousePage() {
  return (
    <>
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
