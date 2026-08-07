"use client";

import { useActionState } from "react";

import { importSongsFromExcel, initialImportState } from "./import-actions";

export function ImportExportPanel() {
  const [state, formAction, isPending] = useActionState(
    importSongsFromExcel,
    initialImportState,
  );

  return (
    <div className="flex flex-col gap-3 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-3">
        <a
          href="/admin/songs/export"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-black dark:border-zinc-700 dark:text-zinc-50"
        >
          엑셀 다운로드
        </a>
        <form action={formAction} className="flex flex-wrap items-center gap-2">
          <input
            type="file"
            name="file"
            accept=".xlsx,.xls"
            required
            className="text-sm text-zinc-700 dark:text-zinc-300"
          />
          <button
            type="submit"
            disabled={isPending}
            className="rounded-md bg-black px-3 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {isPending ? "업로드 중..." : "엑셀 업로드"}
          </button>
        </form>
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-500">
        업로드 시 곡ID가 있으면 해당 곡을 수정하고, 비어있으면 새 곡으로
        추가합니다. 카테고리는 &quot;분류:이름&quot; 형식으로 쉼표 구분해
        입력하세요 (예: 계절:여름, 계절:봄).
      </p>

      {state.status === "done" ? (
        <div className="flex flex-col gap-1 text-sm">
          <p className="text-zinc-700 dark:text-zinc-300">
            {state.successCount}곡 저장 완료
            {state.errors.length > 0
              ? ` · ${state.errors.length}건 오류/경고`
              : ""}
          </p>
          {state.errors.length > 0 ? (
            <ul className="flex flex-col gap-0.5 text-red-600 dark:text-red-400">
              {state.errors.map((err, index) => (
                <li key={index}>{err}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
