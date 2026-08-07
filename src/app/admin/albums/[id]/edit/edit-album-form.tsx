"use client";

import { useActionState } from "react";

import { deleteAlbum, updateAlbum, type AlbumFormState } from "../../actions";
import { AlbumForm } from "../../album-form";

const initialState: AlbumFormState = { error: null };

type Album = {
  id: string;
  artist_id: string;
  title: string;
  album_type: string;
  album_number: number | null;
  release_date: string | null;
  cover_image_url: string | null;
  agency_id: string | null;
  distributor_id: string | null;
  country: string | null;
  remarks: string | null;
};

export function EditAlbumForm({
  album,
  artistOptions,
  agencyOptions,
}: {
  album: Album;
  artistOptions: { id: string; name: string }[];
  agencyOptions: { id: string; name: string }[];
}) {
  const updateAlbumWithId = updateAlbum.bind(null, album.id);
  const [state, formAction, isPending] = useActionState(
    updateAlbumWithId,
    initialState,
  );

  return (
    <div className="flex flex-col gap-6">
      <AlbumForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="저장"
        artistOptions={artistOptions}
        agencyOptions={agencyOptions}
        defaultValues={album}
      />

      <form
        action={deleteAlbum.bind(null, album.id)}
        onSubmit={(event) => {
          if (!confirm(`정말 "${album.title}"을(를) 삭제할까요?`)) {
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
