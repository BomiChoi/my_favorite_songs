"use client";

import { SEASON_LABEL, SONG_KEY_OPTIONS } from "@/lib/labels";

type SongFormProps = {
  formAction: (formData: FormData) => void;
  error: string | null;
  isPending: boolean;
  submitLabel: string;
  artistOptions: { id: string; name: string }[];
  children?: React.ReactNode;
  defaultValues?: {
    title: string;
    artist_id: string;
    lyrics: string | null;
    song_key: string | null;
    bpm: number | null;
    genre: string | null;
    season: string | null;
    refreshing_dark_score: number | null;
    exciting_wistful_score: number | null;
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
  children,
  defaultValues,
}: SongFormProps) {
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
          min={1}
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

      <div className="flex flex-col gap-1">
        <label htmlFor="season" className={labelClass}>
          계절
        </label>
        <select
          id="season"
          name="season"
          defaultValue={defaultValues?.season ?? ""}
          className={inputClass}
        >
          <option value="">없음</option>
          {Object.entries(SEASON_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="refreshing_dark_score" className={labelClass}>
          청량-다크 점수 (-50~50, 양수: 청량 / 음수: 다크)
        </label>
        <input
          id="refreshing_dark_score"
          name="refreshing_dark_score"
          type="number"
          min={-50}
          max={50}
          defaultValue={defaultValues?.refreshing_dark_score ?? ""}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="exciting_wistful_score" className={labelClass}>
          신남-아련 점수 (-50~50, 양수: 신남 / 음수: 아련)
        </label>
        <input
          id="exciting_wistful_score"
          name="exciting_wistful_score"
          type="number"
          min={-50}
          max={50}
          defaultValue={defaultValues?.exciting_wistful_score ?? ""}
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
