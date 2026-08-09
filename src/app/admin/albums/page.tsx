import Link from "next/link";

import { getPage, paginate, Pagination } from "@/app/pagination";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
import { createClient } from "@/lib/supabase/server";

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export default async function AdminAlbumsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const artistFilter = typeof params.artist === "string" ? params.artist : "";
  const albumTypeFilter =
    typeof params.album_type === "string" ? params.album_type : "";
  const yearFilter = typeof params.year === "string" ? params.year : "";
  const sortField = typeof params.sort === "string" ? params.sort : "";
  const sortDir: SortDir =
    params.dir === "asc" || params.dir === "desc" ? params.dir : "";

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

  const allAlbums = albums ?? [];
  const artistIdsWithAlbums = new Set(allAlbums.map((album) => album.artist_id));
  const artistOptions = (artists ?? [])
    .filter((artist) => artistIdsWithAlbums.has(artist.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const albumTypeOptions = [
    ...new Set(allAlbums.map((album) => album.album_type).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "ko"));
  const yearOptions = [
    ...new Set(
      allAlbums
        .map((album) =>
          album.release_date ? new Date(album.release_date).getFullYear() : null,
        )
        .filter((year): year is number => year !== null),
    ),
  ].sort((a, b) => b - a);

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
      case "album_number":
        return album.album_number;
      case "release_date":
        return album.release_date;
      default:
        return null;
    }
  });

  const hasActiveFilter = Boolean(q || artistFilter || albumTypeFilter || yearFilter);
  const paramsRecord = toParamsRecord(params);
  const page = getPage(params);
  const pagedAlbums = paginate(sortedAlbums, page);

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
            href="/admin/albums"
            className="text-sm text-zinc-500 underline dark:text-zinc-500"
          >
            초기화
          </Link>
        ) : null}
      </form>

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
      ) : (
        <>
          <table className="w-full max-w-3xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <SortableTh
                  label="아티스트"
                  field="artist"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/albums"
                  params={paramsRecord}
                />
                <SortableTh
                  label="앨범 제목"
                  field="title"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/albums"
                  params={paramsRecord}
                />
                <SortableTh
                  label="종류"
                  field="album_type"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/albums"
                  params={paramsRecord}
                />
                <SortableTh
                  label="번호"
                  field="album_number"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/albums"
                  params={paramsRecord}
                />
                <SortableTh
                  label="발매일"
                  field="release_date"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/albums"
                  params={paramsRecord}
                />
                <th className="py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {pagedAlbums.map((album) => (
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
          <Pagination
            page={page}
            total={filteredAlbums.length}
            basePath="/admin/albums"
            params={paramsRecord}
          />
        </>
      )}
    </div>
  );
}
