import { getLyricsQuizFilterOptions, getRandomLyricsQuizQuestion } from "./actions";
import { LyricsQuiz } from "./lyrics-quiz";

export default async function LyricsQuizPage() {
  const [initialQuestion, filterOptions] = await Promise.all([
    getRandomLyricsQuizQuestion(),
    getLyricsQuizFilterOptions(),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">
          가사 퀴즈
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          가사 한 줄을 보고 곡 제목을 맞혀보세요.
        </p>
      </div>
      <LyricsQuiz
        initialQuestion={initialQuestion}
        artists={filterOptions.artists}
        countries={filterOptions.countries}
      />
    </div>
  );
}
