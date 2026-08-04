import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

export default async function AdminAlbumsPage() {
  const supabase = await createClient();
  const [{ data: albums, error }, { data: artists }] = await Promise.all([
    supabase
      .from("albums")
      .select("id, title, album_type, album_number, release_date, artist_id")
      .order("release_date", { ascending: false, nullsFirst: false }),
    supabase.from("artists").select("id, name"),
  ]);

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          앨범 관리
        </h1>
        <Link
          href="/admin/albums/new"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          + 앨범 추가
        </Link>
      </div>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : albums.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 앨범이 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-3xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium">아티스트</th>
              <th className="py-2 font-medium">앨범 제목</th>
              <th className="py-2 font-medium">종류</th>
              <th className="py-2 font-medium">번호</th>
              <th className="py-2 font-medium">발매일</th>
              <th className="py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {albums.map((album) => (
              <tr
                key={album.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {artistNameById.get(album.artist_id) ?? "-"}
                </td>
                <td className="py-2 text-black dark:text-zinc-50">
                  {album.title}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {album.album_type}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {album.album_number ?? "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {album.release_date ?? "-"}
                </td>
                <td className="py-2 text-right">
                  <Link
                    href={`/admin/albums/${album.id}/edit`}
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
