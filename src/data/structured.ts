import { copy } from "./copy";
import { guesthouse, guesthousePhotos } from "./guesthouse";
import { site } from "./site";
import { tours } from "./tours";

/**
 * What search engines read about the business (schema.org). Built from the same data as the page, so
 * both always say the same. No phone, address or rating until the family gives them.
 */
const address = { "@type": "PostalAddress", addressCountry: "KG" };
const telephone = site.whatsappNumber ? `+${site.whatsappNumber}` : undefined;
const business = `${site.url}/#business`;

export const homeData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: site.name, url: site.url, inLanguage: ["en", "ru"] },
    {
      "@type": "TravelAgency",
      "@id": business,
      name: site.name,
      url: site.url,
      description: copy.meta.description,
      image: `${site.url}/media/images/ride-lake.webp`,
      telephone,
      address,
      areaServed: { "@type": "LakeBodyOfWater", name: "Song-Kol", geo: { "@type": "GeoCoordinates", latitude: site.lake.lat, longitude: site.lake.lng } },
      knowsLanguage: ["en", "ru", "ky"],
    },
    ...tours.map((tour) => ({
      "@type": "TouristTrip",
      name: tour.name.en,
      description: tour.summary.en,
      url: `${site.url}/#tour-${tour.id}`,
      image: `${site.url}${tour.photos[0].src}`,
      touristType: "Horse riding",
      provider: { "@id": business },
      offers: tour.prices.flatMap(({ price }) =>
        price ? [{ "@type": "Offer", price: price.amount, priceCurrency: price.currency, description: `${price.about ? "about, " : ""}${price.unit.en}` }] : [],
      ),
    })),
  ],
};

export const guesthouseData = {
  "@context": "https://schema.org",
  "@type": "LodgingBusiness",
  name: "MURAS guest house",
  url: `${site.url}/guesthouse`,
  description: guesthouse.meta.description,
  image: `${site.url}${guesthousePhotos.table.src}`,
  telephone,
  address,
  parentOrganization: { "@id": business },
};
