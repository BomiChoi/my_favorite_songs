"use client";

import Image from "next/image";
import { useState } from "react";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";

type ArtistOption = { id: string; name: string };
type AgencyOption = { id: string; name: string };

type AlbumFormProps = {
  formAction: (formData: FormData) => void;
  error: string | null;
  isPending: boolean;
  submitLabel: string;
  artistOptions: ArtistOption[];
  agencyOptions: AgencyOption[];
  onArtistChange?: (artistId: string) => void;
  children?: React.ReactNode;
  defaultValues?: {
    artist_id: string;
    title: string;
    album_type: string;
    album_number: number | null;
    release_date: string | null;
    cover_image_url: string | null;
    agency_id: string | null;
    distributor_id: string | null;
    country: string | null;
    remarks: string | null;
  };
};

const ALBUM_TYPE_SUGGESTIONS = ["정규", "리패키지", "미니", "싱글", "OST"];

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";
const labelClass = "text-sm text-zinc-700 dark:text-zinc-300";

export function AlbumForm({
  formAction,
  error,
  isPending,
  submitLabel,
  artistOptions,
  agencyOptions,
  onArtistChange,
  children,
  defaultValues,
}: AlbumFormProps) {
  const [isNewAgency, setIsNewAgency] = useState(false);
  const [isNewDistributor, setIsNewDistributor] = useState(false);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="artist_id" className={labelClass}>
          아티스트
        </label>
        <select
          id="artist_id"
          name="artist_id"
          required
          defaultValue={defaultValues?.artist_id ?? ""}
          onChange={(event) => onArtistChange?.(event.target.value)}
          className={inputClass}
        >
          <option value="" disabled>
            선택하세요
          </option>
          {artistOptions.map((artist) => (
            <option key={artist.id} value={artist.id}>
              {artist.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="title" className={labelClass}>
          앨범 제목
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          defaultValue={defaultValues?.title}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="album_type" className={labelClass}>
          종류
        </label>
        <input
          id="album_type"
          name="album_type"
          type="text"
          required
          list="album-type-suggestions"
          defaultValue={defaultValues?.album_type}
          className={inputClass}
        />
        <datalist id="album-type-suggestions">
          {ALBUM_TYPE_SUGGESTIONS.map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="album_number" className={labelClass}>
          번호 (예: 1집 → 1)
        </label>
        <input
          id="album_number"
          name="album_number"
          type="number"
          min={1}
          defaultValue={defaultValues?.album_number ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="release_date" className={labelClass}>
          발매일
        </label>
        <input
          id="release_date"
          name="release_date"
          type="date"
          defaultValue={defaultValues?.release_date ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="cover_image" className={labelClass}>
          앨범 커버 이미지
        </label>
        {defaultValues?.cover_image_url ? (
          <div className="relative h-24 w-24 overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800">
            <Image
              src={defaultValues.cover_image_url}
              alt="현재 앨범 커버"
              fill
              unoptimized
              className="object-cover"
            />
          </div>
        ) : null}
        <input
          id="cover_image"
          name="cover_image"
          type="file"
          accept="image/*"
          className="text-sm text-zinc-700 dark:text-zinc-300"
        />
        <span className="text-xs text-zinc-500 dark:text-zinc-500">
          {defaultValues
            ? "새 이미지를 선택하면 기존 커버가 교체됩니다. (5MB 이하)"
            : "선택하지 않으면 커버 없이 등록됩니다. (5MB 이하)"}
        </span>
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
        <label htmlFor="distributor_id" className={labelClass}>
          발매사
        </label>
        <select
          id="distributor_id"
          name="distributor_id"
          defaultValue={defaultValues?.distributor_id ?? ""}
          onChange={(event) =>
            setIsNewDistributor(event.target.value === NEW_OPTION_VALUE)
          }
          className={inputClass}
        >
          <option value="">선택 안함</option>
          {agencyOptions.map((agency) => (
            <option key={agency.id} value={agency.id}>
              {agency.name}
            </option>
          ))}
          <option value={NEW_OPTION_VALUE}>+ 새 회사 추가</option>
        </select>
      </div>

      {isNewDistributor ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="new_distributor_name" className={labelClass}>
            새 발매사 이름
          </label>
          <input
            id="new_distributor_name"
            name="new_distributor_name"
            type="text"
            required
            className={inputClass}
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-1">
        <label htmlFor="country" className={labelClass}>
          발매국가
        </label>
        <input
          id="country"
          name="country"
          type="text"
          defaultValue={defaultValues?.country ?? ""}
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

      {children}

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
