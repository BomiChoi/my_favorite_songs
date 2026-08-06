"use client";

import { useActionState } from "react";

import { deleteAgency, updateAgency, type AgencyFormState } from "../../actions";
import { AgencyForm } from "../../agency-form";

const initialState: AgencyFormState = { error: null };

type Agency = {
  id: string;
  name: string;
  ceo: string | null;
  founded_date: string | null;
};

export function EditAgencyForm({ agency }: { agency: Agency }) {
  const updateAgencyWithId = updateAgency.bind(null, agency.id);
  const [state, formAction, isPending] = useActionState(
    updateAgencyWithId,
    initialState,
  );

  return (
    <div className="flex flex-col gap-6">
      <AgencyForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="저장"
        defaultValues={agency}
      />

      <form
        action={deleteAgency.bind(null, agency.id)}
        onSubmit={(event) => {
          if (!confirm(`정말 "${agency.name}"을(를) 삭제할까요?`)) {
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
