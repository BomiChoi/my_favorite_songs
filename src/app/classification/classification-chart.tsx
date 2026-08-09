"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Artist = { id: string; name: string; official_color_code: string | null };
type Song = { id: string; title: string; artist_id: string };
type Attribute = { id: string; name: string };
type SongAttribute = { song_id: string; attribute_id: string; score: number };

const DEFAULT_DOT_COLOR = "#000000";
const SURFACE_LIGHT = "#fcfcfb";

const MARGIN = 44;
const PLOT_SIZE = 420;
const SIZE = PLOT_SIZE + MARGIN * 2;
const CENTER = MARGIN + PLOT_SIZE / 2;
const SCALE_MAX = 50;
const EXPORT_TITLE_HEIGHT = 32;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const DEFAULT_X_ATTRIBUTE = "청량-다크 점수";
const DEFAULT_Y_ATTRIBUTE = "신남-아련 점수";

function scaleX(value: number) {
  return CENTER + (value / SCALE_MAX) * (PLOT_SIZE / 2);
}
function scaleY(value: number) {
  return CENTER - (value / SCALE_MAX) * (PLOT_SIZE / 2);
}

// "청량-다크 점수" -> ["청량", "다크"]; returns null when the name doesn't
// follow the "A-B" pole-naming convention.
function splitPoles(name: string | undefined): [string, string] | null {
  if (!name) return null;
  const stripped = name.replace(/\s*점수\s*$/, "").trim();
  const idx = stripped.indexOf("-");
  if (idx <= 0 || idx >= stripped.length - 1) return null;
  const a = stripped.slice(0, idx).trim();
  const b = stripped.slice(idx + 1).trim();
  return a && b ? [a, b] : null;
}

export function ClassificationChart({
  artists,
  songs,
  attributes,
  songAttributes,
}: {
  artists: Artist[];
  songs: Song[];
  attributes: Attribute[];
  songAttributes: SongAttribute[];
}) {
  const [selectedArtistId, setSelectedArtistId] = useState("");
  const [xAttributeId, setXAttributeId] = useState(() => {
    const preferred = attributes.find((a) => a.name === DEFAULT_X_ATTRIBUTE);
    return preferred?.id ?? attributes[0]?.id ?? "";
  });
  const [yAttributeId, setYAttributeId] = useState(() => {
    const preferred = attributes.find((a) => a.name === DEFAULT_Y_ATTRIBUTE);
    if (preferred) return preferred.id;
    const fallback = attributes.find((a) => a.id !== xAttributeId);
    return fallback?.id ?? attributes[1]?.id ?? "";
  });
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);

  const scoresBySongId = useMemo(() => {
    const map = new Map<string, Record<string, number>>();
    for (const row of songAttributes) {
      const entry = map.get(row.song_id) ?? {};
      entry[row.attribute_id] = row.score;
      map.set(row.song_id, entry);
    }
    return map;
  }, [songAttributes]);

  const plotted = useMemo(() => {
    if (!selectedArtistId || !xAttributeId || !yAttributeId) return [];
    return songs
      .filter((song) => song.artist_id === selectedArtistId)
      .flatMap((song) => {
        const scores = scoresBySongId.get(song.id);
        const rawX = scores?.[xAttributeId];
        const rawY = scores?.[yAttributeId];
        if (rawX == null || rawY == null) return [];
        return [
          {
            id: song.id,
            title: song.title,
            x: flipX ? -rawX : rawX,
            y: flipY ? -rawY : rawY,
          },
        ];
      });
  }, [songs, selectedArtistId, xAttributeId, yAttributeId, flipX, flipY, scoresBySongId]);

  // Greedily push a point's title label downward until it no longer overlaps
  // an already-placed label OR any point's dot, so titles stay readable and
  // never sit on top of a marker when points cluster.
  const labelYById = useMemo(() => {
    const LABEL_STEP = 8;
    const DOT_HALF_SIZE = 6;
    const LABEL_GAP = 6;

    const items = plotted
      .map((point) => ({
        id: point.id,
        px: scaleX(point.x),
        py: scaleY(point.y),
        x1: scaleX(point.x) + 8,
        width: point.title.length * 6.5 + 10,
      }))
      .sort((a, b) => a.py - b.py || a.px - b.px);

    const dotBoxes = items.map((item) => ({
      id: item.id,
      x1: item.px - DOT_HALF_SIZE,
      x2: item.px + DOT_HALF_SIZE,
      y1: item.py - DOT_HALF_SIZE,
      y2: item.py + DOT_HALF_SIZE,
    }));

    const placed: { x1: number; x2: number; y1: number; y2: number }[] = [];
    const result = new Map<string, number>();
    for (const item of items) {
      const x1 = item.x1;
      const x2 = x1 + item.width;
      const otherDotBoxes = dotBoxes.filter((box) => box.id !== item.id);
      // Try the dot's own row first, then alternate above/below in small
      // steps, so the label lands as close to its dot as space allows
      // instead of always drifting away in one direction.
      let labelY = item.py;
      for (let attempt = 0; attempt < 80; attempt++) {
        const magnitude = Math.ceil(attempt / 2) * LABEL_STEP;
        const sign = attempt % 2 === 1 ? 1 : -1;
        const candidateY = item.py + magnitude * sign;
        const y1 = candidateY - LABEL_GAP;
        const y2 = candidateY + LABEL_GAP;
        const collidesLabel = placed.some(
          (box) => x1 < box.x2 && x2 > box.x1 && y1 < box.y2 && y2 > box.y1,
        );
        const collidesDot = otherDotBoxes.some(
          (box) => x1 < box.x2 && x2 > box.x1 && y1 < box.y2 && y2 > box.y1,
        );
        if (!collidesLabel && !collidesDot) {
          labelY = candidateY;
          break;
        }
      }
      placed.push({
        x1,
        x2,
        y1: labelY - LABEL_GAP,
        y2: labelY + LABEL_GAP,
      });
      result.set(item.id, labelY);
    }
    return result;
  }, [plotted]);

  const selectedArtist = artists.find((a) => a.id === selectedArtistId);
  const dotColor = selectedArtist?.official_color_code || DEFAULT_DOT_COLOR;

  const xAttribute = attributes.find((a) => a.id === xAttributeId);
  const yAttribute = attributes.find((a) => a.id === yAttributeId);
  const xPoles = splitPoles(xAttribute?.name);
  const yPoles = splitPoles(yAttribute?.name);
  const xPosLabel = xPoles?.[0] ?? xAttribute?.name ?? "";
  const xNegLabel = xPoles?.[1] ?? null;
  const yPosLabel = yPoles?.[0] ?? yAttribute?.name ?? "";
  const yNegLabel = yPoles?.[1] ?? null;
  const rightLabel = flipX ? (xNegLabel ?? "") : xPosLabel;
  const leftLabel = flipX ? xPosLabel : (xNegLabel ?? "");
  const topLabel = flipY ? (yNegLabel ?? "") : yPosLabel;
  const bottomLabel = flipY ? yPosLabel : (yNegLabel ?? "");

  // Builds a standalone SVG string with fully inline presentation attributes
  // (no Tailwind classes, which wouldn't be available once rasterized outside
  // the page's stylesheet) so the downloaded image renders identically to
  // the on-screen chart, plus a title bar naming the artist.
  function buildExportSvg(): string {
    const bg = SURFACE_LIGHT;
    const gridColor = "#e4e4e7";
    const centerLineColor = "#d4d4d8";
    const textColor = "#71717a";
    const inkColor = "#18181b";
    const height = SIZE + EXPORT_TITLE_HEIGHT;
    const y = (value: number) => value + EXPORT_TITLE_HEIGHT;

    const parts: string[] = [];
    parts.push(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${height}" viewBox="0 0 ${SIZE} ${height}">`,
    );
    parts.push(`<rect x="0" y="0" width="${SIZE}" height="${height}" fill="${bg}" />`);
    parts.push(
      `<text x="${SIZE / 2}" y="20" text-anchor="middle" font-size="15" font-weight="600" fill="${inkColor}" font-family="sans-serif">${escapeXml(`${selectedArtist?.name ?? ""} 노래 분류표`)}</text>`,
    );
    parts.push(
      `<rect x="${MARGIN}" y="${y(MARGIN)}" width="${PLOT_SIZE}" height="${PLOT_SIZE}" fill="none" stroke="${gridColor}" stroke-width="1" />`,
    );
    for (const value of [-25, 25]) {
      parts.push(
        `<line x1="${scaleX(value)}" x2="${scaleX(value)}" y1="${y(MARGIN)}" y2="${y(MARGIN + PLOT_SIZE)}" stroke="${gridColor}" stroke-width="1" />`,
      );
      parts.push(
        `<line x1="${MARGIN}" x2="${MARGIN + PLOT_SIZE}" y1="${y(scaleY(value))}" y2="${y(scaleY(value))}" stroke="${gridColor}" stroke-width="1" />`,
      );
    }
    parts.push(
      `<line x1="${CENTER}" x2="${CENTER}" y1="${y(MARGIN)}" y2="${y(MARGIN + PLOT_SIZE)}" stroke="${centerLineColor}" stroke-width="1" />`,
    );
    parts.push(
      `<line x1="${MARGIN}" x2="${MARGIN + PLOT_SIZE}" y1="${y(CENTER)}" y2="${y(CENTER)}" stroke="${centerLineColor}" stroke-width="1" />`,
    );
    if (rightLabel) {
      parts.push(
        `<text x="${MARGIN + PLOT_SIZE + 8}" y="${y(CENTER)}" dominant-baseline="middle" font-size="13" fill="${textColor}" font-family="sans-serif">${escapeXml(rightLabel)}</text>`,
      );
    }
    if (leftLabel) {
      parts.push(
        `<text x="${MARGIN - 8}" y="${y(CENTER)}" dominant-baseline="middle" text-anchor="end" font-size="13" fill="${textColor}" font-family="sans-serif">${escapeXml(leftLabel)}</text>`,
      );
    }
    if (topLabel) {
      parts.push(
        `<text x="${CENTER}" y="${y(MARGIN - 12)}" text-anchor="middle" font-size="13" fill="${textColor}" font-family="sans-serif">${escapeXml(topLabel)}</text>`,
      );
    }
    if (bottomLabel) {
      parts.push(
        `<text x="${CENTER}" y="${y(MARGIN + PLOT_SIZE + 22)}" text-anchor="middle" font-size="13" fill="${textColor}" font-family="sans-serif">${escapeXml(bottomLabel)}</text>`,
      );
    }

    for (const point of plotted) {
      const px = scaleX(point.x);
      const py = scaleY(point.y);
      const labelY = labelYById.get(point.id) ?? py;
      if (Math.abs(labelY - py) > 1) {
        parts.push(
          `<line x1="${px}" y1="${y(py)}" x2="${px + 6}" y2="${y(labelY)}" stroke="${centerLineColor}" stroke-width="1" />`,
        );
      }
      parts.push(
        `<circle cx="${px}" cy="${y(py)}" r="5" fill="${dotColor}" stroke="${bg}" stroke-width="2" />`,
      );
      parts.push(
        `<text x="${px + 8}" y="${y(labelY)}" dominant-baseline="middle" font-size="11" fill="${inkColor}" font-family="sans-serif">${escapeXml(point.title)}</text>`,
      );
    }

    parts.push("</svg>");
    return parts.join("");
  }

  function handleDownload() {
    const svgString = buildExportSvg();
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const height = SIZE + EXPORT_TITLE_HEIGHT;

    const img = new window.Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = SIZE * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!ctx) return;
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, SIZE, height);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const safeArtistName = (selectedArtist?.name ?? "분류표").replace(
          /[\\/:*?"<>|]/g,
          "_",
        );
        link.href = downloadUrl;
        link.download = `${safeArtistName}_노래분류표.png`;
        link.click();
        URL.revokeObjectURL(downloadUrl);
      }, "image/png");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  const selectClass =
    "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";
  const labelClass = "text-sm text-zinc-700 dark:text-zinc-300";

  if (attributes.length === 0) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-500">
        속성이 아직 없습니다. 관리자 페이지에서 속성을 추가하면 여기에 표시돼요.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="classification-artist" className={labelClass}>
            아티스트
          </label>
          <select
            id="classification-artist"
            value={selectedArtistId}
            onChange={(event) => setSelectedArtistId(event.target.value)}
            className={selectClass}
          >
            <option value="">선택하세요</option>
            {artists.map((artist) => (
              <option key={artist.id} value={artist.id}>
                {artist.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="classification-x" className={labelClass}>
            가로축
          </label>
          <select
            id="classification-x"
            value={xAttributeId}
            onChange={(event) => setXAttributeId(event.target.value)}
            className={selectClass}
          >
            {attributes.map((attribute) => (
              <option key={attribute.id} value={attribute.id}>
                {attribute.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-1.5 pb-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={flipX}
            onChange={(event) => setFlipX(event.target.checked)}
          />
          좌/우 바꾸기
        </label>

        <div className="flex flex-col gap-1">
          <label htmlFor="classification-y" className={labelClass}>
            세로축
          </label>
          <select
            id="classification-y"
            value={yAttributeId}
            onChange={(event) => setYAttributeId(event.target.value)}
            className={selectClass}
          >
            {attributes.map((attribute) => (
              <option key={attribute.id} value={attribute.id}>
                {attribute.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-1.5 pb-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={flipY}
            onChange={(event) => setFlipY(event.target.checked)}
          />
          상/하 바꾸기
        </label>
      </div>

      {!selectedArtistId ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          아티스트를 선택하면 분류표에 곡이 표시돼요.
        </p>
      ) : plotted.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          선택한 아티스트 중 두 속성 점수가 모두 입력된 곡이 없습니다.
        </p>
      ) : (
        <>
          <button
            type="button"
            onClick={handleDownload}
            className="w-fit rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-black hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
          >
            이미지로 다운로드
          </button>
          <div className="w-full max-w-xl">
            <svg
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="w-full"
              role="img"
              aria-label={`노래 분류표: 가로축 ${xAttribute?.name ?? ""}, 세로축 ${yAttribute?.name ?? ""}`}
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

              {rightLabel ? (
                <text
                  x={MARGIN + PLOT_SIZE + 8}
                  y={CENTER}
                  dominantBaseline="middle"
                  className="fill-zinc-500 dark:fill-zinc-400 text-[13px]"
                >
                  {rightLabel}
                </text>
              ) : null}
              {leftLabel ? (
                <text
                  x={MARGIN - 8}
                  y={CENTER}
                  dominantBaseline="middle"
                  textAnchor="end"
                  className="fill-zinc-500 dark:fill-zinc-400 text-[13px]"
                >
                  {leftLabel}
                </text>
              ) : null}
              {topLabel ? (
                <text
                  x={CENTER}
                  y={MARGIN - 12}
                  textAnchor="middle"
                  className="fill-zinc-500 dark:fill-zinc-400 text-[13px]"
                >
                  {topLabel}
                </text>
              ) : null}
              {bottomLabel ? (
                <text
                  x={CENTER}
                  y={MARGIN + PLOT_SIZE + 22}
                  textAnchor="middle"
                  className="fill-zinc-500 dark:fill-zinc-400 text-[13px]"
                >
                  {bottomLabel}
                </text>
              ) : null}

              {plotted.map((point) => {
                const px = scaleX(point.x);
                const py = scaleY(point.y);
                const labelY = labelYById.get(point.id) ?? py;
                return (
                  <a
                    key={point.id}
                    href={`/songs/${point.id}`}
                    aria-label={`${point.title}, 노래 상세로 이동`}
                  >
                    {Math.abs(labelY - py) > 1 ? (
                      <line
                        x1={px}
                        y1={py}
                        x2={px + 6}
                        y2={labelY}
                        className="stroke-zinc-300 dark:stroke-zinc-700"
                        strokeWidth={1}
                      />
                    ) : null}
                    <circle cx={px} cy={py} r={12} fill="transparent" />
                    <circle
                      cx={px}
                      cy={py}
                      r={5}
                      strokeWidth={2}
                      fill={dotColor}
                      className="stroke-[#fcfcfb] dark:stroke-[#1a1a19]"
                    />
                    <text
                      x={px + 8}
                      y={labelY}
                      dominantBaseline="middle"
                      className="fill-zinc-700 text-[11px] dark:fill-zinc-300"
                    >
                      {point.title}
                    </text>
                  </a>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
              표로 보기
            </h2>
            <table className="w-full max-w-2xl border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                  <th className="py-2 font-medium">곡 제목</th>
                  <th className="py-2 font-medium">{xAttribute?.name}</th>
                  <th className="py-2 font-medium">{yAttribute?.name}</th>
                </tr>
              </thead>
              <tbody>
                {plotted.map((point) => (
                  <tr
                    key={point.id}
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
                      {point.x}
                    </td>
                    <td className="py-2 text-zinc-600 dark:text-zinc-400">
                      {point.y}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
