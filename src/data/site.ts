import type { Localized, SectionId, ServiceId } from "@/types";

export const site = {
  name: "MURAS Horse Tours",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://muras-horse-tours.vercel.app",
  /**
   * Owner's WhatsApp in international format, digits only (e.g. 996XXXXXXXXX).
   * Empty until the owner supplies it: links then open WhatsApp's own contact picker.
   */
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),
  email: "",
  /** Hoofbeats, nature and music on the journey. Set to true to bring them back together with their button. */
  sound: false,
  /** Song-Kol lake itself (public geography). Not the guest house. */
  lake: { lat: 41.84, lng: 75.13 },
  /** Set when the owner supplies real coordinates. */
  guestHouse: null as { lat: number; lng: number } | null,
  /**
   * Pages of the guest house on booking sites, in the order of the buttons. An empty url shows the
   * button as "coming soon"; add Airbnb and others as further lines.
   */
  bookingSites: [{ name: "Booking.com", url: "" }],
  /** Review platform profiles. Empty until the owner supplies them. */
  reviewLinks: [] as { label: string; url: string }[],
};

/** `page` opens a page of its own; the others are places on the main page. */
export const navigation: { id: SectionId | "guesthouse"; page?: string; label: Localized }[] = [
  { id: "tours", label: { en: "Tours", ru: "Туры" } },
  { id: "camp", label: { en: "Yurts", ru: "Юрты" } },
  { id: "guesthouse", page: "/guesthouse", label: { en: "Guesthouse", ru: "Гестхаус" } },
  { id: "reviews", label: { en: "Guests", ru: "Гости" } },
  { id: "about", label: { en: "Who we are", ru: "Кто мы" } },
  { id: "contact", label: { en: "Contact", ru: "Контакты" } },
];

export const services: { id: ServiceId; label: Localized; message: Localized }[] = [
  {
    id: "horse-tour",
    label: { en: "Horse riding tour", ru: "Конный тур" },
    message: { en: "Hello! I would like to book a horse riding tour.", ru: "Здравствуйте! Хочу забронировать конный тур." },
  },
  {
    id: "private-tour",
    label: { en: "Private tour", ru: "Индивидуальный тур" },
    message: { en: "Hello! I would like to arrange a private tour.", ru: "Здравствуйте! Хочу организовать индивидуальный тур." },
  },
  {
    id: "accommodation",
    label: { en: "Accommodation", ru: "Проживание" },
    message: { en: "Hello! I would like to book a place to stay.", ru: "Здравствуйте! Хочу забронировать проживание." },
  },
  {
    id: "general",
    label: { en: "General enquiry", ru: "Общий вопрос" },
    message: { en: "Hello! I have a question about MURAS Horse Tours.", ru: "Здравствуйте! У меня вопрос о MURAS Horse Tours." },
  },
];
