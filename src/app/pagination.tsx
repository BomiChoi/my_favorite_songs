import Link from "next/link";

export const PAGE_SIZE = 20;

export function getPage(params: { [key: string]: string | string[] | undefined }): number {
  const raw = typeof params.page === "string" ? Number.parseInt(params.page, 10) : 1;
  return Number.isFinite(raw) && raw > 0 ? raw : 1;
}

export function paginate<T>(list: T[], page: number, pageSize: number = PAGE_SIZE): T[] {
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const clampedPage = Math.min(Math.max(page, 1), totalPages);
  const start = (clampedPage - 1) * pageSize;
  return list.slice(start, start + pageSize);
}

export function Pagination({
  page,
  pageSize = PAGE_SIZE,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize?: number;
  total: number;
  basePath: string;
  params: Record<string, string>;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);

  function buildHref(targetPage: number): string {
    const p = new URLSearchParams(params);
    if (targetPage <= 1) {
      p.delete("page");
    } else {
      p.set("page", String(targetPage));
    }
    const query = p.toString();
    return query ? `${basePath}?${query}` : basePath;
  }

  const disabledClass = "pointer-events-none text-zinc-300 dark:text-zinc-700";
  const linkClass = "text-black hover:underline dark:text-zinc-50";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-600 dark:text-zinc-400">
      <span>총 {total}건</span>
      {totalPages > 1 ? (
        <div className="flex items-center gap-3">
          <Link
            href={buildHref(currentPage - 1)}
            aria-disabled={currentPage <= 1}
            className={currentPage <= 1 ? disabledClass : linkClass}
          >
            이전
          </Link>
          <span>
            {currentPage} / {totalPages}
          </span>
          <Link
            href={buildHref(currentPage + 1)}
            aria-disabled={currentPage >= totalPages}
            className={currentPage >= totalPages ? disabledClass : linkClass}
          >
            다음
          </Link>
        </div>
      ) : null}
    </div>
  );
}
