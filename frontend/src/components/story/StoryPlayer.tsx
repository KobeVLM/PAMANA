import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSearchParams } from "react-router-dom";
import { Play, X } from "lucide-react";
import { StoryVideoSurface } from "./StoryVideoSurface";
import {
  STORY_PARTS,
  type StoryPart,
} from "./storyVideoConfig";

const STORY_KEY = (userId: string | number) =>
  `pamana_story_part1_seen_${userId}`;

export const StoryPlayer: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [part, setPart] = useState<StoryPart>(1);
  const [playbackStarted, setPlaybackStarted] = useState(false);
  const playButtonRef = useRef<HTMLButtonElement>(null);
  const originalMusicPref = useRef<string | null>(null);

  const close = useCallback(() => {
    if (user?.id && part === 1) {
      localStorage.setItem(STORY_KEY(user.id), "1");
    }
    if (searchParams.has("new")) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("new");
      setSearchParams(nextParams, { replace: true });
    }
    setOpen(false);
    setPlaybackStarted(false);
  }, [part, searchParams, setSearchParams, user?.id]);

  useEffect(() => {
    const handlePlayStory = (event: Event) => {
      const requestedPart = (event as CustomEvent<{ part?: StoryPart }>).detail
        ?.part;
      setPart(requestedPart === 2 ? 2 : 1);
      setPlaybackStarted(true);
      setOpen(true);
    };

    window.addEventListener("pamana_play_story", handlePlayStory);
    return () =>
      window.removeEventListener("pamana_play_story", handlePlayStory);
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    const seen = localStorage.getItem(STORY_KEY(user.id));
    if (seen) {
      if (searchParams.has("new")) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("new");
        setSearchParams(nextParams, { replace: true });
      }
      return;
    }

    setPart(1);
    setPlaybackStarted(false);
    setOpen(true);
  }, [user?.id, searchParams, setSearchParams]);

  useEffect(() => {
    if (!open) return;

    originalMusicPref.current = localStorage.getItem("pamana_bgm");
    localStorage.setItem("pamana_bgm", "false");
    window.dispatchEvent(new Event("pamana_settings_changed"));

    return () => {
      localStorage.setItem(
        "pamana_bgm",
        originalMusicPref.current ?? "true",
      );
      window.dispatchEvent(new Event("pamana_settings_changed"));
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close, open]);

  useEffect(() => {
    if (open && !playbackStarted) playButtonRef.current?.focus();
  }, [open, playbackStarted]);

  if (!open) return null;

  const story = STORY_PARTS[part];

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center overflow-y-auto bg-black/85 p-4 md:p-8"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-player-title"
        className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/20 bg-[#FFFDF7] shadow-[0_24px_70px_rgba(0,0,0,0.45)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E8D9C5] px-5 py-4 md:px-7">
          <h2
            id="story-player-title"
            className="text-xl font-black text-[#3A2718] md:text-2xl"
          >
            Pamana Story · {story.title}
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

        {playbackStarted ? (
          <div className="aspect-video w-full bg-black">
            <StoryVideoSurface
              part={part}
              autoPlay
              onEnded={part === 1 ? close : undefined}
              className="h-full w-full"
            />
          </div>
        ) : (
          <div className="p-5 md:p-7">
            <div
              className={`relative aspect-video overflow-hidden rounded-2xl bg-gradient-to-br ${story.coverGradient}`}
            >
              <img
                src={story.coverImage}
                alt=""
                className="absolute inset-0 h-full w-full object-contain object-right-bottom"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-transparent" />
              <button
                ref={playButtonRef}
                type="button"
                onClick={() => setPlaybackStarted(true)}
                className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-sky-600 text-white shadow-xl transition hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
              >
                <Play aria-hidden="true" className="ml-1 h-7 w-7 fill-current" />
                <span className="sr-only">Play Part 1</span>
              </button>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold text-[#6D5140]">
                Your story is ready when you are.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={close}
                  className="rounded-xl px-4 py-3 font-bold text-[#5C3A21] transition hover:bg-[#F3E8D7] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500"
                >
                  Maybe later
                </button>
                <button
                  type="button"
                  onClick={() => setPlaybackStarted(true)}
                  className="rounded-xl bg-sky-700 px-5 py-3 font-black text-white shadow-md transition hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:ring-offset-2"
                >
                  Play Part 1
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
