import { createClient } from "@/lib/supabase/server";

import { ClassificationChart } from "./classification-chart";

const X_AXIS_ATTRIBUTE = "청량-다크 점수";
const Y_AXIS_ATTRIBUTE = "신남-아련 점수";

export default async function ClassificationPage() {
  const supabase = await createClient();
  const [{ data: songs }, { data: artists }, { data: axisAttributes }] =
    await Promise.all([
      supabase.from("songs").select("id, title, artist_id"),
      supabase.from("artists").select("id, name").order("name"),
      supabase
        .from("attributes")
        .select("id, name")
        .in("name", [X_AXIS_ATTRIBUTE, Y_AXIS_ATTRIBUTE]),
    ]);

  const xAttributeId = (axisAttributes ?? []).find(
    (attribute) => attribute.name === X_AXIS_ATTRIBUTE,
  )?.id;
  const yAttributeId = (axisAttributes ?? []).find(
    (attribute) => attribute.name === Y_AXIS_ATTRIBUTE,
  )?.id;

  const axisAttributeIds = [xAttributeId, yAttributeId].filter(
    (id): id is string => Boolean(id),
  );
  const { data: songAttributesRaw } = axisAttributeIds.length
    ? await supabase
        .from("song_attributes")
        .select("song_id, attribute_id, score")
        .in("attribute_id", axisAttributeIds)
    : { data: [] as { song_id: string; attribute_id: string; score: number }[] };

  const scoresBySongId = new Map<string, { x?: number; y?: number }>();
  for (const row of songAttributesRaw ?? []) {
    const entry = scoresBySongId.get(row.song_id) ?? {};
    if (row.attribute_id === xAttributeId) entry.x = row.score;
    if (row.attribute_id === yAttributeId) entry.y = row.score;
    scoresBySongId.set(row.song_id, entry);
  }

  const songsByArtist: Record<
    string,
    { id: string; title: string; x: number; y: number }[]
  > = {};
  for (const song of songs ?? []) {
    const scores = scoresBySongId.get(song.id);
    if (scores?.x == null || scores?.y == null) {
      continue;
    }
    const list = songsByArtist[song.artist_id] ?? [];
    list.push({
      id: song.id,
      title: song.title,
      x: scores.x,
      y: scores.y,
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
