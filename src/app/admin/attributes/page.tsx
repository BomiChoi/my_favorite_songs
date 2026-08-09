import Link from "next/link";

import { getPage, paginate, Pagination } from "@/app/pagination";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
import { createClient } from "@/lib/supabase/server";

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export default async function AdminAttributesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const sortField = typeof params.sort === "string" ? params.sort : "";
  const sortDir: SortDir =
    params.dir === "asc" || params.dir === "desc" ? params.dir : "";

  const supabase = await createClient();
  const { data: attributes, error } = await supabase
    .from("attributes")
    .select("id, name")
    .order("name");

  const allAttributes = attributes ?? [];
  const filteredAttributes = allAttributes.filter((attribute) =>
    q ? attribute.name.toLowerCase().includes(q.toLowerCase()) : true,
  );

  const sortedAttributes = sortByField(filteredAttributes, sortField, sortDir, (attribute, field) => {
    switch (field) {
      case "name":
        return attribute.name;
      default:
        return null;
    }
  });

  const hasActiveFilter = Boolean(q);
  const paramsRecord = toParamsRecord(params);
  const page = getPage(params);
  const pagedAttributes = paginate(sortedAttributes, page);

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

      <form className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="q" className="text-sm text-zinc-700 dark:text-zinc-300">
            검색
          </label>
          <input
            id="q"
            name="q"
            type="text"
            placeholder="속성명"
            defaultValue={q}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          className="rounded-md bg-black px-4 py-2 text-sm text-white dark:bg-white dark:text-black"
        >
          검색
        </button>
        {hasActiveFilter ? (
          <Link
            href="/admin/attributes"
            className="text-sm text-zinc-500 underline dark:text-zinc-500"
          >
            초기화
          </Link>
        ) : null}
      </form>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : allAttributes.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 속성이 없습니다.
        </p>
      ) : filteredAttributes.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          조건에 맞는 속성이 없습니다.
        </p>
      ) : (
        <>
          <table className="w-full max-w-2xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <SortableTh
                  label="속성명"
                  field="name"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/attributes"
                  params={paramsRecord}
                />
                <th className="py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {pagedAttributes.map((attribute) => (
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
          <Pagination
            page={page}
            total={filteredAttributes.length}
            basePath="/admin/attributes"
            params={paramsRecord}
          />
        </>
      )}
    </div>
  );
}
