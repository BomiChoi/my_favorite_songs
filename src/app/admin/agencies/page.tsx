import Link from "next/link";

import { getPage, paginate, Pagination } from "@/app/pagination";
import { SortableTh, sortByField, toParamsRecord, type SortDir } from "@/app/sortable-th";
import { createClient } from "@/lib/supabase/server";

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

export default async function AdminAgenciesPage({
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
  const { data: agencies, error } = await supabase
    .from("agencies")
    .select("id, name, ceo, founded_date")
    .order("name");

  const allAgencies = agencies ?? [];
  const filteredAgencies = allAgencies.filter((agency) => {
    if (!q) return true;
    const haystack = `${agency.name} ${agency.ceo ?? ""}`.toLowerCase();
    return haystack.includes(q.toLowerCase());
  });

  const sortedAgencies = sortByField(filteredAgencies, sortField, sortDir, (agency, field) => {
    switch (field) {
      case "name":
        return agency.name;
      case "ceo":
        return agency.ceo;
      case "founded_date":
        return agency.founded_date;
      default:
        return null;
    }
  });

  const hasActiveFilter = Boolean(q);
  const paramsRecord = toParamsRecord(params);
  const page = getPage(params);
  const pagedAgencies = paginate(sortedAgencies, page);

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

      <form className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="q" className="text-sm text-zinc-700 dark:text-zinc-300">
            검색
          </label>
          <input
            id="q"
            name="q"
            type="text"
            placeholder="회사명 또는 대표"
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
            href="/admin/agencies"
            className="text-sm text-zinc-500 underline dark:text-zinc-500"
          >
            초기화
          </Link>
        ) : null}
      </form>

      {error ? (
        <p className="text-red-600 dark:text-red-400">{error.message}</p>
      ) : allAgencies.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          등록된 기획사가 없습니다.
        </p>
      ) : filteredAgencies.length === 0 ? (
        <p className="text-zinc-500 dark:text-zinc-500">
          조건에 맞는 기획사가 없습니다.
        </p>
      ) : (
        <>
          <table className="w-full max-w-2xl border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <SortableTh
                  label="회사명"
                  field="name"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/agencies"
                  params={paramsRecord}
                />
                <SortableTh
                  label="대표"
                  field="ceo"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/agencies"
                  params={paramsRecord}
                />
                <SortableTh
                  label="설립일"
                  field="founded_date"
                  sortField={sortField}
                  sortDir={sortDir}
                  basePath="/admin/agencies"
                  params={paramsRecord}
                />
                <th className="py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {pagedAgencies.map((agency) => (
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
          <Pagination
            page={page}
            total={filteredAgencies.length}
            basePath="/admin/agencies"
            params={paramsRecord}
          />
        </>
      )}
    </div>
  );
}
