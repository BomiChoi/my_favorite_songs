import { createClient } from "@/lib/supabase/server";

import { ClassificationChart } from "./classification-chart";

export default async function ClassificationPage() {
  const supabase = await createClient();
  const [{ data: songs }, { data: artists }, { data: attributes }, { data: songAttributes }] =
    await Promise.all([
      supabase.from("songs").select("id, title, artist_id"),
      supabase
        .from("artists")
        .select("id, name, official_color_code")
        .order("name"),
      supabase.from("attributes").select("id, name").order("name"),
      supabase.from("song_attributes").select("song_id, attribute_id, score"),
    ]);

  const artistIdsWithSongs = new Set((songs ?? []).map((song) => song.artist_id));
  const artistsWithSongs = (artists ?? []).filter((artist) =>
    artistIdsWithSongs.has(artist.id),
  );

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          노래 분류표
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          아티스트와 가로축·세로축 속성을 선택하면 분류표에 곡이 표시돼요.
        </p>
      </div>
      <ClassificationChart
        artists={artistsWithSongs}
        songs={songs ?? []}
        attributes={attributes ?? []}
        songAttributes={songAttributes ?? []}
      />
    </div>
  );
}
