"use client";

import { useActionState } from "react";

import { createAgency, type AgencyFormState } from "../actions";
import { AgencyForm } from "../agency-form";

const initialState: AgencyFormState = { error: null };

export default function NewAgencyPage() {
  const [state, formAction, isPending] = useActionState(
    createAgency,
    initialState,
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
        기획사 추가
      </h1>
      <AgencyForm
        formAction={formAction}
        error={state.error}
        isPending={isPending}
        submitLabel="추가"
      />
    </div>
  );
}
