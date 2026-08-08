"use client";

import { useState } from "react";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";
import { DateInput } from "@/app/admin/_lib/date-input";
import { GENDER_LABEL } from "@/lib/labels";

type AgencyOption = { id: string; name: string };

type ArtistFormProps = {
  formAction: (formData: FormData) => void;
  error: string | null;
  isPending: boolean;
  submitLabel: string;
  agencyOptions: AgencyOption[];
  defaultValues?: {
    name: string;
    real_name: string | null;
    type: string;
    gender: string | null;
    birth_date: string | null;
    agency_id: string | null;
    debut_date: string | null;
    remarks: string | null;
    fandom: string | null;
    official_color: string | null;
    official_color_code: string | null;
    lightstick: string | null;
  };
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";
const labelClass = "text-sm text-zinc-700 dark:text-zinc-300";

export function ArtistForm({
  formAction,
  error,
  isPending,
  submitLabel,
  agencyOptions,
  defaultValues,
}: ArtistFormProps) {
  const [isNewAgency, setIsNewAgency] = useState(false);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className={labelClass}>
          이름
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
        <label htmlFor="real_name" className={labelClass}>
          본명
        </label>
        <input
          id="real_name"
          name="real_name"
          type="text"
          defaultValue={defaultValues?.real_name ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="type" className={labelClass}>
          활동유형
        </label>
        <select
          id="type"
          name="type"
          required
          defaultValue={defaultValues?.type ?? "solo"}
          className={inputClass}
        >
          <option value="solo">솔로</option>
          <option value="group">그룹</option>
          <option value="other">기타</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="gender" className={labelClass}>
          성별
        </label>
        <select
          id="gender"
          name="gender"
          defaultValue={defaultValues?.gender ?? ""}
          className={inputClass}
        >
          <option value="">선택 안함</option>
          {Object.entries(GENDER_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="birth_date" className={labelClass}>
          생일
        </label>
        <DateInput
          id="birth_date"
          name="birth_date"
          defaultValue={defaultValues?.birth_date}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="agency_id" className={labelClass}>
          기획사
        </label>
        <select
          id="agency_id"
          name="agency_id"
          defaultValue={defaultValues?.agency_id ?? ""}
          onChange={(event) =>
            setIsNewAgency(event.target.value === NEW_OPTION_VALUE)
          }
          className={inputClass}
        >
          <option value="">선택 안함</option>
          {agencyOptions.map((agency) => (
            <option key={agency.id} value={agency.id}>
              {agency.name}
            </option>
          ))}
          <option value={NEW_OPTION_VALUE}>+ 새 기획사 추가</option>
        </select>
      </div>

      {isNewAgency ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="new_agency_name" className={labelClass}>
            새 기획사 이름
          </label>
          <input
            id="new_agency_name"
            name="new_agency_name"
            type="text"
            required
            className={inputClass}
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-1">
        <label htmlFor="debut_date" className={labelClass}>
          데뷔일
        </label>
        <DateInput
          id="debut_date"
          name="debut_date"
          defaultValue={defaultValues?.debut_date}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="fandom" className={labelClass}>
          팬덤
        </label>
        <input
          id="fandom"
          name="fandom"
          type="text"
          defaultValue={defaultValues?.fandom ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="official_color" className={labelClass}>
          공식색
        </label>
        <input
          id="official_color"
          name="official_color"
          type="text"
          defaultValue={defaultValues?.official_color ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="official_color_code" className={labelClass}>
          공식색 코드
        </label>
        <input
          id="official_color_code"
          name="official_color_code"
          type="text"
          placeholder="#000000"
          defaultValue={defaultValues?.official_color_code ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="lightstick" className={labelClass}>
          응원봉
        </label>
        <input
          id="lightstick"
          name="lightstick"
          type="text"
          defaultValue={defaultValues?.lightstick ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="remarks" className={labelClass}>
          비고
        </label>
        <textarea
          id="remarks"
          name="remarks"
          rows={3}
          defaultValue={defaultValues?.remarks ?? ""}
          className={inputClass}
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
