"use client";

import { useActionState } from "react";

import { deleteSong, updateSong, type SongFormState } from "../../actions";
import { SongForm } from "../../song-form";

const initialState: SongFormState = { error: null };

type Song = {
  id: string;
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

export function EditSongForm({
  song,
  artistOptions,
}: {
  song: Song;
  artistOptions: { id: string; name: string }[];
}) {
  const updateSongWithId = updateSong.bind(null, song.id);
  const [state, formAction, isPending] = useActionState(
    updateSongWithId,
    initialState,
  );

  return (
    <div className="flex flex-col gap-6">
      <SongForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="저장"
        artistOptions={artistOptions}
        defaultValues={song}
      />

      <form
        action={deleteSong.bind(null, song.id)}
        onSubmit={(event) => {
          if (!confirm(`정말 "${song.title}"을(를) 삭제할까요?`)) {
            event.preventDefault();
          }
        }}
      >
        <button
          type="submit"
          className="text-sm text-red-600 underline dark:text-red-400"
        >
          삭제
        </button>
      </form>
    </div>
  );
}
