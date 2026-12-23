export type AnalyticsEvent =
  | "whatsapp_click"
  | "service_selected"
  | "enquiry_submitted"
  | "accommodation_interest";

export type AnalyticsDetail = Record<string, string | number>;

export interface DataLayerEntry {
  event: AnalyticsEvent;
  [key: string]: string | number;
}

declare global {
  interface Window {
    dataLayer?: DataLayerEntry[];
  }
}

export function track(event: AnalyticsEvent, detail: AnalyticsDetail): void {
  if (typeof window === "undefined") return;
  const layer = (window.dataLayer ??= []);
  layer.push({ ...detail, event });
}
