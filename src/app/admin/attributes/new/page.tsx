"use client";

import { useActionState } from "react";

import { createAttribute, type AttributeFormState } from "../actions";
import { AttributeForm } from "../attribute-form";

const initialState: AttributeFormState = { error: null };

export default function NewAttributePage() {
  const [state, formAction, isPending] = useActionState(
    createAttribute,
    initialState,
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        속성 추가
      </h1>
      <AttributeForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="추가"
      />
    </div>
  );
}
