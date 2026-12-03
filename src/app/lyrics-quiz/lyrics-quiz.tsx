"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import {
  getLyricsQuizAnswer,
  getRandomLyricsQuizQuestion,
  type LyricsQuizAnswer,
  type LyricsQuizQuestion,
} from "./actions";

type Feedback = "correct" | "incorrect" | "giveup" | null;

const buttonClass =
  "rounded-md border border-zinc-300 px-4 py-2 text-sm text-black disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-50";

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

export function LyricsQuiz({
  initialQuestion,
}: {
  initialQuestion: LyricsQuizQuestion | null;
}) {
  const [question, setQuestion] = useState(initialQuestion);
  const [guess, setGuess] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [hintStage, setHintStage] = useState(0);
  const [answer, setAnswer] = useState<LyricsQuizAnswer | null>(null);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [isPending, startTransition] = useTransition();

  const isRevealed = feedback === "correct" || feedback === "giveup";

  async function ensureAnswer(songId: string): Promise<LyricsQuizAnswer | null> {
    if (answer) return answer;
    const fetched = await getLyricsQuizAnswer(songId);
    setAnswer(fetched);
    return fetched;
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
      setFeedback("giveup");
      setAttemptedCount((prev) => prev + 1);
    });
  }

  function handleNext() {
    startTransition(async () => {
      const next = await getRandomLyricsQuizQuestion(question?.songId);
      setQuestion(next);
      setGuess("");
      setFeedback(null);
      setHintStage(0);
      setAnswer(null);
    });
  }

  if (!question) {
    return (
      <p className="text-zinc-500 dark:text-zinc-500">
        가사가 등록된 곡이 없어 퀴즈를 낼 수 없습니다.
      </p>
    );
  }

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        푼 문제 {attemptedCount}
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
              setFeedback("correct");
              setAttemptedCount((prev) => prev + 1);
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
            {feedback === "correct" ? "정답이에요!" : "정답은 아래 곡이에요."}
          </p>
          <Link href={answer.songHref} className="text-black underline dark:text-zinc-50">
            {answer.songTitle} - {answer.artistName}
          </Link>
          <button
            type="button"
            onClick={handleNext}
            disabled={isPending}
            className="mt-2 w-fit rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            다음 문제
          </button>
        </div>
      ) : null}
    </div>
  );
}
