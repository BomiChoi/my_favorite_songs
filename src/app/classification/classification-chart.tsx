"use client";

import Link from "next/link";
import { useState } from "react";

type Point = { id: string; title: string; x: number; y: number };
type Artist = { id: string; name: string };

// Validated categorical palette, slots 1-3 (all-pairs safe for scatter).
// See dataviz skill: references/palette.md.
const SERIES_FILL = [
  "fill-[#2a78d6] dark:fill-[#3987e5]",
  "fill-[#eb6834] dark:fill-[#d95926]",
  "fill-[#1baf7a] dark:fill-[#199e70]",
];
const SERIES_BG = [
  "bg-[#2a78d6] dark:bg-[#3987e5]",
  "bg-[#eb6834] dark:bg-[#d95926]",
  "bg-[#1baf7a] dark:bg-[#199e70]",
];

const MARGIN = 44;
const PLOT_SIZE = 420;
const SIZE = PLOT_SIZE + MARGIN * 2;
const CENTER = MARGIN + PLOT_SIZE / 2;
const SCALE_MAX = 50;

function scaleX(value: number) {
  return CENTER + (value / SCALE_MAX) * (PLOT_SIZE / 2);
}
function scaleY(value: number) {
  return CENTER - (value / SCALE_MAX) * (PLOT_SIZE / 2);
}

type Hovered = {
  key: string;
  title: string;
  artistName: string;
  x: number;
  y: number;
  px: number;
  py: number;
};

export function ClassificationChart({
  artists,
  songsByArtist,
}: {
  artists: Artist[];
  songsByArtist: Record<string, Point[]>;
}) {
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null]);
  const [hovered, setHovered] = useState<Hovered | null>(null);

  function toggleArtist(artistId: string) {
    setSlots((prev) => {
      const idx = prev.indexOf(artistId);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = null;
        return next;
      }
      const freeIdx = prev.indexOf(null);
      if (freeIdx === -1) return prev;
      const next = [...prev];
      next[freeIdx] = artistId;
      return next;
    });
  }

  const artistById = new Map(artists.map((artist) => [artist.id, artist]));
  const selected = slots
    .map((id, slotIndex) =>
      id ? { artist: artistById.get(id)!, slotIndex } : null,
    )
    .filter((entry): entry is { artist: Artist; slotIndex: number } => entry !== null);

  const allFull = slots.every((slot) => slot !== null);

  const plotted = selected.flatMap(({ artist, slotIndex }) =>
    (songsByArtist[artist.id] ?? []).map((song) => ({
      ...song,
      artistId: artist.id,
      artistName: artist.name,
      slotIndex,
    })),
  );

  const tooltipWidth = 180;
  const tooltipHeight = 56;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-3">
          {artists.map((artist) => {
            const isSelected = slots.includes(artist.id);
            return (
              <label
                key={artist.id}
                className={`flex items-center gap-1.5 text-sm ${
                  !isSelected && allFull
                    ? "text-zinc-400 dark:text-zinc-600"
                    : "text-zinc-700 dark:text-zinc-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  disabled={!isSelected && allFull}
                  onChange={() => toggleArtist(artist.id)}
                />
                {artist.name}
              </label>
            );
          })}
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          최대 3명까지 함께 비교할 수 있어요.
        </p>
      </div>

      {artists.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          청량-다크 점수와 신남-아련 점수가 모두 입력된 곡이 아직 없습니다.
          관리자 페이지에서 곡에 점수를 입력하면 여기에 표시돼요.
        </p>
      ) : selected.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          아티스트를 선택하면 분류표에 곡이 표시돼요.
        </p>
      ) : (
        <>
          {selected.length >= 2 ? (
            <div className="flex flex-wrap gap-3 text-sm">
              {selected.map(({ artist, slotIndex }) => (
                <span key={artist.id} className="flex items-center gap-1.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${SERIES_BG[slotIndex]}`}
                  />
                  <span className="text-zinc-700 dark:text-zinc-300">
                    {artist.name}
                  </span>
                </span>
              ))}
            </div>
          ) : null}

          <div className="w-full max-w-xl">
            <svg
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="w-full"
              role="img"
              aria-label="노래 분류표: 가로축 청량-다크 점수, 세로축 신남-아련 점수"
            >
              <rect
                x={MARGIN}
                y={MARGIN}
                width={PLOT_SIZE}
                height={PLOT_SIZE}
                fill="none"
                className="stroke-zinc-200 dark:stroke-zinc-800"
                strokeWidth={1}
              />
              {[-25, 25].map((value) => (
                <line
                  key={`gx-${value}`}
                  x1={scaleX(value)}
                  x2={scaleX(value)}
                  y1={MARGIN}
                  y2={MARGIN + PLOT_SIZE}
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                  strokeWidth={1}
                />
              ))}
              {[-25, 25].map((value) => (
                <line
                  key={`gy-${value}`}
                  y1={scaleY(value)}
                  y2={scaleY(value)}
                  x1={MARGIN}
                  x2={MARGIN + PLOT_SIZE}
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                  strokeWidth={1}
                />
              ))}

              <line
                x1={CENTER}
                x2={CENTER}
                y1={MARGIN}
                y2={MARGIN + PLOT_SIZE}
                className="stroke-zinc-300 dark:stroke-zinc-700"
                strokeWidth={1}
              />
              <line
                y1={CENTER}
                y2={CENTER}
                x1={MARGIN}
                x2={MARGIN + PLOT_SIZE}
                className="stroke-zinc-300 dark:stroke-zinc-700"
                strokeWidth={1}
              />

              <text
                x={MARGIN + PLOT_SIZE + 8}
                y={CENTER}
                dominantBaseline="middle"
                className="fill-zinc-500 dark:fill-zinc-400 text-[13px]"
              >
                청량
              </text>
              <text
                x={MARGIN - 8}
                y={CENTER}
                dominantBaseline="middle"
                textAnchor="end"
                className="fill-zinc-500 dark:fill-zinc-400 text-[13px]"
              >
                다크
              </text>
              <text
                x={CENTER}
                y={MARGIN - 12}
                textAnchor="middle"
                className="fill-zinc-500 dark:fill-zinc-400 text-[13px]"
              >
                신남
              </text>
              <text
                x={CENTER}
                y={MARGIN + PLOT_SIZE + 22}
                textAnchor="middle"
                className="fill-zinc-500 dark:fill-zinc-400 text-[13px]"
              >
                아련
              </text>

              {plotted.map((point) => {
                const px = scaleX(point.x);
                const py = scaleY(point.y);
                const key = `${point.artistId}-${point.id}`;
                return (
                  <a
                    key={key}
                    href={`/songs/${point.id}`}
                    aria-label={`${point.title} · ${point.artistName}, 노래 상세로 이동`}
                    onMouseEnter={() =>
                      setHovered({
                        key,
                        title: point.title,
                        artistName: point.artistName,
                        x: point.x,
                        y: point.y,
                        px,
                        py,
                      })
                    }
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() =>
                      setHovered({
                        key,
                        title: point.title,
                        artistName: point.artistName,
                        x: point.x,
                        y: point.y,
                        px,
                        py,
                      })
                    }
                    onBlur={() => setHovered(null)}
                  >
                    <circle cx={px} cy={py} r={12} fill="transparent" />
                    <circle
                      cx={px}
                      cy={py}
                      r={5}
                      strokeWidth={2}
                      className={`${SERIES_FILL[point.slotIndex]} stroke-[#fcfcfb] dark:stroke-[#1a1a19]`}
                    />
                  </a>
                );
              })}

              {hovered ? (
                <foreignObject
                  x={Math.min(
                    Math.max(hovered.px - tooltipWidth / 2, 4),
                    SIZE - tooltipWidth - 4,
                  )}
                  y={Math.max(hovered.py - tooltipHeight - 12, 4)}
                  width={tooltipWidth}
                  height={tooltipHeight}
                  className="pointer-events-none overflow-visible"
                >
                  <div className="rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
                    <p className="truncate font-medium text-black dark:text-zinc-50">
                      {hovered.title}
                    </p>
                    <p className="truncate text-zinc-600 dark:text-zinc-400">
                      {hovered.artistName}
                    </p>
                    <p className="text-zinc-500 dark:text-zinc-500">
                      청량-다크 {hovered.x} · 신남-아련 {hovered.y}
                    </p>
                  </div>
                </foreignObject>
              ) : null}
            </svg>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
              표로 보기
            </h2>
            {plotted.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-500">
                선택한 아티스트 중 점수가 입력된 곡이 없습니다.
              </p>
            ) : (
              <table className="w-full max-w-2xl border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                    <th className="py-2 font-medium">곡 제목</th>
                    <th className="py-2 font-medium">아티스트</th>
                    <th className="py-2 font-medium">청량-다크</th>
                    <th className="py-2 font-medium">신남-아련</th>
                  </tr>
                </thead>
                <tbody>
                  {plotted.map((point) => (
                    <tr
                      key={`${point.artistId}-${point.id}`}
                      className="border-b border-zinc-100 dark:border-zinc-900"
                    >
                      <td className="py-2">
                        <Link
                          href={`/songs/${point.id}`}
                          className="text-black hover:underline dark:text-zinc-50"
                        >
                          {point.title}
                        </Link>
                      </td>
                      <td className="py-2 text-zinc-600 dark:text-zinc-400">
                        {point.artistName}
                      </td>
                      <td className="py-2 text-zinc-600 dark:text-zinc-400">
                        {point.x}
                      </td>
                      <td className="py-2 text-zinc-600 dark:text-zinc-400">
                        {point.y}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
