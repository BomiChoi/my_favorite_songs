import Link from "next/link";

import { createClient } from "@/lib/supabase/server";

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, classification")
    .order("classification")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          카테고리 관리
        </h1>
        <Link
          href="/admin/categories/new"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          + 카테고리 추가
        </Link>
      </div>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : categories.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 카테고리가 없습니다.
        </p>
      ) : (
        <table className="w-full max-w-2xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <th className="py-2 font-medium">분류</th>
              <th className="py-2 font-medium">카테고리명</th>
              <th className="py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr
                key={category.id}
                className="border-b border-zinc-100 dark:border-zinc-900"
              >
                <td className="py-2 text-zinc-600 dark:text-zinc-400">
                  {category.classification}
                </td>
                <td className="py-2 text-black dark:text-zinc-50">
                  {category.name}
                </td>
                <td className="py-2 text-right">
                  <Link
                    href={`/admin/categories/${category.id}/edit`}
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
