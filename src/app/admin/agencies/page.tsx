import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

export default async function AdminAgenciesPage() {
  const supabase = await createClient();
  const { data: agencies, error } = await supabase
    .from("agencies")
    .select("id, name, ceo, founded_date")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          기획사 관리
        </h1>
        <Link
          href="/admin/agencies/new"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          + 기획사 추가
        </Link>
      </div>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : agencies.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 기획사가 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-2xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium">회사명</th>
              <th className="py-2 font-medium">대표</th>
              <th className="py-2 font-medium">설립일</th>
              <th className="py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {agencies.map((agency) => (
              <tr
                key={agency.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2 text-black dark:text-zinc-50">
                  {agency.name}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {agency.ceo ?? "-"}
                </td>
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {agency.founded_date ?? "-"}
                </td>
                <td className="py-2 text-right">
                  <Link
                    href={`/admin/agencies/${agency.id}/edit`}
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
