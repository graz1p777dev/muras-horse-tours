import { Journey, type JourneyMode } from "@/cinematic/Journey";
import { AboutSection } from "@/components/AboutSection";
import { ContactSection } from "@/components/ContactSection";
import { Cursor } from "@/components/Cursor";
import { Footer } from "@/components/Footer";
import { GuesthouseSection } from "@/components/GuesthouseSection";
import { Header } from "@/components/Header";
import { LocationSection } from "@/components/LocationSection";
import { Reveal } from "@/components/Reveal";
import { ReviewsSection } from "@/components/ReviewsSection";
import { ToursSection } from "@/components/ToursSection";

/** The whole page. The two addresses differ only in how the journey moves. */
export function Home({ mode }: { mode: JourneyMode }) {
  return (
    <>
      <Header />
      <main>
        <Journey mode={mode} />
        <ToursSection />
        <GuesthouseSection />
        <ReviewsSection />
        <AboutSection />
        <LocationSection />
        <ContactSection />
      </main>
      <Footer />
      <Reveal />
      <Cursor />
    </>
  );
}
