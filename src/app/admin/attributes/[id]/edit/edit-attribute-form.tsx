"use client";

import { useActionState } from "react";

import {
  deleteAttribute,
  updateAttribute,
  type AttributeFormState,
} from "../../actions";
import { AttributeForm } from "../../attribute-form";

const initialState: AttributeFormState = { error: null };

type Attribute = {
  id: string;
  name: string;
};

export function EditAttributeForm({ attribute }: { attribute: Attribute }) {
  const updateAttributeWithId = updateAttribute.bind(null, attribute.id);
  const [state, formAction, isPending] = useActionState(
    updateAttributeWithId,
    initialState,
  );

  return (
    <div className="flex flex-col gap-6">
      <AttributeForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="저장"
        defaultValues={attribute}
      />

      <form
        action={deleteAttribute.bind(null, attribute.id)}
        onSubmit={(event) => {
          if (!confirm(`정말 "${attribute.name}"을(를) 삭제할까요?`)) {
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
