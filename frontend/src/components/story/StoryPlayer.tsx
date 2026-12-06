import { useCallback, useEffect, useRef, useState } from "react";
import { Lock, Play, X } from "lucide-react";
import { StoryVideoSurface } from "./StoryVideoSurface";
import { STORY_PARTS, type StoryPart } from "./storyVideoConfig";

export const StoryPlayer: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [part2Unlocked, setPart2Unlocked] = useState(false);
  const [part, setPart] = useState<StoryPart | null>(null);
  const originalMusicPref = useRef<string | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    setPart(null);
  }, []);

  useEffect(() => {
    const handlePlayStory = (event: Event) => {
      const { part2Unlocked: unlocked } = (
        event as CustomEvent<{ part2Unlocked?: boolean }>
      ).detail ?? {};
      setPart2Unlocked(unlocked === true);
      setPart(null);
      setOpen(true);
    };

    window.addEventListener("pamana_play_story", handlePlayStory);
    return () =>
      window.removeEventListener("pamana_play_story", handlePlayStory);
  }, []);

  useEffect(() => {
    if (!open || part === null) return;

    originalMusicPref.current = localStorage.getItem("pamana_bgm");
    localStorage.setItem("pamana_bgm", "false");
    window.dispatchEvent(new Event("pamana_settings_changed"));

    return () => {
      localStorage.setItem("pamana_bgm", originalMusicPref.current ?? "true");
      window.dispatchEvent(new Event("pamana_settings_changed"));
    };
  }, [open, part]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close, open]);

  if (!open) return null;

  const isChoosing = part === null;
  const story = part === null ? null : STORY_PARTS[part];

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center overflow-y-auto bg-black/85 p-3 sm:p-5 md:p-7">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-player-title"
        className={`relative flex w-full flex-col overflow-hidden rounded-3xl border border-white/20 bg-[#FFFDF7] shadow-[0_24px_70px_rgba(0,0,0,0.45)] ${
          isChoosing
            ? "max-h-[calc(100dvh-1.5rem)] max-w-5xl overflow-y-auto"
            : "h-[calc(100dvh-1.5rem)] max-w-[1600px] md:h-[calc(100dvh-3.5rem)]"
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#E8D9C5] px-5 py-4 md:px-7">
          <h2
            id="story-player-title"
            className="text-xl font-black text-[#3A2718] md:text-2xl"
          >
            {story ? `Pamana Story · ${story.title}` : "Pamana Story"}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close story"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F3E8D7] text-[#3A2718] transition hover:bg-[#E8D9C5] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {isChoosing ? (
          <div className="overflow-y-auto p-4 md:p-7">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {([1, 2] as const).map((storyPart) => {
                const item = STORY_PARTS[storyPart];
                const locked = storyPart === 2 && !part2Unlocked;

                return (
                  <button
                    key={storyPart}
                    type="button"
                    disabled={locked}
                    aria-label={
                      locked
                        ? "Part 2 locked. Complete Module 4 to unlock."
                        : `Play Pamana Story ${item.title}`
                    }
                    onClick={() => setPart(storyPart)}
                    className="group overflow-hidden rounded-[1.75rem] border-4 border-white bg-[#FFFDF7] text-left shadow-[0_8px_24px_rgba(58,39,24,0.16)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(58,39,24,0.22)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-100 disabled:hover:translate-y-0 disabled:hover:shadow-[0_8px_24px_rgba(58,39,24,0.16)]"
                  >
                    <span
                      className={`relative block aspect-video overflow-hidden bg-gradient-to-br ${item.coverGradient}`}
                    >
                      <img
                        src={item.coverImage}
                        alt=""
                        className={`absolute inset-0 h-full w-full object-contain object-right-bottom transition-transform duration-300 ${
                          locked
                            ? "scale-95 brightness-[0.35] grayscale"
                            : "group-hover:scale-105"
                        }`}
                      />
                      <span
                        className={`absolute inset-0 ${
                          locked ? "bg-black/35" : "bg-gradient-to-r from-black/25 via-transparent to-transparent"
                        }`}
                      />
                      <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-sm font-black text-[#3A2718] shadow-sm">
                        {item.title}
                      </span>
                      <span
                        className={`absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-white shadow-lg transition-transform ${
                          locked
                            ? "bg-[#493C31]/90"
                            : "bg-sky-600 group-hover:scale-110"
                        }`}
                      >
                        {locked ? (
                          <Lock aria-hidden="true" className="h-6 w-6" />
                        ) : (
                          <Play
                            aria-hidden="true"
                            className="ml-1 h-6 w-6 fill-current"
                          />
                        )}
                      </span>
                      {locked && (
                        <span className="absolute bottom-3 right-3 rounded-full bg-[#332820]/95 px-3 py-1 text-xs font-black uppercase tracking-wide text-white">
                          Locked
                        </span>
                      )}
                    </span>

                    <span className="block px-5 py-4">
                      <span className="block text-lg font-black text-[#3A2718]">
                        {locked ? "Complete Module 4 to unlock" : item.title}
                      </span>
                      <span className="mt-1 block text-sm font-semibold text-[#6D5140]">
                        {locked
                          ? "Finish the Pamana Trail to watch the ending."
                          : storyPart === 1
                            ? "Play the story introduction."
                            : "Watch the ending again."}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : story ? (
          <div className="flex min-h-0 flex-1 items-center justify-center bg-black">
            <StoryVideoSurface
              part={part}
              autoPlay
              onEnded={part === 1 ? close : undefined}
              className="h-full w-full"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
};
