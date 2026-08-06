import Link from "next/link";

import { toggleArtistFavorite } from "@/app/actions";
import { FavoriteButton } from "@/app/favorite-button";
import { ARTIST_TYPE_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export default async function ArtistsPage() {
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

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        아티스트
      </h1>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : artists.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 아티스트가 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-2xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium"></th>
              <th className="py-2 font-medium">이름</th>
              <th className="py-2 font-medium">활동유형</th>
              <th className="py-2 font-medium">기획사</th>
              <th className="py-2 font-medium">데뷔일</th>
            </tr>
          </thead>
          <tbody>
            {artists.map((artist) => (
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
      )}
    </div>
  );
}
