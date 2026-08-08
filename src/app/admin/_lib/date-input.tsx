"use client";

import { useRef, useState } from "react";

const segmentClass =
  "rounded-md border border-zinc-300 bg-white px-2 py-2 text-center text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

function splitIso(value: string | null | undefined): [string, string, string] {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) return ["", "", ""];
  return [match[1], String(Number(match[2])), String(Number(match[3]))];
}

// Three plain-text segments (년/월/일) instead of a native <input type="date">,
// so the year is capped at 4 digits and typing the 4th digit jumps to the
// month field — native date inputs let the year segment run past 4 digits
// with no way to intercept that from JS.
export function DateInput({
  id,
  name,
  defaultValue,
}: {
  id: string;
  name: string;
  defaultValue?: string | null;
}) {
  const [initialYear, initialMonth, initialDay] = splitIso(defaultValue);
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [day, setDay] = useState(initialDay);

  const yearRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const dayRef = useRef<HTMLInputElement>(null);

  const isoValue =
    year.length === 4 && month && day
      ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
      : "";

  return (
    <div className="flex items-center gap-1">
      <input
        ref={yearRef}
        id={id}
        type="text"
        inputMode="numeric"
        placeholder="YYYY"
        maxLength={4}
        value={year}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
          setYear(digits);
          if (digits.length === 4) monthRef.current?.focus();
        }}
        className={`${segmentClass} w-16`}
        aria-label="년"
      />
      <span className="text-zinc-400">-</span>
      <input
        ref={monthRef}
        type="text"
        inputMode="numeric"
        placeholder="MM"
        maxLength={2}
        value={month}
        onChange={(event) => {
          let digits = event.target.value.replace(/\D/g, "").slice(0, 2);
          if (digits.length === 2 && Number(digits) > 12) digits = "12";
          setMonth(digits);
          if (digits.length === 2) dayRef.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === "Backspace" && month === "") {
            yearRef.current?.focus();
          }
        }}
        className={`${segmentClass} w-12`}
        aria-label="월"
      />
      <span className="text-zinc-400">-</span>
      <input
        ref={dayRef}
        type="text"
        inputMode="numeric"
        placeholder="DD"
        maxLength={2}
        value={day}
        onChange={(event) => {
          let digits = event.target.value.replace(/\D/g, "").slice(0, 2);
          if (digits.length === 2 && Number(digits) > 31) digits = "31";
          setDay(digits);
        }}
        onKeyDown={(event) => {
          if (event.key === "Backspace" && day === "") {
            monthRef.current?.focus();
          }
        }}
        className={`${segmentClass} w-12`}
        aria-label="일"
      />
      <input type="hidden" name={name} value={isoValue} />
    </div>
  );
}
