"use client";

type CategoryFormProps = {
  formAction: (formData: FormData) => void;
  error: string | null;
  isPending: boolean;
  submitLabel: string;
  classificationOptions: string[];
  defaultValues?: {
    name: string;
    classification: string;
  };
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";
const labelClass = "text-sm text-zinc-700 dark:text-zinc-300";

export function CategoryForm({
  formAction,
  error,
  isPending,
  submitLabel,
  classificationOptions,
  defaultValues,
}: CategoryFormProps) {
  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className={labelClass}>
          카테고리명
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          defaultValue={defaultValues?.name}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="classification" className={labelClass}>
          분류
        </label>
        <input
          id="classification"
          name="classification"
          type="text"
          required
          list="classification-suggestions"
          defaultValue={defaultValues?.classification}
          className={inputClass}
        />
        <datalist id="classification-suggestions">
          {classificationOptions.map((classification) => (
            <option key={classification} value={classification} />
          ))}
        </datalist>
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
