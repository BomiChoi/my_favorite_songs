import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

import { ImportExportPanel } from "./import-export-panel";

export default async function AdminSongsPage() {
  const supabase = await createClient();
  const [
    { data: songs, error },
    { data: artists },
    { data: categories },
    { data: songCategoriesRaw },
  ] = await Promise.all([
    supabase.from("songs").select("id, title, artist_id, genre, bpm").order("title"),
    supabase.from("artists").select("id, name"),
    supabase.from("categories").select("id, name"),
    supabase.from("song_categories").select("song_id, category_id"),
  ]);

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const categoryNameById = new Map(
    (categories ?? []).map((category) => [category.id, category.name]),
  );
  const categoryNamesBySongId = new Map<string, string[]>();
  for (const row of songCategoriesRaw ?? []) {
    const name = categoryNameById.get(row.category_id);
    if (!name) continue;
    const list = categoryNamesBySongId.get(row.song_id) ?? [];
    list.push(name);
    categoryNamesBySongId.set(row.song_id, list);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          곡 관리
        </h1>
        <Link
          href="/admin/songs/new"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          + 곡 추가
        </Link>
      </div>

      <ImportExportPanel />

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : songs.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 곡이 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-3xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium">곡 제목</th>
              <th className="py-2 font-medium">아티스트</th>
              <th className="py-2 font-medium">장르</th>
              <th className="py-2 font-medium">카테고리</th>
              <th className="py-2 font-medium">BPM</th>
              <th className="py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {songs.map((song) => (
              <tr
                key={song.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2 text-black dark:text-zinc-50">
                  {song.title}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {artistNameById.get(song.artist_id) ?? "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {song.genre ?? "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {(categoryNamesBySongId.get(song.id) ?? []).join(", ") || "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {song.bpm ?? "-"}
                </td>
                <td className="py-2 text-right">
                  <Link
                    href={`/admin/songs/${song.id}/edit`}
                    className="text-black underline dark:text-zinc-50"
                  >
                    수정
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
