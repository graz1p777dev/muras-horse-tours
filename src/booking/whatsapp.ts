import { copy } from "@/data/copy";
import { services, site } from "@/data/site";
import type { Lang, ServiceId } from "@/types";

export interface EnquiryMessageInput {
  name: string;
  date: string;
  guests: number;
  service: ServiceId;
  message?: string;
  lang: Lang;
}

export interface EnquiryValidationInput {
  name: string;
  date: string;
  guests: number | string;
}

export type EnquiryField = "name" | "date" | "guests";
export type EnquiryErrors = Partial<Record<EnquiryField, true>>;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const INTEGER_RE = /^\d+$/;

function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseGuests(value: number | string): number {
  if (typeof value === "number") return value;
  const trimmed = value.trim();
  if (!INTEGER_RE.test(trimmed)) return Number.NaN;
  return Number(trimmed);
}

export function todayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildWhatsAppUrl(message: string, number: string = site.whatsappNumber): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildEnquiryMessage({
  name,
  date,
  guests,
  service,
  message,
  lang,
}: EnquiryMessageInput): string {
  const entry = services.find((item) => item.id === service) ?? services[services.length - 1];
  const lines = [
    entry.message[lang],
    "",
    `${copy.form.service[lang]}: ${entry.label[lang]}`,
    `${copy.form.name[lang]}: ${name.trim()}`,
    `${copy.form.date[lang]}: ${date}`,
    `${copy.form.guests[lang]}: ${guests}`,
  ];

  const trimmedMessage = message?.trim();
  if (trimmedMessage) {
    lines.push("", trimmedMessage);
  }

  return lines.join("\n");
}

export function validateEnquiry(values: EnquiryValidationInput, today: string): EnquiryErrors {
  const errors: EnquiryErrors = {};

  const trimmedName = values.name.trim();
  if (trimmedName.length === 0 || trimmedName.length > 80) {
    errors.name = true;
  }

  if (!isValidIsoDate(values.date) || values.date < today) {
    errors.date = true;
  }

  const guests = parseGuests(values.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > 30) {
    errors.guests = true;
  }

  return errors;
}
