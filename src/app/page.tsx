import { Home } from "@/components/Home";
import { JsonLd } from "@/components/JsonLd";
import { homeData } from "@/data/structured";

/** The journey plays as a video up to the yurts. */
export default function FilmPage() {
  return (
    <>
      <JsonLd data={homeData} />
      <Home mode="film" />
    </>
  );
}
