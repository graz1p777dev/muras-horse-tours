import type { Metadata, Viewport } from "next";
import { Forum, Golos_Text } from "next/font/google";
import { copy } from "@/data/copy";
import { site } from "@/data/site";
import { LanguageProvider } from "@/lib/language";
import { THEME_SCRIPT } from "@/lib/themeScript";
import "@/styles/globals.css";

const forum = Forum({
  weight: "400",
  subsets: ["latin", "cyrillic"],
  variable: "--font-forum",
  display: "swap",
});

const golos = Golos_Text({
  subsets: ["latin", "cyrillic"],
  variable: "--font-golos",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: copy.meta.title,
  description: copy.meta.description,
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    locale: "en_US",
    title: copy.meta.title,
    description: copy.meta.description,
    siteName: site.name,
    type: "website",
    images: [
      {
        url: "/media/posters/muras-horse.webp",
        alt: copy.hero.imageAlt.en,
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#141517",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${forum.variable} ${golos.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
