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
import { ArrowLeft, Home, MousePointerClick, Undo2 } from "lucide-react";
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
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-sm text-center shadow-2xl border-b-8 border-gray-200">
          <div className="animate-bounce text-6xl mb-4" aria-hidden="true">
            🌟
          </div>
          <h2 className="mb-2 font-heading text-2xl font-bold text-[#2b5c3b]">
            Tier 1 Complete!
          </h2>
          <p className="text-[#3f7d52] mb-6">
            Napakahusay mo, apo! Handa na tayo sa susunod na hamon!
          </p>
          <button
            onClick={handleStartTier2}
            className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black px-6 py-4 rounded-full border-b-4 border-orange-700 active:border-b-0 active:translate-y-1 transition-all shadow-lg"
          >
            Simulan ang Tier 2!
          </button>
        </div>
      </div>
    );
  }

  // ── Reunion ending screen (PART 2 Video) ─────────────────────────────────
  if (showReunionEnding) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center p-4">
        <div className="relative w-full max-w-4xl bg-black rounded-3xl overflow-hidden shadow-2xl border-b-8 border-gray-200">
          {/* Video Player */}
          <video
            src="/video/PART2.mp4"
            className="w-full h-auto max-h-[80vh] object-contain"
            playsInline
            autoPlay
            onEnded={() => navigate("/trail")} // Auto-redirect to trail when video finishes
            onError={(e) => {
              console.error("PART2 video failed to load", e);
              // Fallback: if video fails, show the old "Tagpuan!" text so the user isn't stuck
              e.currentTarget.style.display = "none";
              const fallback = document.getElementById("video-fallback");
              if (fallback) fallback.style.display = "flex";
            }}
          />

          {/* Fallback Content (Hidden by default, shows if video 404s) */}
          <div
            id="video-fallback"
            className="hidden flex-col items-center justify-center p-8 text-center bg-white w-full h-full absolute inset-0 z-10"
          >
            <div className="mb-4 text-6xl" aria-hidden="true">
              🎊
            </div>
            <h2 className="mb-3 font-heading text-3xl font-bold text-[#2b5c3b]">
              Tagpuan!
            </h2>
            <div className="mb-4 text-5xl" aria-hidden="true">
              👨‍👩‍👧
            </div>
            <p className="text-[#3f7d52] mb-6 text-sm">
              Nagawa mo! Nakausap mo na ang iyong mga magulang sa Filipino.
              Ipinagmamalaki ka ng iyong pamilya!
            </p>
            <button
              onClick={() => navigate("/trail")}
              className="w-full max-w-xs flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black px-6 py-4 rounded-full border-b-4 border-orange-700 active:border-b-0 active:translate-y-1 transition-all shadow-lg"
            >
              <Home className="w-5 h-5" />
              Bumalik sa Pamana Trail
            </button>
          </div>

          {/* Skip Button (in case they want to bypass the video) */}
          <button
            onClick={() => navigate("/trail")}
            className="absolute bottom-4 right-4 z-20 text-white text-sm md:text-base font-black bg-black/50 hover:bg-black/80 px-4 py-1.5 md:px-5 md:py-2 rounded-full border border-white/20 transition-all shadow-lg backdrop-blur-md"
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
        <LoadingState message="Inihahanda ang gawain..." />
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
            onClick={() => navigate("/trail")}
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
      <div className="fixed left-4 bottom-10 md:left-8 md:bottom-16 z-50 flex flex-col items-start gap-2 w-fit max-w-[90vw] md:max-w-[420px]">
        {feedback === "correct" && (
          <div className="px-6 py-2 rounded-full font-black text-white shadow-lg text-base md:text-lg bg-green-500 animate-in fade-in slide-in-from-top-2 duration-200">
            {STRINGS.correct.fil}
          </div>
        )}

        {feedback !== "correct" && wrongAttempts > 0 && (
          <div className="flex flex-col items-start gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="px-6 py-2 rounded-full font-black text-white shadow-lg text-base md:text-lg bg-red-500">
              Not quite ... try again!
            </div>

            <ScaffoldMessage
              stage={stage}
              target={task.correctOrder.join(" ")}
              message={stage === 2 ? PIN_MESSAGE : undefined}
              onReplay={replaySentence}
              onConfirm={() => void handleGuidedConfirm()}
            />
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

          <div className="flex items-center justify-between gap-2 mb-2">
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

          <div className="flex flex-col sm:flex-row items-stretch gap-3">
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
            {feedback === "incorrect" ? (
              <button
                type="button"
                onClick={handleRetry}
                disabled={isSubmitting}
                className={cn(
                  "shrink-0 h-12 sm:h-auto flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 disabled:opacity-50 text-amber-950 font-black px-6 rounded-xl border-b-[4px] border-amber-600 active:border-b-0 active:translate-y-1 transition-all shadow-md text-base whitespace-nowrap",
                )}
              >
                Subukan Ulit
                <Undo2 className="w-5 h-5 stroke-[3]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isSubmitting || feedback === "correct" || showGesture}
                className={cn(
                  "shrink-0 h-12 sm:h-auto flex items-center justify-center gap-2 bg-[#43A047] hover:bg-[#2E7D32] disabled:opacity-50 text-white font-black px-6 rounded-xl border-b-[4px] border-[#1B5E20] active:border-b-0 active:translate-y-1 transition-all shadow-md text-base whitespace-nowrap",
                )}
              >
                {isSubmitting ? "Checking..." : "Submit Answer"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SentenceModulePage;
