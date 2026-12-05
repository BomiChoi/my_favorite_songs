import Link from "next/link";

export type SortDir = "asc" | "desc" | "";

export function toParamsRecord(
  raw: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" && value) out[key] = value;
  }
  return out;
}

// Applies a stable sort by the given field, using getValue to pull a
// comparable value per item. No-op when sortField/sortDir are empty (the
// "unsorted" state in the asc -> desc -> unsorted click cycle).
export function sortByField<T>(
  list: T[],
  sortField: string,
  sortDir: SortDir,
  getValue: (item: T, field: string) => string | number | null,
  // numeric: 문자열 속 숫자를 숫자로 비교한다 (예: "앨범:2" < "앨범:10").
  options: { numeric?: boolean } = {},
): T[] {
  if (!sortField || !sortDir) return list;
  const sorted = [...list].sort((a, b) => {
    const va = getValue(a, sortField);
    const vb = getValue(b, sortField);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === "number" && typeof vb === "number") return va - vb;
    return String(va).localeCompare(String(vb), "ko", {
      numeric: options.numeric ?? false,
    });
  });
  return sortDir === "asc" ? sorted : sorted.reverse();
}

export function SortableTh({
  label,
  field,
  sortField,
  sortDir,
  basePath,
  params,
  className,
}: {
  label: string;
  field: string;
  sortField: string;
  sortDir: SortDir;
  basePath: string;
  params: Record<string, string>;
  className?: string;
}) {
  const isActive = sortField === field;
  const nextDir: SortDir = !isActive
    ? "asc"
    : sortDir === "asc"
      ? "desc"
      : sortDir === "desc"
        ? ""
        : "asc";

  const nextParams = new URLSearchParams(params);
  if (nextDir) {
    nextParams.set("sort", field);
    nextParams.set("dir", nextDir);
  } else {
    nextParams.delete("sort");
    nextParams.delete("dir");
  }
  const query = nextParams.toString();
  const href = query ? `${basePath}?${query}` : basePath;
  const indicator = isActive && sortDir ? (sortDir === "asc" ? " ▲" : " ▼") : "";

  return (
    <th className={`py-2 font-medium${className ? ` ${className}` : ""}`}>
      <Link href={href} className="hover:underline">
        {label}
        {indicator}
      </Link>
    </th>
  );
}
