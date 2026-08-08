import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { toggleAlbumFavorite, toggleArtistFavorite, toggleSongFavorite } from "@/app/actions";
import { FavoriteButton } from "@/app/favorite-button";
import { ARTIST_TYPE_LABEL, GENDER_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export default async function ArtistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [
    { data: artist },
    { data: albums },
    { data: songs },
    { data: groupMembersRaw },
    { data: allArtists },
  ] = await Promise.all([
    supabase
      .from("artists")
      .select(
        "id, name, real_name, type, gender, birth_date, agency_id, debut_date, remarks, fandom, official_color, official_color_code, lightstick",
      )
      .eq("id", id)
      .single(),
    supabase
      .from("albums")
      .select("id, title, album_type, release_date, cover_image_url")
      .eq("artist_id", id)
      .order("release_date", { ascending: false, nullsFirst: false }),
    supabase
      .from("songs")
      .select("id, title, genre, bpm")
      .eq("artist_id", id)
      .order("title"),
    supabase.from("group_members").select("id, group_id, member_id"),
    supabase.from("artists").select("id, name"),
  ]);

  if (!artist) {
    notFound();
  }

  const albumIds = (albums ?? []).map((album) => album.id);
  const songIds = (songs ?? []).map((song) => song.id);

  const [{ data: albumFavs }, { data: songFavs }] = await Promise.all([
    user && albumIds.length
      ? supabase
          .from("album_favorites")
          .select("album_id")
          .eq("user_id", user.id)
          .in("album_id", albumIds)
      : Promise.resolve({ data: [] as { album_id: string }[] }),
    user && songIds.length
      ? supabase
          .from("song_favorites")
          .select("song_id")
          .eq("user_id", user.id)
          .in("song_id", songIds)
      : Promise.resolve({ data: [] as { song_id: string }[] }),
  ]);
  const favoritedAlbumIds = new Set((albumFavs ?? []).map((fav) => fav.album_id));
  const favoritedSongIds = new Set((songFavs ?? []).map((fav) => fav.song_id));

  const { data: agency } = artist.agency_id
    ? await supabase
        .from("agencies")
        .select("id, name")
        .eq("id", artist.agency_id)
        .single()
    : { data: null };

  const isFavorited = user
    ? Boolean(
        (
          await supabase
            .from("artist_favorites")
            .select("id")
            .eq("user_id", user.id)
            .eq("artist_id", id)
            .maybeSingle()
        ).data,
      )
    : false;

  const artistNameById = new Map(
    (allArtists ?? []).map((a) => [a.id, a.name]),
  );

  const memberNames =
    artist.type === "group"
      ? (groupMembersRaw ?? [])
          .filter((row) => row.group_id === id)
          .map((row) => artistNameById.get(row.member_id) ?? "(삭제된 아티스트)")
      : [];
  const groupNames =
    artist.type === "solo"
      ? (groupMembersRaw ?? [])
          .filter((row) => row.member_id === id)
          .map((row) => artistNameById.get(row.group_id) ?? "(삭제된 아티스트)")
      : [];

  return (
    <div className="flex flex-1 flex-col gap-8 px-6 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          {artist.name}
        </h1>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          <dt>본명</dt>
          <dd>{artist.real_name ?? "-"}</dd>
          <dt>활동유형</dt>
          <dd>{ARTIST_TYPE_LABEL[artist.type] ?? artist.type}</dd>
          <dt>성별</dt>
          <dd>{artist.gender ? (GENDER_LABEL[artist.gender] ?? artist.gender) : "-"}</dd>
          <dt>생일</dt>
          <dd>{artist.birth_date ?? "-"}</dd>
          <dt>기획사</dt>
          <dd>{agency?.name ?? "-"}</dd>
          <dt>데뷔일</dt>
          <dd>{artist.debut_date ?? "-"}</dd>
          <dt>팬덤</dt>
          <dd>{artist.fandom ?? "-"}</dd>
          <dt>공식색</dt>
          <dd>{artist.official_color ?? "-"}</dd>
          <dt>공식색 코드</dt>
          <dd className="flex items-center gap-1.5">
            {artist.official_color_code ? (
              <span
                className="inline-block h-3 w-3 shrink-0 rounded-full border border-zinc-300 dark:border-zinc-600"
                style={{ backgroundColor: artist.official_color_code }}
              />
            ) : null}
            {artist.official_color_code ?? "-"}
          </dd>
          <dt>응원봉</dt>
          <dd>{artist.lightstick ?? "-"}</dd>
          {artist.remarks ? (
            <>
              <dt>비고</dt>
              <dd className="whitespace-pre-line">{artist.remarks}</dd>
            </>
          ) : null}
        </dl>
        {user ? (
          <form action={toggleArtistFavorite.bind(null, id, isFavorited)}>
            <button
              type="submit"
              className="mt-1 w-fit rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-black dark:border-zinc-700 dark:text-zinc-50"
            >
              {isFavorited ? "★ 즐겨찾기됨" : "☆ 즐겨찾기"}
            </button>
          </form>
        ) : (
          <Link
            href="/login"
            className="mt-1 w-fit text-sm text-zinc-500 underline dark:text-zinc-500"
          >
            로그인하면 즐겨찾기할 수 있어요
          </Link>
        )}
      </div>

      {artist.type === "group" ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            멤버
          </h2>
          {memberNames.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-500">
              등록된 멤버가 없습니다.
            </p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm text-black dark:text-zinc-50">
              {memberNames.map((name, index) => (
                <li key={index}>{name}</li>
              ))}
            </ul>
          )}
        </div>
      ) : artist.type === "solo" ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
            소속 그룹
          </h2>
          {groupNames.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-500">
              소속된 그룹이 없습니다.
            </p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm text-black dark:text-zinc-50">
              {groupNames.map((name, index) => (
                <li key={index}>{name}</li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
          앨범
        </h2>
        {(albums ?? []).length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-500">
            등록된 앨범이 없습니다.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {(albums ?? []).map((album) => (
              <div key={album.id} className="relative flex flex-col gap-2">
                <Link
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
                      {album.album_type}
                    </span>
                  </div>
                </Link>
                <div className="absolute right-2 top-2">
                  <FavoriteButton
                    isFavorited={favoritedAlbumIds.has(album.id)}
                    isLoggedIn={Boolean(user)}
                    toggleAction={toggleAlbumFavorite.bind(
                      null,
                      album.id,
                      favoritedAlbumIds.has(album.id),
                    )}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-base leading-none shadow dark:bg-black/70 dark:text-zinc-50"
                  />
                </div>
              </div>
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
            등록된 곡이 없습니다.
          </p>
        ) : (
          <table className="w-full max-w-2xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <th className="py-2 font-medium"></th>
                <th className="py-2 font-medium">곡 제목</th>
                <th className="py-2 font-medium">장르</th>
                <th className="py-2 font-medium">BPM</th>
              </tr>
            </thead>
            <tbody>
              {(songs ?? []).map((song) => (
                <tr
                  key={song.id}
                  className="border-b border-zinc-100 dark:border-zinc-900"
                >
                  <td className="py-2">
                    <FavoriteButton
                      isFavorited={favoritedSongIds.has(song.id)}
                      isLoggedIn={Boolean(user)}
                      toggleAction={toggleSongFavorite.bind(
                        null,
                        song.id,
                        favoritedSongIds.has(song.id),
                      )}
                    />
                  </td>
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
                    {song.bpm ?? "-"}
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
