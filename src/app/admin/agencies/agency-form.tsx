"use client";

import { DateInput } from "@/app/admin/_lib/date-input";

type AgencyFormProps = {
  formAction: (formData: FormData) => void;
  error: string | null;
  isPending: boolean;
  submitLabel: string;
  defaultValues?: {
    name: string;
    ceo: string | null;
    founded_date: string | null;
  };
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";
const labelClass = "text-sm text-zinc-700 dark:text-zinc-300";

export function AgencyForm({
  formAction,
  error,
  isPending,
  submitLabel,
  defaultValues,
}: AgencyFormProps) {
  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className={labelClass}>
          회사명
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          defaultValue={defaultValues?.name}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="ceo" className={labelClass}>
          대표
        </label>
        <input
          id="ceo"
          name="ceo"
          type="text"
          defaultValue={defaultValues?.ceo ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="founded_date" className={labelClass}>
          설립일
        </label>
        <DateInput
          id="founded_date"
          name="founded_date"
          defaultValue={defaultValues?.founded_date}
        />
      </div>

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-black px-4 py-2 text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
      >
        {isPending ? "저장 중..." : submitLabel}
      </button>
    </form>
  );
}
