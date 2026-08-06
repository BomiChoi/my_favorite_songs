import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import {
  addArranger,
  addComposer,
  addLyricist,
  removeArranger,
  removeComposer,
  removeLyricist,
} from "./credit-actions";
import { CreditManager } from "./credit-manager";
import { EditSongForm } from "./edit-song-form";

export default async function EditSongPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const [
    { data: song },
    { data: lyricistsRaw },
    { data: composersRaw },
    { data: arrangersRaw },
    { data: artists },
  ] = await Promise.all([
    supabase
      .from("songs")
      .select(
        "id, title, artist_id, lyrics, song_key, bpm, genre, season, refreshing_dark_score, exciting_wistful_score",
      )
      .eq("id", id)
      .single(),
    supabase
      .from("lyricists")
      .select("id, artist_id, credit_order")
      .eq("song_id", id),
    supabase
      .from("composers")
      .select("id, artist_id, credit_order")
      .eq("song_id", id),
    supabase
      .from("arrangers")
      .select("id, artist_id, credit_order")
      .eq("song_id", id),
    supabase.from("artists").select("id, name").order("name"),
  ]);

  if (!song) {
    notFound();
  }

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const lyricists = (lyricistsRaw ?? []).map((credit) => ({
    ...credit,
    artistName: artistNameById.get(credit.artist_id) ?? "(삭제된 아티스트)",
  }));
  const composers = (composersRaw ?? []).map((credit) => ({
    ...credit,
    artistName: artistNameById.get(credit.artist_id) ?? "(삭제된 아티스트)",
  }));
  const arrangers = (arrangersRaw ?? []).map((credit) => ({
    ...credit,
    artistName: artistNameById.get(credit.artist_id) ?? "(삭제된 아티스트)",
  }));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          곡 수정
        </h1>
        <EditSongForm song={song} artistOptions={artists ?? []} />
      </div>

      <CreditManager
        title="작사가"
        songId={id}
        credits={lyricists}
        artistOptions={artists ?? []}
        addAction={addLyricist}
        removeAction={removeLyricist}
      />

      <CreditManager
        title="작곡가"
        songId={id}
        credits={composers}
        artistOptions={artists ?? []}
        addAction={addComposer}
        removeAction={removeComposer}
      />

      <CreditManager
        title="편곡자"
        songId={id}
        credits={arrangers}
        artistOptions={artists ?? []}
        addAction={addArranger}
        removeAction={removeArranger}
      />
    </div>
  );
}
