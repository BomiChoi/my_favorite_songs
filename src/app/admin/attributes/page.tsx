import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

export default async function AdminAttributesPage() {
  const supabase = await createClient();
  const { data: attributes, error } = await supabase
    .from("attributes")
    .select("id, name")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          속성 관리
        </h1>
        <Link
          href="/admin/attributes/new"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          + 속성 추가
        </Link>
      </div>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : attributes.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 속성이 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-2xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium">속성명</th>
              <th className="py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {attributes.map((attribute) => (
              <tr
                key={attribute.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2 text-black dark:text-zinc-50">
                  {attribute.name}
                </td>
                <td className="py-2 text-right">
                  <Link
                    href={`/admin/attributes/${attribute.id}/edit`}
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
