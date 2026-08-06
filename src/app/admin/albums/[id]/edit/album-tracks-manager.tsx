"use client";

import { useActionState, useState } from "react";

import { NEW_OPTION_VALUE } from "@/app/admin/_lib/constants";

import {
  addAlbumTrack,
  removeAlbumTrack,
  toggleAlbumTrackTitle,
  type TrackFormState,
} from "./track-actions";

type TrackRow = {
  id: string;
  song_id: string;
  track_number: number;
  is_title: boolean;
  songTitle: string;
};

const initialState: TrackFormState = { error: null };

export function AlbumTracksManager({
  albumId,
  tracks,
  songOptions,
}: {
  albumId: string;
  tracks: TrackRow[];
  songOptions: { id: string; title: string }[];
}) {
  const boundAdd = addAlbumTrack.bind(null, albumId);
  const [state, formAction, isPending] = useActionState(
    boundAdd,
    initialState,
  );
  const [isNewSong, setIsNewSong] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        수록곡
      </h2>

      {tracks.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          등록된 수록곡이 없습니다.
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
            {tracks.map((track) => (
              <tr
                key={track.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-1 text-zinc-600 dark:text-zinc-400">
                  {track.track_number}
                </td>
                <td className="py-1 text-black dark:text-zinc-50">
                  {track.songTitle}
                </td>
                <td className="py-1">
                  <form
                    action={toggleAlbumTrackTitle.bind(
                      null,
                      albumId,
                      track.id,
                      !track.is_title,
                    )}
                  >
                    <button
                      type="submit"
                      className={
                        track.is_title
                          ? "text-black underline dark:text-zinc-50"
                          : "text-zinc-400 underline dark:text-zinc-600"
                      }
                    >
                      {track.is_title ? "타이틀" : "지정"}
                    </button>
                  </form>
                </td>
                <td className="py-1 text-right">
                  <form
                    action={removeAlbumTrack.bind(null, albumId, track.id)}
                    onSubmit={(event) => {
                      if (
                        !confirm(
                          `"${track.songTitle}"을(를) 수록곡에서 제거할까요?`,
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="song_id"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            곡
          </label>
          <select
            id="song_id"
            name="song_id"
            required
            defaultValue=""
            onChange={(event) =>
              setIsNewSong(event.target.value === NEW_OPTION_VALUE)
            }
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          >
            <option value="" disabled>
              선택하세요
            </option>
            {songOptions.map((song) => (
              <option key={song.id} value={song.id}>
                {song.title}
              </option>
            ))}
            <option value={NEW_OPTION_VALUE}>+ 새 곡 추가</option>
          </select>
        </div>
        {isNewSong ? (
          <div className="flex flex-col gap-1">
            <label
              htmlFor="new_song_title"
              className="text-sm text-zinc-700 dark:text-zinc-300"
            >
              새 곡 제목
            </label>
            <input
              id="new_song_title"
              name="new_song_title"
              type="text"
              required
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
            />
          </div>
        ) : null}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="track_number"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            트랙번호
          </label>
          <input
            id="track_number"
            name="track_number"
            type="number"
            min={1}
            required
            defaultValue={tracks.length + 1}
            className="w-24 rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </div>
        <label className="flex items-center gap-1 text-sm text-zinc-700 dark:text-zinc-300">
          <input type="checkbox" name="is_title" /> 타이틀곡
        </label>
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
