"use client";

import { useState } from "react";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";

type StagedTrack = {
  tempId: string;
  trackNumber: number;
  isTitle: boolean;
  songId: string | null;
  newSongTitle: string | null;
  label: string;
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export function StagedTracksEditor({
  songOptions,
}: {
  songOptions: { id: string; title: string }[];
}) {
  const [rows, setRows] = useState<StagedTrack[]>([]);
  const [selectedSong, setSelectedSong] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [trackNumber, setTrackNumber] = useState(1);
  const [isTitleTrack, setIsTitleTrack] = useState(false);

  const isNew = selectedSong === NEW_OPTION_VALUE;

  function addRow() {
    let label: string;
    let songId: string | null = null;
    let songTitleForNew: string | null = null;

    if (isNew) {
      if (!newTitle.trim()) return;
      songTitleForNew = newTitle.trim();
      label = `${songTitleForNew} (신규)`;
    } else {
      if (!selectedSong) return;
      const song = songOptions.find((s) => s.id === selectedSong);
      songId = selectedSong;
      label = song?.title ?? "";
    }

    setRows((prev) => [
      ...prev,
      {
        tempId: crypto.randomUUID(),
        trackNumber,
        isTitle: isTitleTrack,
        songId,
        newSongTitle: songTitleForNew,
        label,
      },
    ]);
    setSelectedSong("");
    setNewTitle("");
    setIsTitleTrack(false);
    setTrackNumber((n) => n + 1);
  }

  function removeRow(tempId: string) {
    setRows((prev) => prev.filter((row) => row.tempId !== tempId));
  }

  const payload = JSON.stringify(
    rows.map((row) => ({
      track_number: row.trackNumber,
      is_title: row.isTitle,
      song_id: row.songId,
      new_song_title: row.newSongTitle,
    })),
  );

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        수록곡
      </h2>

      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          추가된 수록곡이 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-md border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-1 font-medium">트랙</th>
              <th className="py-1 font-medium">곡 제목</th>
              <th className="py-1 font-medium">타이틀</th>
              <th className="py-1 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.tempId}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-1 text-zinc-600 dark:text-zinc-400">
                  {row.trackNumber}
                </td>
                <td className="py-1 text-black dark:text-zinc-50">
                  {row.label}
                </td>
                <td className="py-1 text-zinc-600 dark:text-zinc-400">
                  {row.isTitle ? "타이틀" : "-"}
                </td>
                <td className="py-1 text-right">
                  <button
                    type="button"
                    onClick={() => removeRow(row.tempId)}
                    className="text-red-600 underline dark:text-red-400"
                  >
                    제거
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-700 dark:text-zinc-300">
            곡
          </label>
          <select
            value={selectedSong}
            onChange={(event) => setSelectedSong(event.target.value)}
            className={inputClass}
          >
            <option value="">선택하세요</option>
            {songOptions.map((song) => (
              <option key={song.id} value={song.id}>
                {song.title}
              </option>
            ))}
            <option value={NEW_OPTION_VALUE}>+ 새 곡 추가</option>
          </select>
        </div>

        {isNew ? (
          <div className="flex flex-col gap-1">
            <label className="text-sm text-zinc-700 dark:text-zinc-300">
              새 곡 제목
            </label>
            <input
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              type="text"
              className={inputClass}
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-700 dark:text-zinc-300">
            트랙번호
          </label>
          <input
            value={trackNumber}
            onChange={(event) => setTrackNumber(Number(event.target.value))}
            type="number"
            min={1}
            className="w-24 rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </div>

        <label className="flex items-center gap-1 pb-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={isTitleTrack}
            onChange={(event) => setIsTitleTrack(event.target.checked)}
          />
          타이틀곡
        </label>

        <button
          type="button"
          onClick={addRow}
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          목록에 추가
        </button>
      </div>

      <input type="hidden" name="tracks" value={payload} readOnly />
    </div>
  );
}
