import Link from "next/link";

import { ARTIST_TYPE_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export default async function ArtistsPage() {
  const supabase = await createClient();
  const { data: artists, error } = await supabase
    .from("artists")
    .select("id, name, type, agency, debut_date")
    .order("name");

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
              <th className="py-2 font-medium">이름</th>
              <th className="py-2 font-medium">활동유형</th>
              <th className="py-2 font-medium">소속사</th>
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
                  {artist.agency ?? "-"}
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
