import { createClient } from "@/lib/supabase/server";

import { ClassificationChart } from "./classification-chart";

export default async function ClassificationPage() {
  const supabase = await createClient();
  const [{ data: songs }, { data: artists }] = await Promise.all([
    supabase
      .from("songs")
      .select(
        "id, title, artist_id, refreshing_dark_score, exciting_wistful_score",
      ),
    supabase.from("artists").select("id, name").order("name"),
  ]);

  const songsByArtist: Record<
    string,
    { id: string; title: string; x: number; y: number }[]
  > = {};
  for (const song of songs ?? []) {
    if (song.refreshing_dark_score == null || song.exciting_wistful_score == null) {
      continue;
    }
    const list = songsByArtist[song.artist_id] ?? [];
    list.push({
      id: song.id,
      title: song.title,
      x: song.refreshing_dark_score,
      y: song.exciting_wistful_score,
    });
    songsByArtist[song.artist_id] = list;
  }

  const artistsWithSongs = (artists ?? []).filter(
    (artist) => (songsByArtist[artist.id]?.length ?? 0) > 0,
  );

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          노래 분류표
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          가로축: 청량~다크 · 세로축: 신남~아련 (청량-다크 점수와 신남-아련
          점수가 모두 입력된 곡만 표시돼요)
        </p>
      </div>
      <ClassificationChart
        artists={artistsWithSongs}
        songsByArtist={songsByArtist}
      />
    </div>
  );
}
