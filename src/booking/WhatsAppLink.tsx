"use client";

import type { ReactNode } from "react";
import { services } from "@/data/site";
import { useLanguage } from "@/lib/language";
import type { ServiceId } from "@/types";
import { track } from "./analytics";
import { buildWhatsAppUrl } from "./whatsapp";

export interface WhatsAppLinkProps {
  service: ServiceId;
  message?: string;
  source: string;
  className?: string;
  children: ReactNode;
}

export function WhatsAppLink({
  service,
  message,
  source,
  className,
  children,
}: WhatsAppLinkProps) {
  const { t } = useLanguage();
  const entry = services.find((item) => item.id === service) ?? services[services.length - 1];
  const resolvedMessage = message ?? t(entry.message);
  const href = buildWhatsAppUrl(resolvedMessage);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => track("whatsapp_click", { service, source })}
    >
      {children}
    </a>
  );
}
