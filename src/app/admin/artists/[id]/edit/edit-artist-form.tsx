"use client";

import { useActionState } from "react";

import { deleteArtist, updateArtist, type ArtistFormState } from "../../actions";
import { ArtistForm } from "../../artist-form";

const initialState: ArtistFormState = { error: null };

type Artist = {
  id: string;
  name: string;
  real_name: string | null;
  type: string;
  gender: string | null;
  birth_date: string | null;
  agency_id: string | null;
  debut_date: string | null;
  remarks: string | null;
  fandom: string | null;
  official_color: string | null;
  official_color_code: string | null;
  lightstick: string | null;
};

export function EditArtistForm({
  artist,
  agencyOptions,
}: {
  artist: Artist;
  agencyOptions: { id: string; name: string }[];
}) {
  const updateArtistWithId = updateArtist.bind(null, artist.id);
  const [state, formAction, isPending] = useActionState(
    updateArtistWithId,
    initialState,
  );

  return (
    <div className="flex flex-col gap-6">
      <ArtistForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="저장"
        agencyOptions={agencyOptions}
        defaultValues={artist}
      />

      <form
        action={deleteArtist.bind(null, artist.id)}
        onSubmit={(event) => {
          if (!confirm(`정말 "${artist.name}"을(를) 삭제할까요?`)) {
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
