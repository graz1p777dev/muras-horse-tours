import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { connectFilm } from "./film";
import { master } from "./master";
import { DOCUMENT_SECTIONS, TOTAL_LENGTH } from "./timeline";

/** The only place that listens to scrolling. */
export function useMasterScroll(journey: RefObject<HTMLElement | null>, enabled: boolean, playsFilm: boolean) {
  useEffect(() => {
    if (!enabled || !journey.current) return;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const lenis = new Lenis({ anchors: true, lerp: 0.09 });
    lenis.on("scroll", ScrollTrigger.update);
    const film = playsFilm ? connectFilm(lenis) : null;
    const tick = (time: number) => {
      film?.tick();
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const triggers = [
      ScrollTrigger.create({
        trigger: journey.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => master.setPosition(self.progress * TOTAL_LENGTH),
        onRefresh: (self) => master.setPosition(self.progress * TOTAL_LENGTH),
      }),
      ...DOCUMENT_SECTIONS.flatMap((id) => {
        const element = document.getElementById(id);
        if (!element) return [];
        return ScrollTrigger.create({
          trigger: element,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            master.setDocumentProgress(id, self.progress);
            element.style.setProperty("--progress", self.progress.toFixed(4));
          },
        });
      }),
    ];

    return () => {
      triggers.forEach((trigger) => trigger.kill());
      gsap.ticker.remove(tick);
      film?.disconnect();
      lenis.destroy();
    };
  }, [journey, enabled, playsFilm]);
}
