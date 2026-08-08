import ExcelJS from "exceljs";
import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const [
    { data: songs },
    { data: artists },
    { data: categories },
    { data: songCategoriesRaw },
    { data: attributes },
    { data: songAttributesRaw },
    { data: albums },
    { data: albumTracksRaw },
    { data: lyricistsRaw },
    { data: composersRaw },
    { data: arrangersRaw },
  ] = await Promise.all([
    supabase
      .from("songs")
      .select(
        "id, title, artist_id, song_key, bpm, genre, lyrics, remarks, music_video_url",
      )
      .order("title"),
    supabase.from("artists").select("id, name"),
    supabase.from("categories").select("id, name, classification"),
    supabase.from("song_categories").select("song_id, category_id"),
    supabase.from("attributes").select("id, name").order("name"),
    supabase.from("song_attributes").select("song_id, attribute_id, score"),
    supabase.from("albums").select("id, title, release_date"),
    supabase.from("album_tracks").select("song_id, album_id, track_number"),
    supabase.from("lyricists").select("song_id, artist_id, credit_order"),
    supabase.from("composers").select("song_id, artist_id, credit_order"),
    supabase.from("arrangers").select("song_id, artist_id, credit_order"),
  ]);

  const artistNameById = new Map((artists ?? []).map((a) => [a.id, a.name]));
  const categoryById = new Map((categories ?? []).map((c) => [c.id, c]));
  const categoryNamesBySongId = new Map<string, string[]>();
  for (const row of songCategoriesRaw ?? []) {
    const category = categoryById.get(row.category_id);
    if (!category) continue;
    const list = categoryNamesBySongId.get(row.song_id) ?? [];
    list.push(`${category.classification}:${category.name}`);
    categoryNamesBySongId.set(row.song_id, list);
  }

  const attributeList = attributes ?? [];
  const scoresBySongId = new Map<string, Record<string, number>>();
  for (const row of songAttributesRaw ?? []) {
    const entry = scoresBySongId.get(row.song_id) ?? {};
    entry[row.attribute_id] = row.score;
    scoresBySongId.set(row.song_id, entry);
  }

  const albumById = new Map((albums ?? []).map((a) => [a.id, a]));
  const tracksBySongId = new Map<
    string,
    { album_id: string; track_number: number }[]
  >();
  for (const row of albumTracksRaw ?? []) {
    const list = tracksBySongId.get(row.song_id) ?? [];
    list.push({ album_id: row.album_id, track_number: row.track_number });
    tracksBySongId.set(row.song_id, list);
  }
  function albumDisplayForSong(songId: string): string {
    const tracks = tracksBySongId.get(songId) ?? [];
    const sorted = [...tracks].sort((a, b) => {
      const dateA = albumById.get(a.album_id)?.release_date;
      const dateB = albumById.get(b.album_id)?.release_date;
      if (dateA && dateB) return dateA.localeCompare(dateB);
      if (dateA) return -1;
      if (dateB) return 1;
      return 0;
    });
    return sorted
      .map(
        (track) =>
          `${albumById.get(track.album_id)?.title ?? ""}:${track.track_number}`,
      )
      .join(", ");
  }

  function orderedNamesBySongId(
    rows: { song_id: string; artist_id: string; credit_order: number }[],
  ): Map<string, string[]> {
    const bySong = new Map<string, { artist_id: string; credit_order: number }[]>();
    for (const row of rows) {
      const list = bySong.get(row.song_id) ?? [];
      list.push({ artist_id: row.artist_id, credit_order: row.credit_order });
      bySong.set(row.song_id, list);
    }
    const result = new Map<string, string[]>();
    for (const [songId, entries] of bySong) {
      const sorted = [...entries].sort((a, b) => a.credit_order - b.credit_order);
      result.set(
        songId,
        sorted
          .map((entry) => artistNameById.get(entry.artist_id) ?? "")
          .filter(Boolean),
      );
    }
    return result;
  }

  const lyricistNamesBySongId = orderedNamesBySongId(lyricistsRaw ?? []);
  const composerNamesBySongId = orderedNamesBySongId(composersRaw ?? []);
  const arrangerNamesBySongId = orderedNamesBySongId(arrangersRaw ?? []);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("곡");

  const headers = [
    "곡ID",
    "제목",
    "아티스트",
    "앨범",
    "조성",
    "BPM",
    "장르",
    "카테고리",
    "작사",
    "작곡",
    "편곡",
    "가사",
    "뮤직비디오",
    "비고",
    ...attributeList.map((attribute) => attribute.name),
  ];
  sheet.addRow(headers);

  for (const song of songs ?? []) {
    const scores = scoresBySongId.get(song.id) ?? {};
    sheet.addRow([
      song.id,
      song.title,
      artistNameById.get(song.artist_id) ?? "",
      albumDisplayForSong(song.id),
      song.song_key ?? "",
      song.bpm ?? "",
      song.genre ?? "",
      (categoryNamesBySongId.get(song.id) ?? []).join(", "),
      (lyricistNamesBySongId.get(song.id) ?? []).join(", "),
      (composerNamesBySongId.get(song.id) ?? []).join(", "),
      (arrangerNamesBySongId.get(song.id) ?? []).join(", "),
      song.lyrics ?? "",
      song.music_video_url ?? "",
      song.remarks ?? "",
      ...attributeList.map((attribute) => scores[attribute.id] ?? ""),
    ]);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `songs_${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
