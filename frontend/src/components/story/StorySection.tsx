import { Lock, Play } from "lucide-react";
import { STORY_PARTS, type StoryPart } from "./storyVideoConfig";

interface StorySectionProps {
  part2Unlocked: boolean;
}

const requestPlayback = (part: StoryPart) => {
  window.dispatchEvent(
    new CustomEvent("pamana_play_story", { detail: { part } }),
  );
};

export const StorySection: React.FC<StorySectionProps> = ({
  part2Unlocked,
}) => (
  <section className="w-full" aria-labelledby="story-heading">
    <h2
      id="story-heading"
      className="mb-4 text-2xl font-black text-[#3A2718] md:text-3xl"
    >
      Pamana Story
    </h2>

    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {([1, 2] as const).map((part) => {
        const story = STORY_PARTS[part];
        const locked = part === 2 && !part2Unlocked;

        return (
          <button
            key={part}
            type="button"
            disabled={locked}
            aria-label={
              locked
                ? "Part 2 locked. Complete Module 4 to unlock."
                : `Play Pamana Story ${story.title}`
            }
            onClick={() => requestPlayback(part)}
            className="group overflow-hidden rounded-[1.75rem] border-4 border-white bg-[#FFFDF7] text-left shadow-[0_8px_24px_rgba(58,39,24,0.16)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(58,39,24,0.22)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0 disabled:hover:shadow-[0_8px_24px_rgba(58,39,24,0.16)]"
          >
            <div
              className={`relative aspect-video overflow-hidden bg-gradient-to-br ${story.coverGradient}`}
            >
              <img
                src={story.coverImage}
                alt=""
                className={`absolute inset-0 h-full w-full object-contain object-right-bottom transition-transform duration-300 ${
                  locked ? "scale-95 grayscale" : "group-hover:scale-105"
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-transparent" />
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-sm font-black text-[#3A2718] shadow-sm">
                {story.title}
              </span>
              <span
                className={`absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform ${
                  locked
                    ? "bg-[#493C31]/85 text-white"
                    : "bg-sky-600 text-white group-hover:scale-110"
                }`}
              >
                {locked ? (
                  <Lock aria-hidden="true" className="h-6 w-6" />
                ) : (
                  <Play aria-hidden="true" className="ml-1 h-6 w-6 fill-current" />
                )}
              </span>
              {locked && (
                <span className="absolute bottom-3 right-3 rounded-full bg-[#493C31]/90 px-3 py-1 text-xs font-black uppercase tracking-wide text-white">
                  Locked
                </span>
              )}
            </div>

            <span className="block px-5 py-4">
              <span className="block text-lg font-black text-[#3A2718]">
                {locked ? "Complete Module 4 to unlock" : story.title}
              </span>
              <span className="mt-1 block text-sm font-semibold text-[#6D5140]">
                {locked
                  ? "Finish the Pamana Trail to watch the ending."
                  : part === 1
                    ? "Play the story introduction."
                    : "Watch the ending again."}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  </section>
);
