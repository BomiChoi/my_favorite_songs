"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";

import {
  getLyricsQuizAnswer,
  getRandomLyricsQuizQuestion,
  type LyricsQuizAnswer,
  type LyricsQuizArtist,
  type LyricsQuizQuestion,
} from "./actions";

// correct: 맞힘, giveup: 포기, failed: 오답 기회를 다 씀
type Feedback = "correct" | "incorrect" | "giveup" | "failed" | null;

// 0은 무제한을 뜻한다.
const ATTEMPT_LIMIT_OPTIONS = [0, 1, 3, 5];
const QUESTION_LIMIT_OPTIONS = [0, 5, 10, 20];

const buttonClass =
  "rounded-md border border-zinc-300 px-4 py-2 text-sm text-black disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-50";
const primaryButtonClass =
  "w-fit rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black";
const selectClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

// 제목의 괄호 부제(예: "Dynamite (Choi Hwan-hee Remix)")는 생략해도
// 정답으로 인정하기 위해, 원제목과 부제를 뗀 제목 둘 다와 비교한다.
function titleMatches(guess: string, title: string): boolean {
  const normalizedGuess = guess.trim().toLowerCase();
  if (!normalizedGuess) return false;

  const withoutSubtitle = title.replace(/\s*[([（].*?[)）\]]\s*/g, " ").trim();

  return [title, withoutSubtitle].some(
    (candidate) => candidate.trim().toLowerCase() === normalizedGuess,
  );
}

function countryLabel(country: string): string {
  return country || "미지정";
}

function limitLabel(limit: number, unit: string): string {
  return limit === 0 ? "무제한" : `${limit}${unit}`;
}

function CheckboxGroup({
  legend,
  items,
  selected,
  onChange,
}: {
  legend: string;
  items: { value: string; label: string }[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const isAllSelected = items.length > 0 && selected.size === items.length;

  function toggle(value: string) {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm text-zinc-700 dark:text-zinc-300">
        {legend} ({selected.size}/{items.length})
      </legend>
      <div className="flex max-h-40 flex-wrap gap-x-4 gap-y-2 overflow-y-auto text-sm text-black dark:text-zinc-50">
        <label className="flex items-center gap-1.5 font-medium">
          <input
            type="checkbox"
            checked={isAllSelected}
            onChange={() =>
              onChange(
                isAllSelected ? new Set() : new Set(items.map((item) => item.value)),
              )
            }
          />
          전체
        </label>
        {items.map((item) => (
          <label key={item.value} className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={selected.has(item.value)}
              onChange={() => toggle(item.value)}
            />
            {item.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type QuizSettings = {
  artistIds: Set<string>;
  countries: Set<string>;
  attemptLimit: number;
  questionLimit: number;
};

export function LyricsQuiz({
  initialQuestion,
  artists,
  countries,
}: {
  initialQuestion: LyricsQuizQuestion | null;
  artists: LyricsQuizArtist[];
  countries: string[];
}) {
  const [settings, setSettings] = useState<QuizSettings>(() => ({
    artistIds: new Set(artists.map((artist) => artist.id)),
    countries: new Set(countries),
    attemptLimit: 0,
    questionLimit: 0,
  }));
  const [question, setQuestion] = useState(initialQuestion);
  const [guess, setGuess] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [wrongCount, setWrongCount] = useState(0);
  const [hintStage, setHintStage] = useState(0);
  const [answer, setAnswer] = useState<LyricsQuizAnswer | null>(null);
  // 이번 판에 낸 곡들. 같은 판에서 같은 곡이 다시 나오지 않게 한다.
  const [askedSongIds, setAskedSongIds] = useState<string[]>(
    initialQuestion ? [initialQuestion.songId] : [],
  );
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [isPending, startTransition] = useTransition();
  // 설정을 연달아 바꾸면 요청이 겹칠 수 있어, 마지막 요청의 결과만 반영한다.
  const latestRequestRef = useRef(0);

  const isRevealed =
    feedback === "correct" || feedback === "giveup" || feedback === "failed";
  const isRoundOver =
    isRevealed &&
    settings.questionLimit > 0 &&
    attemptedCount >= settings.questionLimit;
  const remainingAttempts =
    settings.attemptLimit > 0 ? settings.attemptLimit - wrongCount : null;

  async function ensureAnswer(songId: string): Promise<LyricsQuizAnswer | null> {
    if (answer) return answer;
    const fetched = await getLyricsQuizAnswer(songId);
    setAnswer(fetched);
    return fetched;
  }

  // 전체 선택 상태인 조건은 거르지 않는다.
  function loadQuestion(nextSettings: QuizSettings, excludeSongIds: string[]) {
    const requestId = ++latestRequestRef.current;
    startTransition(async () => {
      const next = await getRandomLyricsQuizQuestion({
        excludeSongIds,
        artistIds:
          nextSettings.artistIds.size === artists.length
            ? undefined
            : [...nextSettings.artistIds],
        countries:
          nextSettings.countries.size === countries.length
            ? undefined
            : [...nextSettings.countries],
      });
      if (requestId !== latestRequestRef.current) return;
      setQuestion(next);
      setAskedSongIds(next ? [...excludeSongIds, next.songId] : excludeSongIds);
      setGuess("");
      setFeedback(null);
      setWrongCount(0);
      setHintStage(0);
      setAnswer(null);
    });
  }

  // 설정이 바뀌면 새 판을 시작한다.
  function startNewRound(nextSettings: QuizSettings) {
    setSettings(nextSettings);
    setAttemptedCount(0);
    setCorrectCount(0);
    loadQuestion(nextSettings, []);
  }

  function finishQuestion(result: "correct" | "giveup" | "failed") {
    setFeedback(result);
    setAttemptedCount((prev) => prev + 1);
    if (result === "correct") setCorrectCount((prev) => prev + 1);
  }

  function handleHint() {
    if (!question || isRevealed || hintStage >= 2) return;
    startTransition(async () => {
      await ensureAnswer(question.songId);
      setHintStage((prev) => Math.min(prev + 1, 2));
    });
  }

  function handleGiveUp() {
    if (!question || isRevealed) return;
    startTransition(async () => {
      await ensureAnswer(question.songId);
      finishQuestion("giveup");
    });
  }

  function handleNext() {
    loadQuestion(settings, askedSongIds);
  }

  const settingsPanel = (
    <div className="flex flex-col gap-4 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
      {artists.length > 0 ? (
        <CheckboxGroup
          legend="아티스트"
          items={artists.map((artist) => ({ value: artist.id, label: artist.name }))}
          selected={settings.artistIds}
          onChange={(artistIds) => startNewRound({ ...settings, artistIds })}
        />
      ) : null}
      {countries.length > 0 ? (
        <CheckboxGroup
          legend="발매국가"
          items={countries.map((country) => ({
            value: country,
            label: countryLabel(country),
          }))}
          selected={settings.countries}
          onChange={(nextCountries) =>
            startNewRound({ ...settings, countries: nextCountries })
          }
        />
      ) : null}
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1 text-sm text-zinc-700 dark:text-zinc-300">
          문제당 오답 기회
          <select
            value={settings.attemptLimit}
            onChange={(event) =>
              startNewRound({ ...settings, attemptLimit: Number(event.target.value) })
            }
            className={selectClass}
          >
            {ATTEMPT_LIMIT_OPTIONS.map((limit) => (
              <option key={limit} value={limit}>
                {limitLabel(limit, "회")}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-zinc-700 dark:text-zinc-300">
          한 판의 문제 수
          <select
            value={settings.questionLimit}
            onChange={(event) =>
              startNewRound({ ...settings, questionLimit: Number(event.target.value) })
            }
            className={selectClass}
          >
            {QUESTION_LIMIT_OPTIONS.map((limit) => (
              <option key={limit} value={limit}>
                {limitLabel(limit, "문제")}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );

  if (!question) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        {settingsPanel}
        <p className="text-zinc-500 dark:text-zinc-500">
          {artists.length === 0
            ? "가사가 등록된 곡이 없어 퀴즈를 낼 수 없습니다."
            : settings.artistIds.size === 0
              ? "아티스트를 하나 이상 선택해주세요."
              : settings.countries.size === 0
                ? "발매국가를 하나 이상 선택해주세요."
                : isPending
                  ? "문제를 불러오는 중입니다."
                  : "선택한 조건에 맞는 곡으로는 퀴즈를 낼 수 없습니다."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {settingsPanel}

      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        푼 문제 {attemptedCount}
        {settings.questionLimit > 0 ? ` / ${settings.questionLimit}` : ""} · 맞힌
        문제 {correctCount}
      </p>

      <blockquote className="whitespace-pre-line rounded-md border border-zinc-200 p-4 text-lg text-black dark:border-zinc-800 dark:text-zinc-50">
        {question.lyricLine}
      </blockquote>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isRevealed) return;
          startTransition(async () => {
            const resolvedAnswer = await ensureAnswer(question.songId);
            const isCorrect =
              Boolean(resolvedAnswer) &&
              titleMatches(guess, resolvedAnswer!.songTitle);

            if (isCorrect) {
              finishQuestion("correct");
              return;
            }
            const nextWrongCount = wrongCount + 1;
            setWrongCount(nextWrongCount);
            if (settings.attemptLimit > 0 && nextWrongCount >= settings.attemptLimit) {
              finishQuestion("failed");
            } else {
              setFeedback("incorrect");
            }
          });
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <input
          type="text"
          value={guess}
          onChange={(event) => setGuess(event.target.value)}
          placeholder="곡 제목을 입력하세요"
          disabled={isRevealed || isPending}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        />
        <button
          type="submit"
          disabled={isRevealed || isPending || !guess.trim()}
          className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          확인
        </button>
        <button
          type="button"
          onClick={handleHint}
          disabled={isRevealed || isPending || hintStage >= 2}
          className={buttonClass}
        >
          힌트
        </button>
        <button
          type="button"
          onClick={handleGiveUp}
          disabled={isRevealed || isPending}
          className={buttonClass}
        >
          포기
        </button>
      </form>

      {!isRevealed && remainingAttempts !== null ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          남은 기회 {remainingAttempts}회
        </p>
      ) : null}

      {feedback === "incorrect" ? (
        <p className="text-sm text-red-600 dark:text-red-400">
          오답이에요. 다시 시도해보세요.
        </p>
      ) : null}

      {hintStage >= 1 && answer ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          <dt>아티스트</dt>
          <dd>{answer.artistName}</dd>
          {hintStage >= 2 ? (
            <>
              <dt>앨범</dt>
              <dd>{answer.albumTitle ?? "-"}</dd>
            </>
          ) : null}
        </dl>
      ) : null}

      {isRevealed && answer ? (
        <div className="flex flex-col gap-2 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {feedback === "correct"
              ? "정답이에요!"
              : feedback === "failed"
                ? "기회를 모두 썼어요. 정답은 아래 곡이에요."
                : "정답은 아래 곡이에요."}
          </p>
          <Link href={answer.songHref} className="text-black underline dark:text-zinc-50">
            {answer.songTitle} - {answer.artistName}
          </Link>
          {isRoundOver ? (
            <div className="mt-2 flex flex-col gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <p className="font-medium text-black dark:text-zinc-50">
                {settings.questionLimit}문제 중 {correctCount}문제를 맞혔어요.
              </p>
              <button
                type="button"
                onClick={() => startNewRound(settings)}
                disabled={isPending}
                className={primaryButtonClass}
              >
                다시 하기
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              disabled={isPending}
              className={`mt-2 ${primaryButtonClass}`}
            >
              다음 문제
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
