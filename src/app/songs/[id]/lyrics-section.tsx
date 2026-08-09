"use client";

import { useState } from "react";

const PREVIEW_LINE_COUNT = 10;

export function LyricsSection({ lyrics }: { lyrics: string }) {
  const [expanded, setExpanded] = useState(false);
  const lines = lyrics.split("\n");
  const isLong = lines.length > PREVIEW_LINE_COUNT;
  const previewText = lines.slice(0, PREVIEW_LINE_COUNT).join("\n");
  const showFull = expanded || !isLong;

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
        가사
      </h2>
      <div className="relative">
        <p className="whitespace-pre-line text-sm text-zinc-700 dark:text-zinc-300">
          {showFull ? lyrics : previewText}
        </p>
        {!showFull ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent dark:from-black" />
        ) : null}
      </div>
      {isLong ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="w-fit text-sm text-black underline dark:text-zinc-50"
        >
          {expanded ? "접기" : "가사 더보기"}
        </button>
      ) : null}
    </div>
  );
}
