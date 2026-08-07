"use client";

import { useActionState } from "react";

import { createCategory, type CategoryFormState } from "../actions";
import { CategoryForm } from "../category-form";

const initialState: CategoryFormState = { error: null };

export function NewCategoryForm({
  classificationOptions,
}: {
  classificationOptions: string[];
}) {
  const [state, formAction, isPending] = useActionState(
    createCategory,
    initialState,
  );

  return (
    <CategoryForm
      formAction={formAction}
      error={state.error}
      isPending={isPending}
      submitLabel="추가"
      classificationOptions={classificationOptions}
    />
  );
}
