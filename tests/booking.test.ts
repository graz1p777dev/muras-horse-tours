import { describe, expect, it, vi } from "vitest";
import { track } from "@/booking/analytics";
import { buildEnquiryMessage, buildWhatsAppUrl, validateEnquiry } from "@/booking/whatsapp";
import { copy } from "@/data/copy";
import { services } from "@/data/site";

describe("buildWhatsAppUrl", () => {
  it("encodes newlines, Cyrillic, ampersands and plus signs", () => {
    const message = "Привет!\nТур: Сон-Куль & горы\n2+1 гостей";
    const url = buildWhatsAppUrl(message, "996700123456");

    expect(url.startsWith("https://wa.me/996700123456?text=")).toBe(true);
    expect(url).toContain("%0A");
    expect(url).toContain("%26");
    expect(url).toContain("%2B");
    expect(url).toContain(encodeURIComponent("Привет!"));
    expect(new URL(url).searchParams.get("text")).toBe(message);
  });

  it("omits the number segment when the number is empty", () => {
    const url = buildWhatsAppUrl("Hello & welcome", "");
    expect(url).toBe("https://wa.me/?text=Hello%20%26%20welcome");
  });

  it("strips non-digit formatting characters from the phone number", () => {
    const url = buildWhatsAppUrl("Hi", "+996 (700) 123-456");
    expect(url).toBe("https://wa.me/996700123456?text=Hi");
  });
});

describe("validateEnquiry", () => {
  const today = "2026-07-15";

  it("accepts valid values at boundary conditions", () => {
    expect(
      validateEnquiry(
        { name: "A", date: today, guests: 1 },
        today,
      ),
    ).toEqual({});

    expect(
      validateEnquiry(
        { name: `  ${"a".repeat(80)}  `, date: "2026-09-01", guests: 30 },
        today,
      ),
    ).toEqual({});

    expect(
      validateEnquiry(
        { name: "Amina", date: "2028-02-29", guests: "12" },
        "2028-02-01",
      ),
    ).toEqual({});
  });

  it("rejects blank and overlong names", () => {
    expect(validateEnquiry({ name: "", date: today, guests: 2 }, today)).toEqual({ name: true });
    expect(validateEnquiry({ name: "   \t  ", date: today, guests: 2 }, today)).toEqual({ name: true });
    expect(validateEnquiry({ name: "a".repeat(81), date: today, guests: 2 }, today)).toEqual({
      name: true,
    });
  });

  it("rejects past, malformed and non-existent dates", () => {
    expect(validateEnquiry({ name: "Amina", date: "", guests: 2 }, today)).toEqual({ date: true });
    expect(validateEnquiry({ name: "Amina", date: "2026-07-14", guests: 2 }, today)).toEqual({
      date: true,
    });
    expect(validateEnquiry({ name: "Amina", date: "15-07-2026", guests: 2 }, today)).toEqual({
      date: true,
    });
    expect(validateEnquiry({ name: "Amina", date: "2026-7-15", guests: 2 }, today)).toEqual({
      date: true,
    });
    expect(validateEnquiry({ name: "Amina", date: "2026-02-29", guests: 2 }, "2026-01-01")).toEqual({
      date: true,
    });
    expect(validateEnquiry({ name: "Amina", date: "2026-04-31", guests: 2 }, "2026-01-01")).toEqual({
      date: true,
    });
  });

  it("rejects guests outside integers 1..30", () => {
    for (const invalid of [0, -1, 31, 2.5, Number.NaN, "", " ", "0", "31", "2.5", "abc"]) {
      expect(validateEnquiry({ name: "Amina", date: today, guests: invalid }, today)).toEqual({
        guests: true,
      });
    }
  });

  it("returns all invalid fields at once", () => {
    expect(validateEnquiry({ name: " ", date: "2026-01-01", guests: 0 }, today)).toEqual({
      name: true,
      date: true,
      guests: true,
    });
  });
});

describe("buildEnquiryMessage", () => {
  it("builds a readable multi-line English message using copy.form and services", () => {
    const entry = services.find((s) => s.id === "horse-tour");
    expect(entry).toBeDefined();
    if (!entry) return;
    const text = buildEnquiryMessage({
      name: "  Amina  ",
      date: "2026-07-20",
      guests: 3,
      service: "horse-tour",
      message: "We arrive in the morning.",
      lang: "en",
    });

    expect(text).toContain(entry.message.en);
    expect(text).toContain(`${copy.form.service.en}: ${entry.label.en}`);
    expect(text).toContain(`${copy.form.name.en}: Amina`);
    expect(text).toContain(`${copy.form.date.en}: 2026-07-20`);
    expect(text).toContain(`${copy.form.guests.en}: 3`);
    expect(text).toContain("We arrive in the morning.");
    expect(text.split("\n").length).toBeGreaterThanOrEqual(6);
  });

  it("builds a readable multi-line Russian message and omits blank optional messages", () => {
    const entry = services.find((s) => s.id === "accommodation");
    expect(entry).toBeDefined();
    if (!entry) return;
    const text = buildEnquiryMessage({
      name: "Амина",
      date: "2026-08-05",
      guests: 2,
      service: "accommodation",
      message: "   ",
      lang: "ru",
    });

    expect(text).toContain(entry.message.ru);
    expect(text).toContain(`${copy.form.service.ru}: ${entry.label.ru}`);
    expect(text).toContain(`${copy.form.name.ru}: Амина`);
    expect(text).toContain(`${copy.form.date.ru}: 2026-08-05`);
    expect(text).toContain(`${copy.form.guests.ru}: 2`);
    expect(text.endsWith(`${copy.form.guests.ru}: 2`)).toBe(true);
  });
});

describe("track", () => {
  it("is a safe no-op when window is undefined", () => {
    expect(() => track("whatsapp_click", { service: "general", source: "footer" })).not.toThrow();
  });

  it("creates window.dataLayer when missing and pushes event entries", () => {
    const fakeWindow: { dataLayer?: Array<Record<string, string | number>> } = {};
    vi.stubGlobal("window", fakeWindow);
    try {
      track("whatsapp_click", { service: "horse-tour", source: "header" });
      track("enquiry_submitted", { service: "private-tour", guests: 4 });

      expect(fakeWindow.dataLayer).toEqual([
        { event: "whatsapp_click", service: "horse-tour", source: "header" },
        { event: "enquiry_submitted", service: "private-tour", guests: 4 },
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
