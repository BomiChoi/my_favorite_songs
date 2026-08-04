"use client";

import { useActionState } from "react";

import { createAlbum, type AlbumFormState } from "../actions";
import { AlbumForm } from "../album-form";

const initialState: AlbumFormState = { error: null };

export function NewAlbumForm({
  artistOptions,
}: {
  artistOptions: { id: string; name: string }[];
}) {
  const [state, formAction, isPending] = useActionState(
    createAlbum,
    initialState,
  );

  return (
    <AlbumForm
      formAction={formAction}
      error={state.error}
      isPending={isPending}
      submitLabel="추가"
      artistOptions={artistOptions}
    />
  );
}
