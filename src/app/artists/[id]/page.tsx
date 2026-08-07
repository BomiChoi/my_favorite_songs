import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { toggleArtistFavorite } from "@/app/actions";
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
    { data: groupMembersRaw },
    { data: allArtists },
  ] = await Promise.all([
    supabase
      .from("artists")
      .select(
        "id, name, real_name, type, gender, birth_date, agency_id, debut_date, remarks",
      )
      .eq("id", id)
      .single(),
    supabase
      .from("albums")
      .select("id, title, album_type, release_date, cover_image_url")
      .eq("artist_id", id)
      .order("release_date", { ascending: false, nullsFirst: false }),
    supabase.from("group_members").select("id, group_id, member_id"),
    supabase.from("artists").select("id, name"),
  ]);

  if (!artist) {
    notFound();
  }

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
                    {album.album_type}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
