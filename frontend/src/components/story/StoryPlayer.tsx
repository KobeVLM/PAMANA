import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Lock, Play, X } from "lucide-react";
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
    <div className="fixed inset-0 z-[300] flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-xl sm:p-5 md:p-7">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-player-title"
        className={`relative flex w-full flex-col overflow-hidden rounded-[2rem] bg-white ring-1 ring-neutral-200/80 shadow-[0_30px_80px_-15px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.9)] ${
          isChoosing
            ? "max-h-[calc(100dvh-1.5rem)] max-w-6xl overflow-y-auto"
            : "h-[calc(100dvh-1.5rem)] max-w-[1600px] md:h-[calc(100dvh-3.5rem)]"
        }`}
      >
        {/* Header */}
        <div className="relative shrink-0 border-b border-neutral-200/80 bg-neutral-50/80 px-5 py-4 md:px-8 md:py-5 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-sky-400 ring-1 ring-sky-700/20 shadow-[inset_0_2px_4px_rgba(0,0,0,0.1),0_2px_4px_rgba(0,0,0,0.05)]">
                <img
                  src="/images/S-Logo.png"
                  alt="Pamana Logo"
                  className="h-full w-full object-contain p-1.5"
                />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                  Pamana
                </p>
                <h2
                  id="story-player-title"
                  className="truncate text-lg font-extrabold tracking-tight text-neutral-900 sm:text-xl"
                >
                  {story ? story.title : "Story Collection"}
                </h2>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {!isChoosing && (
                <button
                  type="button"
                  onClick={() => setPart(null)}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-xs font-bold text-neutral-700 shadow-sm transition-all hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500/30 sm:text-sm"
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4 stroke-[2.5]" />
                  <span>Episodes</span>
                </button>
              )}

              <button
                type="button"
                onClick={close}
                aria-label="Close story"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-neutral-500 shadow-sm ring-1 ring-neutral-200 transition-all hover:bg-neutral-100 hover:text-neutral-800 hover:ring-neutral-300 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neutral-400/30"
              >
                <X aria-hidden="true" className="h-5 w-5 stroke-[2.25]" />
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        {isChoosing ? (
          <div className="overflow-y-auto p-5 sm:p-8 md:p-10">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
              {([1, 2] as const).map((storyPart) => {
                const item = STORY_PARTS[storyPart];
                const locked = storyPart === 2 && !part2Unlocked;
                const thumbnailSrc =
                  storyPart === 1 ? "/images/Morning.png" : "/images/Dawn.png";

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
                    className={`group relative overflow-hidden rounded-[1.75rem] bg-white text-left ring-1 transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-4 ${
                      locked
                        ? "cursor-not-allowed ring-neutral-200/80 opacity-90 shadow-[0_8px_20px_-12px_rgba(0,0,0,0.15)] focus-visible:ring-neutral-400/30"
                        : storyPart === 1
                          ? "cursor-pointer ring-neutral-200/80 shadow-[0_12px_30px_-15px_rgba(0,0,0,0.2)] motion-safe:hover:-translate-y-1.5 hover:ring-sky-400/50 hover:shadow-[0_20px_40px_-15px_rgba(14,165,233,0.15)] motion-safe:active:translate-y-0 active:shadow-md focus-visible:ring-sky-500/40"
                          : "cursor-pointer ring-neutral-200/80 shadow-[0_12px_30px_-15px_rgba(0,0,0,0.2)] motion-safe:hover:-translate-y-1.5 hover:ring-amber-400/50 hover:shadow-[0_20px_40px_-15px_rgba(245,158,11,0.15)] motion-safe:active:translate-y-0 active:shadow-md focus-visible:ring-amber-500/40"
                    }`}
                  >
                    {/* Cover / Thumbnail */}
                    <span className="relative block aspect-[16/10] overflow-hidden bg-neutral-100">
                      <img
                        src={thumbnailSrc}
                        alt={`${item.title} Thumbnail`}
                        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out ${
                          locked
                            ? "sepia-[0.3] brightness-[0.6]"
                            : "motion-safe:group-hover:scale-[1.04]"
                        }`}
                      />

                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 ${
                          locked
                            ? "bg-black/40"
                            : "bg-black/5 transition-colors duration-300 group-hover:bg-black/15"
                        }`}
                      />

                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/50 to-transparent"
                      />

                      {/* Episode badge */}
                      <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-neutral-900 shadow-sm ring-1 ring-neutral-200 backdrop-blur-md sm:text-xs">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${
                            storyPart === 1 ? "bg-sky-500" : "bg-amber-500"
                          }`}
                        />
                        {item.title}
                      </span>

                      {/* Center medallion */}
                      <span
                        className={`absolute left-1/2 top-1/2 flex h-[4.5rem] w-[4.5rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white backdrop-blur-[2px] transition-all duration-300 ease-out ${
                          locked
                            ? "bg-black/75 ring-2 ring-white/20 shadow-lg"
                            : "bg-[#3F6B3A]/95 ring-2 ring-white/80 shadow-[0_8px_20px_rgba(31,64,28,0.5)] motion-safe:group-hover:scale-110"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-1.5 rounded-full ring-1 ring-inset ring-white/20"
                        />
                        {locked ? (
                          <Lock
                            aria-hidden="true"
                            className="h-7 w-7 stroke-[2.25] text-white/70"
                          />
                        ) : (
                          <Play
                            aria-hidden="true"
                            className="ml-1 h-8 w-8 fill-current drop-shadow-md"
                          />
                        )}
                      </span>

                      {locked && (
                        <span className="absolute bottom-3 right-3 rounded-full bg-black/85 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-200 ring-1 ring-white/10 backdrop-blur-md">
                          Locked
                        </span>
                      )}
                    </span>

                    {/* Caption */}
                    <span className="block bg-white px-6 py-5">
                      <span className="flex items-center gap-2">
                        <span className="text-lg font-extrabold tracking-tight text-neutral-900">
                          {locked ? "Locked Episode" : item.title}
                        </span>
                        {locked ? (
                          <span className="ml-auto rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 ring-1 ring-amber-200/60">
                            Module 4
                          </span>
                        ) : (
                          <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200/60">
                            Ready
                          </span>
                        )}
                      </span>
                      <span className="mt-1.5 block text-sm font-medium leading-relaxed text-neutral-500">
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