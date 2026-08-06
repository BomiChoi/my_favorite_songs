"use client";

import { useState } from "react";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";
import { ARTIST_TYPE_LABEL } from "@/lib/labels";

type ArtistType = "group" | "solo" | "other";

type StagedCredit = {
  tempId: string;
  order: number;
  artistId: string | null;
  newArtistName: string | null;
  newArtistType: ArtistType | null;
  label: string;
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export function StagedCreditsEditor({
  title,
  fieldName,
  artistOptions,
}: {
  title: string;
  fieldName: string;
  artistOptions: { id: string; name: string }[];
}) {
  const [rows, setRows] = useState<StagedCredit[]>([]);
  const [selectedArtist, setSelectedArtist] = useState("");
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<ArtistType>("solo");

  const isNew = selectedArtist === NEW_OPTION_VALUE;

  function addRow() {
    if (isNew) {
      if (!newName.trim()) return;
      setRows((prev) => [
        ...prev,
        {
          tempId: crypto.randomUUID(),
          order: prev.length + 1,
          artistId: null,
          newArtistName: newName.trim(),
          newArtistType: newType,
          label: `${newName.trim()} (신규)`,
        },
      ]);
      setNewName("");
    } else {
      if (!selectedArtist) return;
      const artist = artistOptions.find((a) => a.id === selectedArtist);
      setRows((prev) => [
        ...prev,
        {
          tempId: crypto.randomUUID(),
          order: prev.length + 1,
          artistId: selectedArtist,
          newArtistName: null,
          newArtistType: null,
          label: artist?.name ?? "",
        },
      ]);
    }
    setSelectedArtist("");
  }

  function removeRow(tempId: string) {
    setRows((prev) =>
      prev
        .filter((row) => row.tempId !== tempId)
        .map((row, index) => ({ ...row, order: index + 1 })),
    );
  }

  const payload = JSON.stringify(
    rows.map((row) => ({
      order: row.order,
      artist_id: row.artistId,
      new_artist_name: row.newArtistName,
      new_artist_type: row.newArtistType,
    })),
  );

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        {title}
      </h2>

      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          추가된 {title}가 없습니다.
        </p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {rows.map((row) => (
            <li key={row.tempId} className="flex items-center gap-2">
              <span className="text-zinc-500 dark:text-zinc-500">
                {row.order}.
              </span>
              <span className="text-black dark:text-zinc-50">
                {row.label}
              </span>
              <button
                type="button"
                onClick={() => removeRow(row.tempId)}
                className="text-red-600 underline dark:text-red-400"
              >
                제거
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-700 dark:text-zinc-300">
            아티스트
          </label>
          <select
            value={selectedArtist}
            onChange={(event) => setSelectedArtist(event.target.value)}
            className={inputClass}
          >
            <option value="">선택하세요</option>
            {artistOptions.map((artist) => (
              <option key={artist.id} value={artist.id}>
                {artist.name}
              </option>
            ))}
            <option value={NEW_OPTION_VALUE}>+ 새 아티스트 추가</option>
          </select>
        </div>

        {isNew ? (
          <>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-zinc-700 dark:text-zinc-300">
                새 아티스트 이름
              </label>
              <input
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                type="text"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-zinc-700 dark:text-zinc-300">
                활동유형
              </label>
              <select
                value={newType}
                onChange={(event) =>
                  setNewType(event.target.value as ArtistType)
                }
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

        <button
          type="button"
          onClick={addRow}
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          목록에 추가
        </button>
      </div>

      <input type="hidden" name={fieldName} value={payload} readOnly />
    </div>
  );
}
