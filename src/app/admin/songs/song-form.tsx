"use client";

import { useState } from "react";

import { SONG_KEY_OPTIONS } from "@/lib/labels";

type CategoryOption = { id: string; name: string; classification: string };
type AttributeOption = { id: string; name: string };

type SongFormProps = {
  formAction: (formData: FormData) => void;
  error: string | null;
  isPending: boolean;
  submitLabel: string;
  artistOptions: { id: string; name: string }[];
  categoryOptions: CategoryOption[];
  attributeOptions: AttributeOption[];
  children?: React.ReactNode;
  defaultValues?: {
    title: string;
    artist_id: string;
    lyrics: string | null;
    song_key: string | null;
    bpm: number | null;
    genre: string | null;
    remarks: string | null;
    music_video_url: string | null;
    categoryIds: string[];
    scoresByAttributeId: Record<string, number>;
  };
};

const GENRE_SUGGESTIONS = [
  "댄스",
  "R&B/Soul",
  "발라드",
  "랩/힙합",
  "일렉트로니카",
  "J-POP",
];

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";
const labelClass = "text-sm text-zinc-700 dark:text-zinc-300";

export function SongForm({
  formAction,
  error,
  isPending,
  submitLabel,
  artistOptions,
  categoryOptions,
  attributeOptions,
  children,
  defaultValues,
}: SongFormProps) {
  const [isNewCategory, setIsNewCategory] = useState(false);
  const classificationGroups = [
    ...new Set(categoryOptions.map((category) => category.classification)),
  ];

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className={labelClass}>
          곡 제목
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
        <label htmlFor="artist_id" className={labelClass}>
          아티스트
        </label>
        <select
          id="artist_id"
          name="artist_id"
          required
          defaultValue={defaultValues?.artist_id ?? ""}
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
        <label htmlFor="song_key" className={labelClass}>
          조성
        </label>
        <select
          id="song_key"
          name="song_key"
          defaultValue={defaultValues?.song_key ?? ""}
          className={inputClass}
        >
          <option value="">없음</option>
          {defaultValues?.song_key &&
          !SONG_KEY_OPTIONS.includes(defaultValues.song_key) ? (
            <option value={defaultValues.song_key}>
              {defaultValues.song_key}
            </option>
          ) : null}
          {SONG_KEY_OPTIONS.map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="bpm" className={labelClass}>
          BPM
        </label>
        <input
          id="bpm"
          name="bpm"
          type="number"
          min={0}
          step="any"
          defaultValue={defaultValues?.bpm ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="genre" className={labelClass}>
          장르
        </label>
        <input
          id="genre"
          name="genre"
          type="text"
          list="genre-suggestions"
          defaultValue={defaultValues?.genre ?? ""}
          className={inputClass}
        />
        <datalist id="genre-suggestions">
          {GENRE_SUGGESTIONS.map((genre) => (
            <option key={genre} value={genre} />
          ))}
        </datalist>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className={labelClass}>카테고리 (복수 선택 가능)</legend>
        {classificationGroups.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            등록된 카테고리가 없습니다.
          </p>
        ) : (
          classificationGroups.map((classification) => (
            <div key={classification} className="flex flex-col gap-1">
              <p className="text-xs text-zinc-500 dark:text-zinc-500">
                {classification}
              </p>
              <div className="flex flex-wrap gap-3">
                {categoryOptions
                  .filter((category) => category.classification === classification)
                  .map((category) => (
                    <label
                      key={category.id}
                      className="flex items-center gap-1.5 text-sm text-zinc-700 dark:text-zinc-300"
                    >
                      <input
                        type="checkbox"
                        name="category_ids"
                        value={category.id}
                        defaultChecked={defaultValues?.categoryIds?.includes(
                          category.id,
                        )}
                      />
                      {category.name}
                    </label>
                  ))}
              </div>
            </div>
          ))
        )}
        <label className="flex items-center gap-1.5 text-sm text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={isNewCategory}
            onChange={(event) => setIsNewCategory(event.target.checked)}
          />
          + 새 카테고리 추가
        </label>
        {isNewCategory ? (
          <div className="flex flex-col gap-1">
            <label htmlFor="new_category_name" className={labelClass}>
              새 카테고리명
            </label>
            <input
              id="new_category_name"
              name="new_category_name"
              type="text"
              required
              className={inputClass}
            />
            <label htmlFor="new_category_classification" className={labelClass}>
              새 분류
            </label>
            <input
              id="new_category_classification"
              name="new_category_classification"
              type="text"
              required
              placeholder="예: 계절"
              className={inputClass}
            />
          </div>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className={labelClass}>속성 점수 (-50~50)</legend>
        {attributeOptions.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            등록된 속성이 없습니다.
          </p>
        ) : (
          attributeOptions.map((attribute) => (
            <div key={attribute.id} className="flex flex-col gap-1">
              <label htmlFor={`score_${attribute.id}`} className={labelClass}>
                {attribute.name}
              </label>
              <input
                id={`score_${attribute.id}`}
                name={`score_${attribute.id}`}
                type="number"
                min={-50}
                max={50}
                defaultValue={
                  defaultValues?.scoresByAttributeId?.[attribute.id] ?? ""
                }
                className={inputClass}
              />
            </div>
          ))
        )}
      </fieldset>

      <div className="flex flex-col gap-1">
        <label htmlFor="music_video_url" className={labelClass}>
          뮤직비디오 링크 (유튜브)
        </label>
        <input
          id="music_video_url"
          name="music_video_url"
          type="url"
          placeholder="https://www.youtube.com/watch?v=..."
          defaultValue={defaultValues?.music_video_url ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="lyrics" className={labelClass}>
          가사
        </label>
        <textarea
          id="lyrics"
          name="lyrics"
          rows={6}
          defaultValue={defaultValues?.lyrics ?? ""}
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
