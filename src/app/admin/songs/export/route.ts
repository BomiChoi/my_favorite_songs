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
  ] = await Promise.all([
    supabase
      .from("songs")
      .select("id, title, artist_id, song_key, bpm, genre, remarks")
      .order("title"),
    supabase.from("artists").select("id, name"),
    supabase.from("categories").select("id, name, classification"),
    supabase.from("song_categories").select("song_id, category_id"),
    supabase.from("attributes").select("id, name").order("name"),
    supabase.from("song_attributes").select("song_id, attribute_id, score"),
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

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("곡");

  const headers = [
    "곡ID",
    "제목",
    "아티스트",
    "조성",
    "BPM",
    "장르",
    "카테고리",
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
      song.song_key ?? "",
      song.bpm ?? "",
      song.genre ?? "",
      (categoryNamesBySongId.get(song.id) ?? []).join(", "),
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
