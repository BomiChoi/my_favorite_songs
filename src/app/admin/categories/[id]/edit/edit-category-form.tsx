"use client";

import { useActionState } from "react";

import {
  deleteCategory,
  updateCategory,
  type CategoryFormState,
} from "../../actions";
import { CategoryForm } from "../../category-form";

const initialState: CategoryFormState = { error: null };

type Category = {
  id: string;
  name: string;
  classification: string;
};

export function EditCategoryForm({
  category,
  classificationOptions,
}: {
  category: Category;
  classificationOptions: string[];
}) {
  const updateCategoryWithId = updateCategory.bind(null, category.id);
  const [state, formAction, isPending] = useActionState(
    updateCategoryWithId,
    initialState,
  );

  return (
    <div className="flex flex-col gap-6">
      <CategoryForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="저장"
        classificationOptions={classificationOptions}
        defaultValues={category}
      />

      <form
        action={deleteCategory.bind(null, category.id)}
        onSubmit={(event) => {
          if (!confirm(`정말 "${category.name}"을(를) 삭제할까요?`)) {
            event.preventDefault();
          }
        }}
      >
        <button
          type="submit"
          className="text-sm text-red-600 underline dark:text-red-400"
        >
          삭제
        </button>
      </form>
    </div>
  );
}
