import Link from "next/link";

import { ARTIST_TYPE_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export default async function AdminArtistsPage() {
  const supabase = await createClient();
  const [{ data: artists, error }, { data: agencies }] = await Promise.all([
    supabase
      .from("artists")
      .select("id, name, type, debut_date, agency_id")
      .order("name"),
    supabase.from("agencies").select("id, name"),
  ]);

  const agencyNameById = new Map(
    (agencies ?? []).map((agency) => [agency.id, agency.name]),
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          아티스트 관리
        </h1>
        <Link
          href="/admin/artists/new"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          + 아티스트 추가
        </Link>
      </div>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : artists.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 아티스트가 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-3xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium">이름</th>
              <th className="py-2 font-medium">활동유형</th>
              <th className="py-2 font-medium">기획사</th>
              <th className="py-2 font-medium">데뷔일</th>
              <th className="py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {artists.map((artist) => (
              <tr
                key={artist.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2 text-black dark:text-zinc-50">
                  {artist.name}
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
                <td className="py-2 text-right">
                  <Link
                    href={`/admin/artists/${artist.id}/edit`}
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
