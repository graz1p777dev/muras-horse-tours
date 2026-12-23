import type { Localized, SectionId, ServiceId } from "@/types";

export const site = {
  name: "MURAS Horse Tours",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /**
   * Owner's WhatsApp in international format, digits only (e.g. 996XXXXXXXXX).
   * Empty until the owner supplies it: links then open WhatsApp's own contact picker.
   */
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),
  email: "",
  /** Song-Kol lake itself (public geography). Not the guest house. */
  lake: { lat: 41.84, lng: 75.13 },
  /** Set when the owner supplies real coordinates. */
  guestHouse: null as { lat: number; lng: number } | null,
  /** Review platform profiles. Empty until the owner supplies them. */
  reviewLinks: [] as { label: string; url: string }[],
};

export const navigation: { id: SectionId; label: Localized }[] = [
  { id: "tours", label: { en: "Tours", ru: "Туры" } },
  { id: "camp", label: { en: "Stay", ru: "Жильё" } },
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
    id: "group-tour",
    label: { en: "Group tour", ru: "Групповой тур" },
    message: { en: "Hello! I would like to book a group tour.", ru: "Здравствуйте! Хочу забронировать групповой тур." },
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
