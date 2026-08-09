import Image from "next/image";
import Link from "next/link";

import { toggleAlbumFavorite } from "@/app/actions";
import { FavoriteButton } from "@/app/favorite-button";
import { getPage, paginate, Pagination } from "@/app/pagination";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
import { createClient } from "@/lib/supabase/server";

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export default async function AlbumsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const artistFilter = typeof params.artist === "string" ? params.artist : "";
  const yearFilter = typeof params.year === "string" ? params.year : "";
  const albumTypeFilter =
    typeof params.album_type === "string" ? params.album_type : "";
  const view = params.view === "table" ? "table" : "grid";
  const sortField = typeof params.sort === "string" ? params.sort : "";
  const sortDir: SortDir =
    params.dir === "asc" || params.dir === "desc" ? params.dir : "";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: albums, error }, { data: artists }, { data: favs }] =
    await Promise.all([
      supabase
        .from("albums")
        .select(
          "id, title, album_type, release_date, cover_image_url, artist_id",
        )
        .order("release_date", { ascending: false, nullsFirst: false }),
      supabase.from("artists").select("id, name"),
      user
        ? supabase.from("album_favorites").select("album_id").eq("user_id", user.id)
        : Promise.resolve({ data: [] as { album_id: string }[] }),
    ]);

  const artistNameById = new Map(
    (artists ?? []).map((artist) => [artist.id, artist.name]),
  );
  const favoritedIds = new Set((favs ?? []).map((fav) => fav.album_id));

  const allAlbums = albums ?? [];
  const artistIdsWithAlbums = new Set(allAlbums.map((album) => album.artist_id));
  const artistOptions = (artists ?? [])
    .filter((artist) => artistIdsWithAlbums.has(artist.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const yearOptions = [
    ...new Set(
      allAlbums
        .map((album) =>
          album.release_date
            ? new Date(album.release_date).getFullYear()
            : null,
        )
        .filter((year): year is number => year !== null),
    ),
  ].sort((a, b) => b - a);
  const albumTypeOptions = [
    ...new Set(allAlbums.map((album) => album.album_type).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "ko"));

  const filteredAlbums = allAlbums.filter((album) => {
    if (artistFilter && album.artist_id !== artistFilter) return false;
    if (albumTypeFilter && album.album_type !== albumTypeFilter) return false;
    if (yearFilter) {
      const year = album.release_date
        ? new Date(album.release_date).getFullYear().toString()
        : "";
      if (year !== yearFilter) return false;
    }
    if (q) {
      const artistName = artistNameById.get(album.artist_id) ?? "";
      const haystack = `${album.title} ${artistName}`.toLowerCase();
      if (!haystack.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  const sortedAlbums = sortByField(filteredAlbums, sortField, sortDir, (album, field) => {
    switch (field) {
      case "title":
        return album.title;
      case "artist":
        return artistNameById.get(album.artist_id) ?? "";
      case "album_type":
        return album.album_type;
      case "release_date":
        return album.release_date;
      default:
        return null;
    }
  });

  const hasActiveFilter = Boolean(
    q || artistFilter || yearFilter || albumTypeFilter,
  );
  const paramsRecord = toParamsRecord(params);
  const page = getPage(params);
  const pagedAlbums = paginate(sortedAlbums, page);

  function buildViewHref(nextView: "grid" | "table"): string {
    const p = new URLSearchParams(paramsRecord);
    if (nextView === "grid") {
      p.delete("view");
    } else {
      p.set("view", nextView);
    }
    const query = p.toString();
    return query ? `/albums?${query}` : "/albums";
  }

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        앨범
      </h1>

      <form className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="q" className="text-sm text-zinc-700 dark:text-zinc-300">
            검색
          </label>
          <input
            id="q"
            name="q"
            type="text"
            placeholder="앨범 제목 또는 아티스트"
            defaultValue={q}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="artist"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            아티스트
          </label>
          <select
            id="artist"
            name="artist"
            defaultValue={artistFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {artistOptions.map((artist) => (
              <option key={artist.id} value={artist.id}>
                {artist.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="album_type"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            앨범종류
          </label>
          <select
            id="album_type"
            name="album_type"
            defaultValue={albumTypeFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {albumTypeOptions.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="year"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            발매연도
          </label>
          <select
            id="year"
            name="year"
            defaultValue={yearFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {yearOptions.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          검색
        </button>
        {hasActiveFilter ? (
          <Link
            href="/albums"
            className="text-sm text-zinc-500 underline dark:text-zinc-500"
          >
            초기화
          </Link>
        ) : null}
      </form>

      <div className="flex gap-3 text-sm">
        <Link
          href={buildViewHref("grid")}
          className={
            view === "grid"
              ? "font-semibold text-black dark:text-zinc-50"
              : "text-zinc-500 hover:underline dark:text-zinc-500"
          }
        >
          커버로 보기
        </Link>
        <Link
          href={buildViewHref("table")}
          className={
            view === "table"
              ? "font-semibold text-black dark:text-zinc-50"
              : "text-zinc-500 hover:underline dark:text-zinc-500"
          }
        >
          표로 보기
        </Link>
      </div>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : allAlbums.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 앨범이 없습니다.
        </p>
      ) : filteredAlbums.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          조건에 맞는 앨범이 없습니다.
        </p>
      ) : view === "table" ? (
        <table className="w-full max-w-3xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium"></th>
              <SortableTh
                label="앨범 제목"
                field="title"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/albums"
                params={paramsRecord}
              />
              <SortableTh
                label="아티스트"
                field="artist"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/albums"
                params={paramsRecord}
              />
              <SortableTh
                label="종류"
                field="album_type"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/albums"
                params={paramsRecord}
              />
              <SortableTh
                label="발매일"
                field="release_date"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/albums"
                params={paramsRecord}
              />
            </tr>
          </thead>
          <tbody>
            {pagedAlbums.map((album) => (
              <tr
                key={album.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2">
                  <FavoriteButton
                    isFavorited={favoritedIds.has(album.id)}
                    isLoggedIn={Boolean(user)}
                    toggleAction={toggleAlbumFavorite.bind(
                      null,
                      album.id,
                      favoritedIds.has(album.id),
                    )}
                  />
                </td>
                <td className="py-2">
                  <Link
                    href={`/albums/${album.id}`}
                    className="text-black hover:underline dark:text-zinc-50"
                  >
                    {album.title}
                  </Link>
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  <Link
                    href={`/artists/${album.artist_id}`}
                    className="hover:underline"
                  >
                    {artistNameById.get(album.artist_id) ?? "-"}
                  </Link>
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {album.album_type}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {album.release_date ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {pagedAlbums.map((album) => (
            <div key={album.id} className="relative flex flex-col gap-2">
              <Link href={`/albums/${album.id}`} className="flex flex-col gap-2">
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
              <div className="absolute right-2 top-2">
                <FavoriteButton
                  isFavorited={favoritedIds.has(album.id)}
                  isLoggedIn={Boolean(user)}
                  toggleAction={toggleAlbumFavorite.bind(
                    null,
                    album.id,
                    favoritedIds.has(album.id),
                  )}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-base leading-none shadow dark:bg-black/70 dark:text-zinc-50"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredAlbums.length > 0 ? (
        <Pagination
          page={page}
          total={filteredAlbums.length}
          basePath="/albums"
          params={paramsRecord}
        />
      ) : null}
    </div>
  );
}
