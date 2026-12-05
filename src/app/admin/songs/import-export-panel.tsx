"use client";

import { useActionState } from "react";

import { importSongsFromExcel, type ImportState } from "./import-actions";

const initialImportState: ImportState = {
  status: "idle",
  successCount: 0,
  errors: [],
};

export function ImportExportPanel({ exportHref }: { exportHref: string }) {
  const [state, formAction, isPending] = useActionState(
    importSongsFromExcel,
    initialImportState,
  );

  return (
    <div className="flex flex-col gap-3 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={exportHref}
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
        추가합니다. 아티스트/앨범/카테고리/작사/작곡/편곡에 기존에 없는
        이름을 적으면 자동으로 새로 등록됩니다 — 새 아티스트는 메인
        아티스트라면 활동유형 &quot;솔로&quot;로, 작사/작곡/편곡 크레딧이라면
        &quot;기타&quot;로 등록되고, 새 앨범은 해당 곡의 아티스트 소속으로
        종류 &quot;미정&quot;으로 등록되니 필요하면 나중에 아티스트/앨범 관리
        화면에서 값을 수정해주세요. 카테고리는 &quot;분류:이름&quot; 형식으로
        쉼표 구분해 입력하세요 (예: 계절:여름, 계절:봄 — 이 형식이 아니면
        등록되지 않습니다). 앨범은 앨범명만 입력하면 기존 수록곡 순서가
        유지되고, &quot;앨범명:순서&quot;처럼 뒤에 숫자를 붙이면 그 순서로
        지정/변경됩니다 (예: 정규 1집:3, 리패키지:1). 작사/작곡/편곡은
        아티스트명을 쉼표로 나열한 순서가 그대로 크레딧 순서로 저장됩니다
        (예: 지코, 페노메코). 뮤직비디오는 유튜브 링크만 인정되며, 올바른
        형식이 아니면 그 행은 저장되지 않습니다. 정해진
        컬럼(곡ID/제목/아티스트/앨범/조성/BPM/장르/카테고리/작사/작곡/편곡/가사/뮤직비디오/비고)
        외에 새 컬럼명을 추가하면 새 속성으로 자동 등록되고, 해당 컬럼의 값은
        그 속성 점수로 저장됩니다.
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
