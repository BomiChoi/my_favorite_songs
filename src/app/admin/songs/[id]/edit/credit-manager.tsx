"use client";

import { useActionState, useState } from "react";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";
import { ARTIST_TYPE_LABEL } from "@/lib/labels";

import type { CreditFormState } from "./credit-actions";

type CreditRow = {
  id: string;
  artist_id: string;
  credit_order: number;
  artistName: string;
};

const initialState: CreditFormState = { error: null };
const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export function CreditManager({
  title,
  songId,
  credits,
  artistOptions,
  addAction,
  removeAction,
}: {
  title: string;
  songId: string;
  credits: CreditRow[];
  artistOptions: { id: string; name: string }[];
  addAction: (
    songId: string,
    prevState: CreditFormState,
    formData: FormData,
  ) => Promise<CreditFormState>;
  removeAction: (songId: string, id: string) => Promise<void>;
}) {
  const boundAdd = addAction.bind(null, songId);
  const [state, formAction, isPending] = useActionState(
    boundAdd,
    initialState,
  );
  const [isNewArtist, setIsNewArtist] = useState(false);

  const sortedCredits = credits
    .slice()
    .sort((a, b) => a.credit_order - b.credit_order);

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        {title}
      </h2>

      {sortedCredits.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          등록된 {title}가 없습니다.
        </p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {sortedCredits.map((credit) => (
            <li key={credit.id} className="flex items-center gap-2">
              <span className="text-zinc-500 dark:text-zinc-500">
                {credit.credit_order}.
              </span>
              <span className="text-black dark:text-zinc-50">
                {credit.artistName}
              </span>
              <form
                action={removeAction.bind(null, songId, credit.id)}
                onSubmit={(event) => {
                  if (
                    !confirm(
                      `"${credit.artistName}"을(를) ${title}에서 제거할까요?`,
                    )
                  ) {
                    event.preventDefault();
                  }
                }}
              >
                <button
                  type="submit"
                  className="text-red-600 underline dark:text-red-400"
                >
                  제거
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-700 dark:text-zinc-300">
            아티스트
          </label>
          <select
            name="artist_id"
            required
            defaultValue=""
            onChange={(event) =>
              setIsNewArtist(event.target.value === NEW_OPTION_VALUE)
            }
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
            <option value={NEW_OPTION_VALUE}>+ 새 아티스트 추가</option>
          </select>
        </div>

        {isNewArtist ? (
          <>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-zinc-700 dark:text-zinc-300">
                새 아티스트 이름
              </label>
              <input
                name="new_artist_name"
                type="text"
                required
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-zinc-700 dark:text-zinc-300">
                활동유형
              </label>
              <select
                name="new_artist_type"
                required
                defaultValue="solo"
                className={inputClass}
              >
                {Object.entries(ARTIST_TYPE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : null}

        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-700 dark:text-zinc-300">
            순서
          </label>
          <input
            name="credit_order"
            type="number"
            min={1}
            defaultValue={sortedCredits.length + 1}
            className="w-20 rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {isPending ? "추가 중..." : "추가"}
        </button>
      </form>

      {state.error ? (
        <p className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
