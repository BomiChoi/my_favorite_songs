"use client";

import { useActionState } from "react";

import { createSong, type SongFormState } from "../actions";
import { SongForm } from "../song-form";

const initialState: SongFormState = { error: null };

export default function NewSongPage() {
  const [state, formAction, isPending] = useActionState(
    createSong,
    initialState,
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        곡 추가
      </h1>
      <SongForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="추가"
      />
    </div>
  );
}
