import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ARTIST_TYPE_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export default async function FavoritesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: albumFavs }, { data: songFavs }, { data: artistFavs }] =
    await Promise.all([
      supabase.from("album_favorites").select("album_id").eq("user_id", user.id),
      supabase.from("song_favorites").select("song_id").eq("user_id", user.id),
      supabase
        .from("artist_favorites")
        .select("artist_id")
        .eq("user_id", user.id),
    ]);

  const albumIds = (albumFavs ?? []).map((fav) => fav.album_id);
  const songIds = (songFavs ?? []).map((fav) => fav.song_id);
  const favoriteArtistIds = (artistFavs ?? []).map((fav) => fav.artist_id);

  const [
    { data: albums },
    { data: songs },
    { data: artists },
    { data: favoriteArtists },
    { data: agencies },
    { data: categories },
  ] = await Promise.all([
    albumIds.length
      ? supabase
          .from("albums")
          .select("id, title, album_type, cover_image_url, artist_id")
          .in("id", albumIds)
      : Promise.resolve({ data: [] as never[] }),
    songIds.length
      ? supabase.from("songs").select("id, title, genre").in("id", songIds)
      : Promise.resolve({ data: [] as never[] }),
    supabase.from("artists").select("id, name"),
    favoriteArtistIds.length
      ? supabase
          .from("artists")
          .select("id, name, type, agency_id")
          .in("id", favoriteArtistIds)
      : Promise.resolve({ data: [] as never[] }),
    supabase.from("agencies").select("id, name"),
    supabase.from("categories").select("id, name"),
  ]);

  const { data: songCategoriesRaw } = songIds.length
    ? await supabase
        .from("song_categories")
        .select("song_id, category_id")
        .in("song_id", songIds)
    : { data: [] as { song_id: string; category_id: string }[] };

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const agencyNameById = new Map(
    (agencies ?? []).map((agency) => [agency.id, agency.name]),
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
    <div className="flex flex-1 flex-col gap-8 px-6 py-8">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        즐겨찾기
      </h1>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
          아티스트
        </h2>
        {(favoriteArtists ?? []).length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            즐겨찾기한 아티스트가 없습니다.
          </p>
        ) : (
          <table className="w-full max-w-2xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <th className="py-2 font-medium">이름</th>
                <th className="py-2 font-medium">활동유형</th>
                <th className="py-2 font-medium">소속사</th>
              </tr>
            </thead>
            <tbody>
              {(favoriteArtists ?? []).map((artist) => (
                <tr
                  key={artist.id}
                  className="border-b border-zinc-100 dark:border-zinc-900"
                >
                  <td className="py-2">
                    <Link
                      href={`/artists/${artist.id}`}
                      className="text-black hover:underline dark:text-zinc-50"
                    >
                      {artist.name}
                    </Link>
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {ARTIST_TYPE_LABEL[artist.type] ?? artist.type}
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {artist.agency_id
                      ? (agencyNameById.get(artist.agency_id) ?? "-")
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
          앨범
        </h2>
        {(albums ?? []).length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            즐겨찾기한 앨범이 없습니다.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {(albums ?? []).map((album) => (
              <Link
                key={album.id}
                href={`/albums/${album.id}`}
                className="flex flex-col gap-2"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800">
                  {album.cover_image_url ? (
                    <Image
                      src={album.cover_image_url}
                      alt={album.title}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex flex-col">
                  <span className="truncate text-sm font-medium text-black dark:text-zinc-50">
                    {album.title}
                  </span>
                  <span className="truncate text-xs text-zinc-500 dark:text-zinc-500">
                    {artistNameById.get(album.artist_id) ?? "-"} ·{" "}
                    {album.album_type}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
          곡
        </h2>
        {(songs ?? []).length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            즐겨찾기한 곡이 없습니다.
          </p>
        ) : (
          <table className="w-full max-w-3xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <th className="py-2 font-medium">곡 제목</th>
                <th className="py-2 font-medium">장르</th>
                <th className="py-2 font-medium">카테고리</th>
              </tr>
            </thead>
            <tbody>
              {(songs ?? []).map((song) => (
                <tr
                  key={song.id}
                  className="border-b border-zinc-100 dark:border-zinc-900"
                >
                  <td className="py-2">
                    <Link
                      href={`/songs/${song.id}`}
                      className="text-black hover:underline dark:text-zinc-50"
                    >
                      {song.title}
                    </Link>
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {song.genre ?? "-"}
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">
                    {(categoryNamesBySongId.get(song.id) ?? []).join(", ") || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
