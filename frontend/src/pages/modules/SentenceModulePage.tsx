import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { WordTiles, type WordTile } from "@/components/practice/WordTiles";
import { AccuracyChip, ProgressPill } from "@/components/practice/PracticeHud";
import { GestureDemo } from "@/components/learning/GestureDemo";
import { ScaffoldMessage } from "@/components/learning/ScaffoldMessage";
import { FocusViewToggle } from "@/components/learning/FocusViewToggle";
import { NPCDialogue } from "@/components/game/NPCDialogue";
import { AudioPlayer } from "@/components/game/AudioPlayer";
import { LoadingState } from "@/components/common/LoadingState";
import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { useAudioElement, useSfx } from "@/hooks/useGameAudio";
import { useAnswerProgress } from "@/hooks/useAnswerProgress";
import { useFocusView } from "@/hooks/useFocusView";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import { STRINGS, bi } from "@/lib/i18n";
import { scaffoldStage } from "@/lib/scaffolding";
import api from "@/lib/api";
import { createRunId } from "@/lib/runId";
import type { DifficultyTier, ModuleProgress } from "@/types";
import { ArrowLeft, MousePointerClick, Undo2, Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface SentenceTask {
  taskId: string;
  tier: 1 | 2;
  scrambledWords: string[];
  correctOrder: string[];
  audioUrl: string;
  sentence: string;
  difficultyTier?: DifficultyTier;
}


const TIER_LABELS: Record<DifficultyTier, string> = {
  FOUNDATIONAL: "Foundational",
  STANDARD: "Standard",
  CHALLENGE: "Challenge",
};

const TOTAL_TASKS_PER_TIER = 5;

const GESTURE_LABEL = bi(
  "Pindutin ang dalawang salita para pagpalitin",
  "Tap two words to swap their order",
);

const PIN_MESSAGE = bi(
  "Isang salita ang naitama na. Ayusin ang iba pang salita!",
  "One word is now in place. Arrange the other words!",
);

const CONFETTI_PIECES = [
  {
    left: "8%",
    delay: "0ms",
    duration: "4.2s",
    color: "#FACC15",
    shape: "ribbon",
  },
  {
    left: "19%",
    delay: "500ms",
    duration: "4.7s",
    color: "#8CC63F",
    shape: "circle",
  },
  {
    left: "31%",
    delay: "1000ms",
    duration: "4.1s",
    color: "#F97316",
    shape: "ribbon",
  },
  {
    left: "44%",
    delay: "300ms",
    duration: "5.0s",
    color: "#38BDF8",
    shape: "circle",
  },
  {
    left: "58%",
    delay: "850ms",
    duration: "4.4s",
    color: "#FACC15",
    shape: "ribbon",
  },
  {
    left: "71%",
    delay: "200ms",
    duration: "4.8s",
    color: "#A855F7",
    shape: "circle",
  },
  {
    left: "83%",
    delay: "700ms",
    duration: "4.3s",
    color: "#8CC63F",
    shape: "ribbon",
  },
  {
    left: "92%",
    delay: "400ms",
    duration: "4.9s",
    color: "#F97316",
    shape: "circle",
  },
] as const;

const toTiles = (words: string[]): WordTile[] =>
  words.map((word, index) => ({ id: `word-${index}-${word}`, word }));

const prepareScrambled = (
  words: string[],
  correctOrder: string[],
): string[] => {
  const scrambled = [...words];
  if (scrambled.length <= 1) return scrambled;

  if (scrambled.join(" ") === correctOrder.join(" ")) {
    return [...scrambled].reverse();
  }
  return scrambled;
};

export const SentenceModulePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playAudio, stopAudio } = useAudio();
  const { playWrong } = useSfx();

  const [tier, setTier] = useState<1 | 2>(1);
  const [taskIndex, setTaskIndex] = useState(0);
  const [task, setTask] = useState<SentenceTask | null>(null);
  const [initialScrambled, setInitialScrambled] = useState<WordTile[]>([]);
  const [tiles, setTiles] = useState<WordTile[]>([]);
  const [selectedSwapIndex, setSelectedSwapIndex] = useState<number | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(
    null,
  );
  const [attempts, setAttempts] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [lockedTileId, setLockedTileId] = useState<string | null>(null);
  const [showGesture, setShowGesture] = useState(true);
  const [showReunionEnding, setShowReunionEnding] = useState(false);
  const [showTierAnnouncement, setShowTierAnnouncement] = useState(false);
  const [celebrate, setCelebrate] = useState(0);
  const [moduleAccuracy, setModuleAccuracy] = useState<number | null>(null);

  const [showQuitModal, setShowQuitModal] = useState(false);

  const [runId] = useState(createRunId);
  const answerProgress = useAnswerProgress(TOTAL_TASKS_PER_TIER);
  const { recordAnswer, reset: resetAnswerProgress } = answerProgress;
  const { focusView, toggleFocusView } = useFocusView();
  const { replay: replaySentence } = useAudioElement(task?.audioUrl ?? null);

  useScrollToTop(`${tier}-${taskIndex}`);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const fetchTask = useCallback(
    async (tierNum: 1 | 2) => {
      setIsLoading(true);
      setLoadError(null);
      setFeedback(null);
      setAttempts(0);
      setWrongAttempts(0);
      setLockedTileId(null);
      setSelectedSwapIndex(null);
      setShowGesture(true);
      try {
        const res = await api.get<SentenceTask>(
          `/sentences/task?userId=${user?.id}&tier=${tierNum}`,
        );
        const data = res.data;
        if (
          !data?.taskId ||
          !Array.isArray(data.scrambledWords) ||
          !Array.isArray(data.correctOrder)
        ) {
          throw new Error("Malformed sentence task response");
        }
        const prepared = prepareScrambled(
          data.scrambledWords,
          data.correctOrder,
        );
        const initialTiles = toTiles(prepared);
        setTask(data);
        setInitialScrambled(initialTiles);
        setTiles(initialTiles);
      } catch (err) {
        setLoadError(err);
      } finally {
        setIsLoading(false);
      }
    },
    [user?.id],
  );

  useEffect(() => {
    if (user?.id) void fetchTask(1);
  }, [user?.id, fetchTask]);

  const refreshAccuracy = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await api.get(`/modules/progress/${user.id}`);
      const mod = (res.data as ModuleProgress[]).find(
        (p) => p.moduleNumber === 4,
      );
      setModuleAccuracy(mod?.accuracy ?? null);
    } catch {
      // Accuracy is decorative; a failed fetch must not interrupt the lesson.
    }
  }, [user?.id]);

  useEffect(() => {
    void refreshAccuracy();
  }, [refreshAccuracy]);

  const handleStartTier2 = useCallback(() => {
    setShowTierAnnouncement(false);
    setTier(2);
    setTaskIndex(0);
    resetAnswerProgress();
    void fetchTask(2);
  }, [fetchTask, resetAnswerProgress]);

  const lockedIndex = lockedTileId
    ? tiles.findIndex((tile) => tile.id === lockedTileId)
    : -1;

  const handleReorder = useCallback(
    (items: WordTile[]) => {
      setSelectedSwapIndex(null);
      if (!lockedTileId) {
        setTiles(items);
        return;
      }
      const current = items.findIndex((tile) => tile.id === lockedTileId);
      if (current === -1) {
        setTiles(items);
        return;
      }
      const target = lockedIndex >= 0 ? lockedIndex : 0;
      if (current === target) {
        setTiles(items);
        return;
      }
      const next = [...items];
      const [pinned] = next.splice(current, 1);
      next.splice(target, 0, pinned);
      setTiles(next);
    },
    [lockedTileId, lockedIndex],
  );

  const handleSelectWord = useCallback(
    (index: number) => {
      if (isSubmitting || feedback !== null || showGesture) return;
      if (lockedIndex >= 0 && index === lockedIndex) return;
      setSelectedSwapIndex((prev) => {
        if (prev === null) return index;
        if (prev === lockedIndex) return null;
        if (prev === index) return null;
        setTiles((current) => {
          const next = [...current];
          const temp = next[prev];
          next[prev] = next[index];
          next[index] = temp;
          return next;
        });
        return null;
      });
    },
    [isSubmitting, feedback, showGesture, lockedIndex],
  );

  const handleResetTiles = useCallback(() => {
    if (isSubmitting || feedback !== null || showGesture) return;
    setSelectedSwapIndex(null);
    const reset = [...initialScrambled];
    if (lockedTileId && lockedIndex >= 0) {
      const current = reset.findIndex((tile) => tile.id === lockedTileId);
      if (current !== -1 && current !== lockedIndex) {
        const [pinned] = reset.splice(current, 1);
        reset.splice(lockedIndex, 0, pinned);
      }
    }
    setTiles(reset);
  }, [
    isSubmitting,
    feedback,
    showGesture,
    initialScrambled,
    lockedTileId,
    lockedIndex,
  ]);

  const handleRetry = useCallback(() => {
    if (isSubmitting || feedback !== "incorrect") return;
    setFeedback(null);
    setSelectedSwapIndex(null);
  }, [isSubmitting, feedback]);

  const submitAnswer = useCallback(
    async (orderedWords: string[], isCorrect: boolean) => {
      if (!task) return;
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      const accuracy = isCorrect ? 100 : Math.max(0, 100 - newAttempts * 25);

      const res = await api.post("/sentences/progress", {
        userId: user?.id,
        taskId: task.taskId,
        submittedOrder: orderedWords,
        accuracy,
        runId,
      });

      recordAnswer(task.taskId, isCorrect);
      void refreshAccuracy();

      if (res.data.moduleComplete) {
        setTimeout(() => setShowReunionEnding(true), 1500);
      } else if (isCorrect && res.data.tierComplete && tier === 1) {
        setTimeout(() => setShowTierAnnouncement(true), 1500);
      } else if (isCorrect) {
        const nextIndex = taskIndex + 1;
        setTimeout(() => {
          setTaskIndex(nextIndex);
          void fetchTask(tier);
        }, 1500);
      }
    },
    [
      task,
      attempts,
      user?.id,
      runId,
      recordAnswer,
      refreshAccuracy,
      tier,
      taskIndex,
      fetchTask,
    ],
  );

  const handleSubmit = useCallback(async () => {
    if (!task || isSubmitting || feedback === "correct" || showGesture) return;

    const orderedWords = tiles.map((t) => t.word);
    const isCorrect = orderedWords.join(" ") === task.correctOrder.join(" ");
    setSelectedSwapIndex(null);
    setFeedback(isCorrect ? "correct" : "incorrect");
    if (isCorrect) setCelebrate((count) => count + 1);

    setIsSubmitting(true);

    if (isCorrect && task.audioUrl) {
      try {
        await playAudio(task.audioUrl, {
          fallbackText: task.correctOrder.join(" "),
        });
      } catch {
        // Playback failure should not block progress
      }
    } else if (!isCorrect) {
      const nextWrong = wrongAttempts + 1;
      setWrongAttempts(nextWrong);
      playWrong();

      if (nextWrong === 1) {
        replaySentence();
      }
      if (nextWrong === 2 && !lockedTileId) {
        const firstWord = task.correctOrder[0];
        const tileIndex = tiles.findIndex((tile) => tile.word === firstWord);
        if (tileIndex >= 0) {
          setLockedTileId(tiles[tileIndex].id);
          if (tileIndex !== 0) {
            setTiles((items) => {
              const next = [...items];
              const [pinned] = next.splice(tileIndex, 1);
              next.splice(0, 0, pinned);
              return next;
            });
          }
        }
      }
    }

    try {
      await submitAnswer(orderedWords, isCorrect);
    } catch {
      toast.error("Hindi naitala ang sagot", {
        description: "Pakitingnan ang koneksyon at subukan muli.",
      });
      setFeedback(null);
      if (!isCorrect) {
        setWrongAttempts((w) => Math.max(0, w - 1));
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [
    task,
    isSubmitting,
    feedback,
    showGesture,
    tiles,
    playAudio,
    wrongAttempts,
    playWrong,
    replaySentence,
    lockedTileId,
    submitAnswer,
  ]);

  const handleGuidedConfirm = useCallback(async () => {
    if (!task || isSubmitting || feedback === "correct") return;
    setSelectedSwapIndex(null);
    setFeedback("correct");
    setCelebrate((count) => count + 1);
    setIsSubmitting(true);

    try {
      await submitAnswer(task.correctOrder, true);
    } catch {
      toast.error("Hindi naitala ang sagot", {
        description: "Pakitingnan ang koneksyon at subukan muli.",
      });
      setFeedback(null);
    } finally {
      setIsSubmitting(false);
    }
  }, [task, isSubmitting, feedback, submitAnswer]);

  // ── Tier 2 announcement screen ──────────────────────────────────────────
  if (showTierAnnouncement) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#D9F99D] p-4 sm:p-6">
        {/* Celebration Confetti & Sparkles */}
        <div
          data-decorative
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        >
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className={cn(
                "celebration-confetti absolute -top-6 opacity-90",
                piece.shape === "circle"
                  ? "h-3 w-3 rounded-full"
                  : "h-4 w-2 rounded-[2px]",
              )}
              style={{
                left: piece.left,
                backgroundColor: piece.color,
                animationDuration: piece.duration,
                animationDelay: piece.delay,
              }}
            />
          ))}
          <span className="celebration-pop absolute left-[14%] bottom-[18%] text-2xl text-[#FACC15] drop-shadow-[0_2px_0_#CA8A04]">
            ✦
          </span>
          <span className="celebration-pop absolute right-[15%] top-[16%] text-2xl text-[#FACC15] drop-shadow-[0_2px_0_#CA8A04]">
            ★
          </span>
        </div>

        {/* Main Tier 2 Announcement Card */}
        <div className="relative z-10 w-full max-w-md rounded-[2.25rem] border-[5px] border-[#56841D] bg-[#FFFDF7] p-6 text-center shadow-[0_10px_0_#243D08,0_20px_36px_rgba(0,0,0,0.28)] sm:p-8">
          {/* "Magaling, Apo!" Speech Bubble */}
          <div className="celebration-pop relative mx-auto mb-3 w-fit rounded-full border-[3px] border-[#56841D] bg-gradient-to-b from-[#FEF9C3] to-[#FDE047] px-5 py-1.5 shadow-[0_4px_0_#243D08]">
            <span className="text-base font-black tracking-wide text-[#1B4325] sm:text-lg">
              Magaling, Apo!
            </span>
            <span
              aria-hidden="true"
              className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#56841D] bg-[#FDE047]"
            />
          </div>

          {/* Lolo Character with Soft Glow */}
          <div className="relative mx-auto mb-4 flex items-center justify-center">
            <div
              data-decorative
              aria-hidden="true"
              className="celebration-pulse absolute h-36 w-36 rounded-full bg-[#FEF08A]/80 blur-lg"
            />
            <img
              src="/images/Lolo-C.png"
              alt="Lolo"
              width={256}
              height={256}
              decoding="async"
              className="relative z-10 mx-auto h-40 w-40 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.25)]"
            />
          </div>

          <h2 className="mb-2 font-heading text-2xl font-black text-[#1B4325] sm:text-3xl">
            🎉 Tier 1 Complete!
          </h2>

          <div className="mb-6 rounded-2xl border-[3px] border-[#8CC63F] bg-gradient-to-b from-[#F9FDE8] to-[#EEF7D4] px-4 py-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.05)]">
            <p className="text-base font-bold text-[#4E7A16]">
              Awesome job! Ready for the next challenge?
            </p>
          </div>

          <button
            onClick={handleStartTier2}
            className="group relative flex w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-[#C2410C] bg-[#F97316] px-6 py-4 text-lg font-black uppercase tracking-wide text-white shadow-[0_6px_0_#9A3412] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] hover:shadow-[0_8px_0_#9A3412] active:translate-y-1 active:shadow-none"
          >
            Start Tier 2!
          </button>
        </div>

        <style>{`
          @keyframes celebrationFall {
            0% {
              transform: translate3d(0, -10vh, 0) rotate(0deg) rotateY(0deg);
              opacity: 0;
            }
            15% {
              opacity: 0.95;
            }
            50% {
              transform: translate3d(-24px, 48vh, 0) rotate(240deg) rotateY(180deg);
            }
            85% {
              opacity: 0.95;
            }
            100% {
              transform: translate3d(24px, 108vh, 0) rotate(520deg) rotateY(360deg);
              opacity: 0;
            }
          }
          @keyframes celebrationPop {
            0% {
              transform: scale(0.9);
            }
            50% {
              transform: scale(1.05);
            }
            100% {
              transform: scale(1);
            }
          }
          @keyframes celebrationPulse {
            0%, 100% {
              transform: scale(0.95);
              opacity: 0.7;
            }
            50% {
              transform: scale(1.06);
              opacity: 1;
            }
          }
          .celebration-confetti {
            animation-name: celebrationFall;
            animation-timing-function: linear;
            animation-iteration-count: infinite;
          }
          .celebration-pop {
            animation: celebrationPop 1.4s ease-in-out infinite;
          }
          .celebration-pulse {
            animation: celebrationPulse 2.2s ease-in-out infinite;
          }
        `}</style>
      </div>
    );
  }

  // ── Reunion ending screen (PART 2 Video) ─────────────────────────────────
  if (showReunionEnding) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center p-2 md:p-4 bg-cover bg-center bg-no-repeat relative"
        style={{ backgroundImage: "url('/images/module-bg/m-House.jpg')" }}
      >
        {/* Background Overlay (Slightly darkened to make the glass pop) */}
        <div className="absolute inset-0 bg-black/20 z-0" />

        {/* Glassmorphism Video Frame */}
        <div className="relative z-10 w-full h-[calc(100vh-1rem)] md:h-[calc(100vh-2rem)] bg-white/10 backdrop-blur-2xl border border-white/30 rounded-[2rem] p-2 md:p-3 flex items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.4)] overflow-hidden">
          {/* Inner glass reflection (top shine) */}
          <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/20 to-transparent pointer-events-none rounded-t-[2rem] z-10" />

          {/* Video Container (Kept dark so the video is visible, but slightly rounded inside the glass) */}
          <div className="w-full h-full rounded-[1.5rem] overflow-hidden shadow-2xl relative z-0">
            <video
              src="/video/PART2.mp4"
              className="w-full h-full object-contain bg-black/80"
              playsInline
              autoPlay
              onEnded={() => navigate("/trail")}
              onError={(e) => {
                console.error("PART2 video failed to load", e);
                navigate("/trail");
              }}
            />
          </div>

          {/* Glassmorphism Skip Button */}
          <button
            onClick={() => navigate("/trail")}
            className="absolute bottom-6 right-6 z-20 text-white text-sm md:text-base font-black bg-white/20 hover:bg-white/30 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/40 shadow-[0_4px_12px_rgba(0,0,0,0.25)] transition-all active:scale-95"
          >
            Skip ✕
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center">
        <LoadingState message="Preparing the task..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center">
        <ErrorState
          description="Hindi ma-load ang gawain."
          onRetry={() => void fetchTask(tier)}
        />
      </div>
    );
  }

  if (!task) return null;

  const stage = scaffoldStage(wrongAttempts);

  return (
    <div
      className="relative h-screen w-full bg-cover bg-center flex flex-col font-sans overflow-hidden"
      style={{ backgroundImage: "url('/images/module-bg/m-House.jpg')" }}
    >
      <div
        data-decorative
        className="absolute inset-0 bg-black/20 z-0 pointer-events-none"
      />

      {/* Top Bar: title centred, controls left, HUD upper right. */}
      <div className="relative w-full z-20 flex justify-between items-start p-4 md:p-6 min-h-[100px] md:min-h-[140px]">
        <div className="flex flex-col items-start gap-3 z-30">
          <button
            onClick={() => setShowQuitModal(true)} // <-- CHANGE THIS LINE
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black px-4 py-2 rounded-full border-b-4 border-orange-700 active:border-b-0 active:translate-y-1 transition-all shadow-lg"
          >
            <ArrowLeft className="w-5 h-5 stroke-[3]" />
            Pamana Trail
          </button>
          <FocusViewToggle enabled={focusView} onToggle={toggleFocusView} />
        </div>

        <div
          data-decorative
          className="absolute top-0 left-1/2 -translate-x-1/2 z-10 w-full flex justify-center pointer-events-none pt-4 md:pt-6"
        >
          <img
            src="/images/moduletitles/C_m4.png"
            alt="Module 4"
            className="w-[240px] sm:w-[300px] md:w-[400px] lg:w-[500px] object-contain drop-shadow-2xl"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        <div className="relative z-30 flex flex-col items-end gap-2 md:flex-row md:items-center md:gap-3">
          <ProgressPill
            value={answerProgress.progress}
            label={`${answerProgress.correctItems}/${TOTAL_TASKS_PER_TIER}`}
          />
          <AccuracyChip accuracy={answerProgress.accuracy ?? moduleAccuracy} />
          {task.difficultyTier && (
            <Badge
              variant="outline"
              className="fixed bottom-6 right-6 z-50 rounded-full border-4 border-[#93C5FD] bg-[#2563EB]/95 px-4 py-1.5 shadow-[0_4px_0_#1E3A8A] backdrop-blur-md md:px-6 md:py-2 text-white font-heading text-sm font-black uppercase tracking-wider drop-shadow-md md:text-base hover:bg-[#2563EB]/95"
            >
              {TIER_LABELS[task.difficultyTier]}
            </Badge>
          )}
        </div>
      </div>

      {/* Feedback & Progressive Guide Area — pinned to the left side */}
      <div className="fixed left-4 bottom-10 z-50 flex w-fit max-w-[92vw] flex-col items-start gap-3 md:left-8 md:bottom-16 md:max-w-[460px]">
        {feedback === "correct" && (
          <div className="animate-in fade-in slide-in-from-top-2 flex items-center gap-2.5 rounded-full border-[4px] border-[#4E7A16] bg-gradient-to-b from-[#A3DF46] to-[#7CB82F] px-7 py-3 text-lg font-black text-white shadow-[0_5px_0_#243D08,0_8px_16px_rgba(0,0,0,0.4)] [text-shadow:0_2px_0_#204D2B] duration-200 md:text-xl">
            <span className="text-xl md:text-2xl" aria-hidden="true">
              ✓
            </span>
            <span>{STRINGS.correct.fil}</span>
          </div>
        )}

        {feedback !== "correct" && wrongAttempts > 0 && (
          <div className="animate-in fade-in slide-in-from-top-2 flex w-full flex-col items-start gap-3 duration-200">
            <div className="flex items-center gap-2.5 rounded-full border-[4px] border-[#991B1B] bg-gradient-to-b from-[#F87171] to-[#EF4444] px-7 py-3 text-lg font-black text-white shadow-[0_5px_0_#7F1D1D,0_8px_16px_rgba(0,0,0,0.4)] [text-shadow:0_2px_0_#7F1D1D] md:text-xl">
              <span>Not quite ... try again</span>
            </div>

            <div className="w-full rounded-3xl border-[4px] border-[#56841D] bg-[#FFFDF7]/95 p-4 shadow-[0_6px_0_#243D08,0_12px_22px_rgba(0,0,0,0.35)] backdrop-blur-xs">
              <ScaffoldMessage
                stage={stage}
                target={task.correctOrder.join(" ")}
                message={stage === 2 ? PIN_MESSAGE : undefined}
                onReplay={replaySentence}
                onConfirm={() => void handleGuidedConfirm()}
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Game Content */}
      <div className="flex-1 relative flex flex-col items-center justify-start w-full max-w-4xl mx-auto px-4 pb-4 mt-2 md:mt-3 z-10 gap-2 md:gap-3">
        {/* NPC Dialogue */}
        <div className="w-full flex justify-center z-30 mb-6 md:mb-8">
          <NPCDialogue
            npc="lolo"
            moduleNumber={4}
            line={
              tier === 1
                ? "Ayusin ang mga salita para bumuo ng pangungusap! I-drag o i-click ang mga salita sa tamang pagkakasunod."
                : "Gawing tanong ang pangungusap! Paano mo itatanong ito kay Lolo?"
            }
            lineEn={
              tier === 1
                ? "Arrange the words to build a sentence! Drag or click the words into the correct order."
                : "Turn the sentence into a question! How would you ask this to Lolo?"
            }
            audioUrl={`/static/assets/audio/npc/lolo_mod4_intro_tier${tier}.mp3`}
            celebrate={celebrate}
            resetKey={`${tier}-${taskIndex}`}
          />
        </div>

        {/* Wooden Board */}
        <div
          className="relative w-full max-w-2xl bg-cover bg-center bg-no-repeat rounded-3xl p-6 shadow-2xl flex flex-col items-center min-h-[160px] justify-center border-b-[8px] border-[#C2410C]"
          style={{ backgroundImage: "url('/images/module-bg/m4_w.png')" }}
        >
          <div className="relative z-10 w-full flex flex-col items-center justify-center gap-4">
            {task.audioUrl && (
              <div>
                <AudioPlayer
                  audioUrl={task.audioUrl}
                  fallbackText={task.correctOrder.join(" ")}
                  size="lg"
                  label=""
                  labelEn=""
                />
              </div>
            )}

            <div className="text-center">
              <p className="text-sm font-bold text-white drop-shadow-md mb-1">
                Your sentence so far:
              </p>
              <p className="text-xl md:text-2xl font-black text-yellow-400 drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)] flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-2">
                {tiles.map((t) => t.word).join(" ")}
              </p>
            </div>
          </div>
        </div>

        {/* Word Tiles Tray */}
        <div className="relative w-full max-w-2xl bg-[#F0DFC8] p-4 rounded-3xl shadow-[0_8px_16px_rgba(0,0,0,0.15),inset_0_-4px_6px_rgba(0,0,0,0.1)] border-2 border-[#D1B894]">
          {showGesture && (
            <GestureDemo
              label={GESTURE_LABEL}
              onComplete={() => setShowGesture(false)}
            />
          )}

          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 text-sm font-black text-[#8A6D4D] drop-shadow-sm">
              <MousePointerClick className="h-4 w-4" aria-hidden="true" />
              <span>Drag or tap two words to form the correct sentence:</span>
            </div>
            {feedback === null && (
              <button
                type="button"
                onClick={handleResetTiles}
                disabled={isSubmitting || showGesture}
                className="flex items-center gap-1 text-xs font-bold text-[#8A6D4D] hover:text-[#5C3A21] disabled:opacity-50 transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" /> I-reset
              </button>
            )}
          </div>

          <div className="flex flex-col lg:flex-row items-stretch gap-3">
            {/* Recessed Word Tiles Slot */}
            <div className="flex-1 min-w-0 bg-[#E8D5B5] p-2 rounded-xl shadow-[inset_0_3px_6px_rgba(0,0,0,0.15)] flex items-center">
              <div className="w-full">
                <WordTiles
                  items={tiles}
                  onReorder={handleReorder}
                  selectedIndex={selectedSwapIndex}
                  onSelectIndex={handleSelectWord}
                  disabled={isSubmitting || feedback !== null || showGesture}
                  lockedIndices={lockedIndex >= 0 ? [lockedIndex] : []}
                  ariaLabel="Mga salita ng pangungusap (Sentence words)"
                />
              </div>
            </div>

                        {/* Submit Button */}
            <div className="shrink-0 flex w-full lg:w-32">
              {feedback === "incorrect" ? (
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={isSubmitting}
                  className={cn(
                    "w-full flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-500 disabled:opacity-50 text-amber-950 font-black px-3 py-2.5 rounded-xl border-b-[4px] border-amber-600 active:border-b-0 active:translate-y-1 transition-all shadow-md text-sm whitespace-nowrap leading-none",
                  )}
                >
                  Subukan Ulit
                  <Undo2 className="w-4 h-4 stroke-[3]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={
                    isSubmitting || feedback === "correct" || showGesture
                  }
                  className={cn(
                    "w-full flex items-center justify-center bg-[#43A047] hover:bg-[#2E7D32] disabled:opacity-50 text-white font-black px-3 py-2.5 rounded-xl border-b-[4px] border-[#1B5E20] active:border-b-0 active:translate-y-1 transition-all shadow-md text-sm whitespace-nowrap leading-none",
                  )}
                >
                  {isSubmitting ? "Checking..." : "Submit Answer"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div> {/* This closes "Main Game Content" */}

      {/* QUIT MODAL */}
      {showQuitModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative bg-[#FFFDF7] rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-4 border-[#E6C89C] border-b-8 border-b-[#C9A472] animate-in zoom-in-95 duration-200">
            <div className="text-center mb-6">
              {/* Dynamic Character Image */}
              <div className="w-24 h-24 bg-amber-200 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-lg overflow-hidden">
                {user?.gender ? (
                  <img
                    src={
                      user.gender === "Babae"
                        ? "/images/Liway-S.png"
                        : "/images/Lino-S.png"
                    }
                    alt={user.gender === "Babae" ? "Liway" : "Lino"}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <Star className="w-10 h-10 fill-amber-500 text-amber-800 stroke-[2.5]" />
                )}
              </div>

              <h2 className="font-heading text-2xl sm:text-3xl font-black text-[#2b5c3b] mb-2">
                Quit Lesson?
              </h2>
              <div className="bg-[#F6EBD7] rounded-2xl p-3.5 border-2 border-[#E4CFAF]">
                <p className="text-[#3A2718] font-bold text-sm md:text-base leading-snug">
                  Your progress in this current task will be lost.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowQuitModal(false)}
                className="flex-1 py-3 px-4 rounded-2xl font-black text-[#5C3A21] bg-[#EFE3CE] hover:bg-[#E5D3B3] border-2 border-[#D4BC96] border-b-4 border-b-[#B89B6E] active:border-b-2 active:translate-y-0.5 transition-all flex items-center justify-center leading-tight shadow-sm cursor-pointer text-sm md:text-base"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={() => navigate("/trail")}
                className="flex-1 py-3 px-4 rounded-2xl font-black text-white bg-orange-500 hover:bg-orange-600 border-2 border-orange-300 border-b-4 border-b-orange-700 active:border-b-2 active:translate-y-0.5 transition-all flex items-center justify-center leading-tight shadow-md cursor-pointer text-sm md:text-base"
              >
                Quit to Trail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SentenceModulePage;