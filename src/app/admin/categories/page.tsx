import Link from "next/link";

import { getPage, paginate, Pagination } from "@/app/pagination";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
import { createClient } from "@/lib/supabase/server";

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const classificationFilter =
    typeof params.classification === "string" ? params.classification : "";
  const sortField = typeof params.sort === "string" ? params.sort : "";
  const sortDir: SortDir =
    params.dir === "asc" || params.dir === "desc" ? params.dir : "";

  const supabase = await createClient();
  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, classification")
    .order("classification")
    .order("name");

  const allCategories = categories ?? [];
  const classificationOptions = [
    ...new Set(allCategories.map((category) => category.classification)),
  ].sort((a, b) => a.localeCompare(b, "ko"));

  const filteredCategories = allCategories.filter((category) => {
    if (classificationFilter && category.classification !== classificationFilter) {
      return false;
    }
    if (q && !category.name.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const sortedCategories = sortByField(filteredCategories, sortField, sortDir, (category, field) => {
    switch (field) {
      case "name":
        return category.name;
      case "classification":
        return category.classification;
      default:
        return null;
    }
  });

  const hasActiveFilter = Boolean(q || classificationFilter);
  const paramsRecord = toParamsRecord(params);
  const page = getPage(params);
  const pagedCategories = paginate(sortedCategories, page);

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

      <form className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="q" className="text-sm text-zinc-700 dark:text-zinc-300">
            검색
          </label>
          <input
            id="q"
            name="q"
            type="text"
            placeholder="카테고리명"
            defaultValue={q}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="classification"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            분류
          </label>
          <select
            id="classification"
            name="classification"
            defaultValue={classificationFilter}
            className={inputClass}
          >
            <option value="">전체</option>
            {classificationOptions.map((classification) => (
              <option key={classification} value={classification}>
                {classification}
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
            href="/admin/categories"
            className="text-sm text-zinc-500 underline dark:text-zinc-500"
          >
            초기화
          </Link>
        ) : null}
      </form>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : allCategories.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 카테고리가 없습니다.
        </p>
      ) : filteredCategories.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          조건에 맞는 카테고리가 없습니다.
        </p>
      ) : (
        <>
          <table className="w-full max-w-2xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <SortableTh
                  label="분류"
                  field="classification"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/categories"
                  params={paramsRecord}
                />
                <SortableTh
                  label="카테고리명"
                  field="name"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/categories"
                  params={paramsRecord}
                />
                <th className="py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {pagedCategories.map((category) => (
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
          <Pagination
            page={page}
            total={filteredCategories.length}
            basePath="/admin/categories"
            params={paramsRecord}
          />
        </>
      )}
    </div>
  );
}
