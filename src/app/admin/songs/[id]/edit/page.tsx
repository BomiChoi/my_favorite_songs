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
    { data: categories },
    { data: attributes },
    { data: songCategoriesRaw },
    { data: songAttributesRaw },
  ] = await Promise.all([
    supabase
      .from("songs")
      .select(
        "id, title, artist_id, lyrics, song_key, bpm, genre, remarks, music_video_url",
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
    supabase
      .from("categories")
      .select("id, name, classification")
      .order("classification")
      .order("name"),
    supabase.from("attributes").select("id, name").order("name"),
    supabase.from("song_categories").select("category_id").eq("song_id", id),
    supabase
      .from("song_attributes")
      .select("attribute_id, score")
      .eq("song_id", id),
  ]);

  if (!song) {
    notFound();
  }

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const categoryIds = (songCategoriesRaw ?? []).map((row) => row.category_id);
  const scoresByAttributeId = Object.fromEntries(
    (songAttributesRaw ?? []).map((row) => [row.attribute_id, row.score]),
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
        <EditSongForm
          song={{ ...song, categoryIds, scoresByAttributeId }}
          artistOptions={artists ?? []}
          categoryOptions={categories ?? []}
          attributeOptions={attributes ?? []}
        />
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
