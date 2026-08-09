import Link from "next/link";

import { toggleArtistFavorite } from "@/app/actions";
import { FavoriteButton } from "@/app/favorite-button";
import { getPage, paginate, Pagination } from "@/app/pagination";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
import { ARTIST_TYPE_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export default async function ArtistsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const typeFilter = typeof params.type === "string" ? params.type : "";
  const agencyFilter = typeof params.agency === "string" ? params.agency : "";
  const sortField = typeof params.sort === "string" ? params.sort : "";
  const sortDir: SortDir =
    params.dir === "asc" || params.dir === "desc" ? params.dir : "";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: artists, error }, { data: agencies }, { data: favs }] =
    await Promise.all([
      supabase
        .from("artists")
        .select("id, name, type, agency_id, debut_date")
        .order("name"),
      supabase.from("agencies").select("id, name"),
      user
        ? supabase.from("artist_favorites").select("artist_id").eq("user_id", user.id)
        : Promise.resolve({ data: [] as { artist_id: string }[] }),
    ]);

  const agencyNameById = new Map(
    (agencies ?? []).map((agency) => [agency.id, agency.name]),
  );
  const favoritedIds = new Set((favs ?? []).map((fav) => fav.artist_id));

  const allArtists = artists ?? [];
  const typeOptions = [
    ...new Set(allArtists.map((artist) => artist.type)),
  ].sort();
  const agencyIdsWithArtists = new Set(
    allArtists
      .map((artist) => artist.agency_id)
      .filter((id): id is string => Boolean(id)),
  );
  const agencyOptions = (agencies ?? [])
    .filter((agency) => agencyIdsWithArtists.has(agency.id))
    .sort((a, b) => a.name.localeCompare(b.name));

  const filteredArtists = allArtists.filter((artist) => {
    if (typeFilter && artist.type !== typeFilter) return false;
    if (agencyFilter && artist.agency_id !== agencyFilter) return false;
    if (q && !artist.name.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const sortedArtists = sortByField(filteredArtists, sortField, sortDir, (artist, field) => {
    switch (field) {
      case "name":
        return artist.name;
      case "type":
        return ARTIST_TYPE_LABEL[artist.type] ?? artist.type;
      case "agency":
        return artist.agency_id ? (agencyNameById.get(artist.agency_id) ?? "") : "";
      case "debut_date":
        return artist.debut_date;
      default:
        return null;
    }
  });

  const hasActiveFilter = Boolean(q || typeFilter || agencyFilter);
  const paramsRecord = toParamsRecord(params);
  const page = getPage(params);
  const pagedArtists = paginate(sortedArtists, page);

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        아티스트
      </h1>

      <form className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="q" className="text-sm text-zinc-700 dark:text-zinc-300">
            이름
          </label>
          <input
            id="q"
            name="q"
            type="text"
            placeholder="아티스트 이름"
            defaultValue={q}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="type"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            활동유형
          </label>
          <select
            id="type"
            name="type"
            defaultValue={typeFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {typeOptions.map((type) => (
              <option key={type} value={type}>
                {ARTIST_TYPE_LABEL[type] ?? type}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="agency"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            소속사
          </label>
          <select
            id="agency"
            name="agency"
            defaultValue={agencyFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {agencyOptions.map((agency) => (
              <option key={agency.id} value={agency.id}>
                {agency.name}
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
            href="/artists"
            className="text-sm text-zinc-500 underline dark:text-zinc-500"
          >
            초기화
          </Link>
        ) : null}
      </form>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : allArtists.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 아티스트가 없습니다.
        </p>
      ) : filteredArtists.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          조건에 맞는 아티스트가 없습니다.
        </p>
      ) : (
        <>
        <table className="w-full max-w-2xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium"></th>
              <SortableTh
                label="이름"
                field="name"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/artists"
                params={paramsRecord}
              />
              <SortableTh
                label="활동유형"
                field="type"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/artists"
                params={paramsRecord}
              />
              <SortableTh
                label="소속사"
                field="agency"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/artists"
                params={paramsRecord}
              />
              <SortableTh
                label="데뷔일"
                field="debut_date"
                sortField={sortField}
                sortDir={sortDir}
                basePath="/artists"
                params={paramsRecord}
              />
            </tr>
          </thead>
          <tbody>
            {pagedArtists.map((artist) => (
              <tr
                key={artist.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2">
                  <FavoriteButton
                    isFavorited={favoritedIds.has(artist.id)}
                    isLoggedIn={Boolean(user)}
                    toggleAction={toggleArtistFavorite.bind(
                      null,
                      artist.id,
                      favoritedIds.has(artist.id),
                    )}
                  />
                </td>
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
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {artist.debut_date ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          page={page}
          total={filteredArtists.length}
          basePath="/artists"
          params={paramsRecord}
        />
        </>
      )}
    </div>
  );
}
