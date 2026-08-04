"use client";

type ArtistFormProps = {
  formAction: (formData: FormData) => void;
  error: string | null;
  isPending: boolean;
  submitLabel: string;
  defaultValues?: {
    name: string;
    type: string;
    agency: string | null;
    debut_date: string | null;
  };
};

export function ArtistForm({
  formAction,
  error,
  isPending,
  submitLabel,
  defaultValues,
}: ArtistFormProps) {
  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label
          htmlFor="name"
          className="text-sm text-zinc-700 dark:text-zinc-300"
        >
          이름
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          defaultValue={defaultValues?.name}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="type"
          className="text-sm text-zinc-700 dark:text-zinc-300"
        >
          활동유형
        </label>
        <select
          id="type"
          name="type"
          required
          defaultValue={defaultValues?.type ?? "solo"}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        >
          <option value="solo">솔로</option>
          <option value="group">그룹</option>
          <option value="other">기타</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="agency"
          className="text-sm text-zinc-700 dark:text-zinc-300"
        >
          소속사
        </label>
        <input
          id="agency"
          name="agency"
          type="text"
          defaultValue={defaultValues?.agency ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="debut_date"
          className="text-sm text-zinc-700 dark:text-zinc-300"
        >
          데뷔일
        </label>
        <input
          id="debut_date"
          name="debut_date"
          type="date"
          defaultValue={defaultValues?.debut_date ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        />
      </div>

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-black px-4 py-2 text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
      >
        {isPending ? "저장 중..." : submitLabel}
      </button>
    </form>
  );
}
