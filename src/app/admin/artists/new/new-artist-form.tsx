"use client";

import { useActionState } from "react";

import { createArtist, type ArtistFormState } from "../actions";
import { ArtistForm } from "../artist-form";

const initialState: ArtistFormState = { error: null };

export function NewArtistForm({
  agencyOptions,
}: {
  agencyOptions: { id: string; name: string }[];
}) {
  const [state, formAction, isPending] = useActionState(
    createArtist,
    initialState,
  );

  return (
    <ArtistForm
      formAction={formAction}
      error={state.error}
      isPending={isPending}
      submitLabel="추가"
      agencyOptions={agencyOptions}
    />
  );
}
