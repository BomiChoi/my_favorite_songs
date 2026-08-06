"use client";

import { useActionState } from "react";

import { createSong, type SongFormState } from "../actions";
import { SongForm } from "../song-form";
import { StagedCreditsEditor } from "./staged-credits-editor";

const initialState: SongFormState = { error: null };

export function NewSongForm({
  artistOptions,
}: {
  artistOptions: { id: string; name: string }[];
}) {
  const [state, formAction, isPending] = useActionState(
    createSong,
    initialState,
  );

  return (
    <SongForm
      formAction={formAction}
      error={state.error}
      isPending={isPending}
      submitLabel="추가"
      artistOptions={artistOptions}
    >
      <StagedCreditsEditor
        title="작사가"
        fieldName="lyricists"
        artistOptions={artistOptions}
      />
      <StagedCreditsEditor
        title="작곡가"
        fieldName="composers"
        artistOptions={artistOptions}
      />
      <StagedCreditsEditor
        title="편곡자"
        fieldName="arrangers"
        artistOptions={artistOptions}
      />
    </SongForm>
  );
}
