"use client";

import { useActionState } from "react";

import { createArtist, type ArtistFormState } from "../actions";
import { ArtistForm } from "../artist-form";

const initialState: ArtistFormState = { error: null };

export default function NewArtistPage() {
  const [state, formAction, isPending] = useActionState(
    createArtist,
    initialState,
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        아티스트 추가
      </h1>
      <ArtistForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="추가"
      />
    </div>
  );
}
