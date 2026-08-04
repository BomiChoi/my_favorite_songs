"use client";

import { useActionState } from "react";

import {
  addGroupMember,
  removeGroupMember,
  type GroupMemberFormState,
} from "./group-member-actions";

type MemberRow = { id: string; member_id: string; memberName: string };

const initialState: GroupMemberFormState = { error: null };

export function GroupMembersManager({
  groupId,
  members,
  memberOptions,
}: {
  groupId: string;
  members: MemberRow[];
  memberOptions: { id: string; name: string }[];
}) {
  const boundAdd = addGroupMember.bind(null, groupId);
  const [state, formAction, isPending] = useActionState(
    boundAdd,
    initialState,
  );

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        멤버
      </h2>

      {members.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          등록된 멤버가 없습니다.
        </p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {members.map((member) => (
            <li key={member.id} className="flex items-center gap-2">
              <span className="text-black dark:text-zinc-50">
                {member.memberName}
              </span>
              <form
                action={removeGroupMember.bind(null, groupId, member.id)}
                onSubmit={(event) => {
                  if (
                    !confirm(
                      `"${member.memberName}"을(를) 멤버에서 제거할까요?`,
                    )
                  ) {
                    event.preventDefault();
                  }
                }}
              >
                <button
                  type="submit"
                  className="text-red-600 underline dark:text-red-400"
                >
                  제거
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-sm text-zinc-700 dark:text-zinc-300">
            아티스트 (솔로)
          </label>
          <select
            name="member_id"
            required
            defaultValue=""
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          >
            <option value="" disabled>
              선택하세요
            </option>
            {memberOptions.map((artist) => (
              <option key={artist.id} value={artist.id}>
                {artist.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={isPending || memberOptions.length === 0}
          className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {isPending ? "추가 중..." : "추가"}
        </button>
      </form>

      {memberOptions.length === 0 && members.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          멤버로 추가할 솔로 아티스트가 없습니다. 먼저 솔로 아티스트를
          등록해주세요.
        </p>
      ) : null}

      {state.error ? (
        <p className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
