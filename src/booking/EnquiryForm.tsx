"use client";

import { type FormEvent, useId, useRef, useState, useSyncExternalStore } from "react";
import { copy } from "@/data/copy";
import { services } from "@/data/site";
import { useLanguage } from "@/lib/language";
import type { ServiceId } from "@/types";
import { track } from "./analytics";
import styles from "./EnquiryForm.module.css";
import {
  buildEnquiryMessage,
  buildWhatsAppUrl,
  type EnquiryErrors,
  todayIsoDate,
  validateEnquiry,
} from "./whatsapp";

const subscribeNoop = () => () => {};
const getServerToday = () => "";
const getClientToday = () => todayIsoDate();

export function EnquiryForm() {
  const { lang, t } = useLanguage();
  const id = useId();
  const today = useSyncExternalStore(subscribeNoop, getClientToday, getServerToday);

  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState("2");
  const [service, setService] = useState<ServiceId>(services[0].id);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<EnquiryErrors>({});

  const nameRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const guestsRef = useRef<HTMLInputElement>(null);

  const nameId = `${id}-name`;
  const nameErrorId = `${id}-name-error`;
  const dateId = `${id}-date`;
  const dateErrorId = `${id}-date-error`;
  const guestsId = `${id}-guests`;
  const guestsErrorId = `${id}-guests-error`;
  const serviceId = `${id}-service`;
  const messageId = `${id}-message`;

  function handleServiceChange(value: string) {
    const entry = services.find((item) => item.id === value);
    if (!entry) return;
    setService(entry.id);
    track("service_selected", { service: entry.id });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const currentToday = todayIsoDate();
    const nextErrors = validateEnquiry({ name, date, guests }, currentToday);
    setErrors(nextErrors);

    if (nextErrors.name) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.date) {
      dateRef.current?.focus();
      return;
    }
    if (nextErrors.guests) {
      guestsRef.current?.focus();
      return;
    }

    const guestCount = Number(guests.trim());
    const text = buildEnquiryMessage({
      name,
      date,
      guests: guestCount,
      service,
      message,
      lang,
    });
    const url = buildWhatsAppUrl(text);
    track("enquiry_submitted", { service, guests: guestCount });
    window.open(url, "_blank", "noopener");
  }

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor={nameId} className={styles.label}>
          {t(copy.form.name)}
        </label>
        <input
          ref={nameRef}
          id={nameId}
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? nameErrorId : undefined}
          className={styles.control}
        />
        {errors.name ? (
          <p id={nameErrorId} className={styles.error}>
            {t(copy.form.errors.name)}
          </p>
        ) : null}
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={dateId} className={styles.label}>
            {t(copy.form.date)}
          </label>
          <input
            ref={dateRef}
            id={dateId}
            name="date"
            type="date"
            min={today || undefined}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
            }}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby={errors.date ? dateErrorId : undefined}
            className={styles.control}
          />
          {errors.date ? (
            <p id={dateErrorId} className={styles.error}>
              {t(copy.form.errors.date)}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor={guestsId} className={styles.label}>
            {t(copy.form.guests)}
          </label>
          <input
            ref={guestsRef}
            id={guestsId}
            name="guests"
            type="number"
            inputMode="numeric"
            min={1}
            max={30}
            step={1}
            value={guests}
            onChange={(e) => {
              setGuests(e.target.value);
              if (errors.guests) setErrors((prev) => ({ ...prev, guests: undefined }));
            }}
            aria-invalid={errors.guests ? true : undefined}
            aria-describedby={errors.guests ? guestsErrorId : undefined}
            className={styles.control}
          />
          {errors.guests ? (
            <p id={guestsErrorId} className={styles.error}>
              {t(copy.form.errors.guests)}
            </p>
          ) : null}
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor={serviceId} className={styles.label}>
          {t(copy.form.service)}
        </label>
        <select
          id={serviceId}
          name="service"
          value={service}
          onChange={(e) => handleServiceChange(e.target.value)}
          className={`${styles.control} ${styles.select}`}
        >
          {services.map((item) => (
            <option key={item.id} value={item.id}>
              {t(item.label)}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label htmlFor={messageId} className={styles.label}>
          {t(copy.form.message)}
        </label>
        <textarea
          id={messageId}
          name="message"
          maxLength={500}
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={`${styles.control} ${styles.textarea}`}
        />
      </div>

      <div className={styles.actions}>
        <button type="submit" className={styles.submit}>
          {t(copy.form.submit)}
        </button>
      </div>
    </form>
  );
}
