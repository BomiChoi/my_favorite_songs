"use client";

import { useActionState, useState } from "react";

import { createAlbum, type AlbumFormState } from "../actions";
import { AlbumForm } from "../album-form";
import { StagedTracksEditor } from "./staged-tracks-editor";

const initialState: AlbumFormState = { error: null };

export function NewAlbumForm({
  artistOptions,
  songOptions,
  agencyOptions,
}: {
  artistOptions: { id: string; name: string }[];
  songOptions: { id: string; title: string; artist_id: string }[];
  agencyOptions: { id: string; name: string }[];
}) {
  const [state, formAction, isPending] = useActionState(
    createAlbum,
    initialState,
  );
  const [selectedArtistId, setSelectedArtistId] = useState("");

  const filteredSongOptions = songOptions.filter(
    (song) => song.artist_id === selectedArtistId,
  );

  return (
    <AlbumForm
      formAction={formAction}
      error={state.error}
      isPending={isPending}
      submitLabel="추가"
      artistOptions={artistOptions}
      agencyOptions={agencyOptions}
      onArtistChange={setSelectedArtistId}
    >
      {selectedArtistId ? (
        <StagedTracksEditor songOptions={filteredSongOptions} />
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          아티스트를 먼저 선택하면 수록곡을 추가할 수 있어요.
        </p>
      )}
    </AlbumForm>
  );
}
