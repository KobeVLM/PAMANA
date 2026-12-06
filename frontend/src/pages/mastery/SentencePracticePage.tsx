import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import {
  AccuracyChip,
  PracticeModeBadge,
  PracticeStepRail,
  ProgressPill,
} from "@/components/practice/PracticeHud";
import { WordTiles, type WordTile } from "@/components/practice/WordTiles";
import { GestureDemo } from "@/components/learning/GestureDemo";
import { ScaffoldMessage } from "@/components/learning/ScaffoldMessage";
import { NPCDialogue } from "@/components/game/NPCDialogue";
import { AudioPlayer } from "@/components/game/AudioPlayer";
import { LoadingState } from "@/components/common/LoadingState";
import { ErrorState } from "@/components/common/ErrorState";
import { useAudioElement, useSfx } from "@/hooks/useGameAudio";
import { usePracticeAnswerProgress } from "@/hooks/usePracticeAnswerProgress";
import { useFocusView } from "@/hooks/useFocusView";
import { FocusViewToggle } from "@/components/learning/FocusViewToggle";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import { STRINGS, bi } from "@/lib/i18n";
import { scaffoldStage } from "@/lib/scaffolding";
import api from "@/lib/api";
import type { ModuleProgress } from "@/types";
import {
  ArrowLeft,
  ChevronRight,
  MousePointerClick,
  Undo2,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SentenceTask {
  taskId: string;
  scrambledWords: string[];
  correctOrder: string[];
  audioUrl: string;
  tier: number;
  completed: boolean;
}

const NPC_LINE = bi(
  "Ayusin ang mga salita upang bumuo ng tamang pangungusap! Maaari mong i-drag o i-click ang mga salita para pagpalitin ang ayos.",
  "Arrange the words to form the correct sentence! You can drag or click the words to swap their order.",
);
const NPC_AUDIO = "/static/assets/audio/npc/lolo_mod4_intro_tier1.mp3";
const GESTURE_LABEL = bi(
  "Pindutin ang dalawang salita para pagpalitin",
  "Tap two words to swap their order",
);
const PIN_MESSAGE = bi(
  "Isang salita ang naitama na. Ayusin ang iba pang salita!",
  "One word is now in place. Arrange the other words!",
);
const MAX_ROUNDS = 3;

const STEP_LABELS: Record<string, string> = {
  pakinggan: "1. Pakinggan",
  kilalanin: "2. Kilalanin",
  basahin: "3. Basahin",
  gamitin: "4. Gamitin",
};

const CONFETTI_PIECES = [
  {
    left: "6%",
    delay: "0ms",
    duration: "4.2s",
    color: "#FACC15",
    shape: "ribbon",
  },
  {
    left: "14%",
    delay: "600ms",
    duration: "4.8s",
    color: "#8CC63F",
    shape: "circle",
  },
  {
    left: "23%",
    delay: "1200ms",
    duration: "4.0s",
    color: "#F97316",
    shape: "ribbon",
  },
  {
    left: "32%",
    delay: "300ms",
    duration: "5.1s",
    color: "#38BDF8",
    shape: "circle",
  },
  {
    left: "43%",
    delay: "900ms",
    duration: "4.5s",
    color: "#FACC15",
    shape: "ribbon",
  },
  {
    left: "55%",
    delay: "200ms",
    duration: "4.9s",
    color: "#A855F7",
    shape: "circle",
  },
  {
    left: "66%",
    delay: "1100ms",
    duration: "4.3s",
    color: "#8CC63F",
    shape: "ribbon",
  },
  {
    left: "76%",
    delay: "450ms",
    duration: "4.7s",
    color: "#F97316",
    shape: "circle",
  },
  {
    left: "85%",
    delay: "800ms",
    duration: "4.1s",
    color: "#38BDF8",
    shape: "ribbon",
  },
  {
    left: "93%",
    delay: "150ms",
    duration: "5.0s",
    color: "#FACC15",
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

export const SentencePracticePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { stopAudio } = useAudio();
  const { playWrong } = useSfx();

  const [round, setRound] = useState(1);
  const [isComplete, setIsComplete] = useState(false);
  const [arranged, setArranged] = useState<WordTile[]>([]);
  const [initialScrambled, setInitialScrambled] = useState<WordTile[]>([]);
  const [selectedSwapIndex, setSelectedSwapIndex] = useState<number | null>(
    null,
  );
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [introPlayed, setIntroPlayed] = useState(false);
  const [celebrate, setCelebrate] = useState(0);

  const [task, setTask] = useState<SentenceTask | null>(null);
  const [practiceTasks, setPracticeTasks] = useState<SentenceTask[]>([]);
  // Wrong submissions drive the 3-stage guidance; a guided confirm at stage 3
  // records the solved item without erasing these earlier attempts.
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [lockedTileId, setLockedTileId] = useState<string | null>(null);
  const [showGesture, setShowGesture] = useState(true);
  const { focusView, toggleFocusView } = useFocusView();
  const { replay: replaySentence } = useAudioElement(task?.audioUrl ?? null);
  const answerProgress = usePracticeAnswerProgress(MAX_ROUNDS, {
    itemType: "sentence_task",
    moduleNumber: 4,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [isNoTasks, setIsNoTasks] = useState(false);
  const [showQuitModal, setShowQuitModal] = useState(false);

  useScrollToTop(String(round));

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  // Route guard: Module 4 must be complete first.
  const checkPrerequisite = useCallback(async () => {
    if (!user?.id) return { allowed: false };
    const res = await api.get(`/modules/progress/${user.id}`);
    const mod = (res.data as ModuleProgress[]).find(
      (p) => p.moduleNumber === 4,
    );
    return { allowed: Boolean(mod?.isComplete) };
  }, [user?.id]);

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setIsNoTasks(false);
    try {
      const guard = await checkPrerequisite();
      if (!guard.allowed) {
        navigate("/trail", { replace: true });
        return;
      }

      const res = await api.get<SentenceTask[]>("/sentences/practice-tasks");
      if (!Array.isArray(res.data) || res.data.length === 0) {
        setPracticeTasks([]);
        setTask(null);
        setIsNoTasks(true);
        return;
      }

      const tasks = res.data;
      if (
        tasks.some(
          (item) =>
            !item?.taskId ||
            !Array.isArray(item.scrambledWords) ||
            !Array.isArray(item.correctOrder) ||
            item.correctOrder.length === 0,
        )
      ) {
        throw new Error("Malformed sentence task response");
      }
      setPracticeTasks(tasks);
      setTask(tasks[0]);
      setShowGesture(true);
    } catch (err) {
      setLoadError(err);
    } finally {
      setIsLoading(false);
    }
  }, [checkPrerequisite, navigate]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  // Prepare the tiles whenever a new task arrives.
  useEffect(() => {
    if (!task) return;
    const scrambled = prepareScrambled(task.scrambledWords, task.correctOrder);
    const items = toTiles(scrambled);
    setArranged(items);
    setInitialScrambled(items);
    setSubmitted(false);
    setIsCorrect(null);
    setSelectedSwapIndex(null);
    setWrongAttempts(0);
    setLockedTileId(null);
    setShowGesture(true);
  }, [task]);

  const lockedIndex = lockedTileId
    ? arranged.findIndex((tile) => tile.id === lockedTileId)
    : -1;

  const handleReorder = useCallback(
    (items: WordTile[]) => {
      setSelectedSwapIndex(null);
      if (!lockedTileId) {
        setArranged(items);
        return;
      }
      // Keep the stage-2 pinned tile in place even if a drag moves it.
      const current = items.findIndex((tile) => tile.id === lockedTileId);
      if (current === -1) {
        setArranged(items);
        return;
      }
      const target = lockedIndex >= 0 ? lockedIndex : 0;
      if (current === target) {
        setArranged(items);
        return;
      }
      const next = [...items];
      const [pinned] = next.splice(current, 1);
      next.splice(target, 0, pinned);
      setArranged(next);
    },
    [lockedTileId, lockedIndex],
  );

  const playVictorySound = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };

      playTone(783.99, now, 0.2);
      playTone(1046.5, now + 0.1, 0.3);
    } catch {
      /* ignored */
    }
  }, []);

  const handleSelectWord = useCallback(
    (index: number) => {
      if (submitted || showGesture) return;
      // The stage-2 pinned word cannot be swapped out.
      if (lockedIndex >= 0 && index === lockedIndex) return;
      setSelectedSwapIndex((prev) => {
        if (prev === null) return index;
        if (prev === lockedIndex) return null;
        if (prev === index) return null;
        setArranged((items) => {
          const next = [...items];
          const temp = next[prev];
          next[prev] = next[index];
          next[index] = temp;
          return next;
        });
        return null;
      });
    },
    [submitted, showGesture, lockedIndex],
  );

  const handleResetOrder = () => {
    if (submitted || showGesture) return;
    setSelectedSwapIndex(null);
    const reset = [...initialScrambled];
    if (lockedTileId && lockedIndex >= 0) {
      const current = reset.findIndex((tile) => tile.id === lockedTileId);
      if (current !== -1 && current !== lockedIndex) {
        const [pinned] = reset.splice(current, 1);
        reset.splice(lockedIndex, 0, pinned);
      }
    }
    setArranged(reset);
  };

  const handleSubmit = () => {
    if (!task || submitted || showGesture) return;

    const correct =
      arranged.map((i) => i.word).join(" ") === task.correctOrder.join(" ");
    answerProgress.recordAnswer(task.taskId, correct, "tier1");
    setIsCorrect(correct);
    setSubmitted(true);
    setSelectedSwapIndex(null);

    if (correct) {
      setCelebrate((count) => count + 1);
      playVictorySound();
    } else {
      const nextWrong = wrongAttempts + 1;
      setWrongAttempts(nextWrong);
      playWrong();
      // Stage 1 replays the sentence; stage 2 pins the first word in place.
      if (nextWrong === 1) replaySentence();
      if (nextWrong === 2 && !lockedTileId) {
        const firstWord = task.correctOrder[0];
        const tileIndex = arranged.findIndex((tile) => tile.word === firstWord);
        if (tileIndex >= 0) {
          setLockedTileId(arranged[tileIndex].id);
          if (tileIndex !== 0) {
            setArranged((items) => {
              const next = [...items];
              const [pinned] = next.splice(tileIndex, 1);
              next.splice(0, 0, pinned);
              return next;
            });
          }
        }
      }
    }
  };

  const handleGuidedConfirm = () => {
    if (!task || isCorrect) return;
    // A stage-3 confirm is a guided success; the wrong attempts remain logged.
    answerProgress.recordAnswer(task.taskId, true, "tier1");
    setSubmitted(true);
    setIsCorrect(true);
    setCelebrate((count) => count + 1);
    playVictorySound();
  };

  const handleRetry = () => {
    if (!task) return;
    // Keep the current arrangement (and any pinned word) so the learner can
    // act on the stage-2/3 guidance instead of starting from scratch.
    setSubmitted(false);
    setIsCorrect(null);
    setSelectedSwapIndex(null);
  };

  const handleNext = () => {
    setIntroPlayed(true);
    if (round >= MAX_ROUNDS) {
      setIsComplete(true);
    } else {
      const nextTask = practiceTasks[round];
      if (!nextTask) {
        setIsNoTasks(true);
        return;
      }
      setRound((r) => r + 1);
      setTask(nextTask);
    }
  };

  const handlePlayAgain = () => {
    setIntroPlayed(false);
    answerProgress.reset();
    setIsComplete(false);
    setRound(1);
    void loadTasks();
  };

  const arrangedSentence = useMemo(
    () => arranged.map((i) => i.word).join(" "),
    [arranged],
  );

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
          description="Hindi ma-load ang gawain. Pakisubukan muli."
          onRetry={() => void loadTasks()}
        />
      </div>
    );
  }

  if (isNoTasks || (!isLoading && !task)) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center p-4">
        <ErrorState
          title="Walang available na gawain"
          description="Hindi pa available ang mga sentence task. Pakisubukan muli."
          onRetry={() => void loadTasks()}
        />
      </div>
    );
  }

  if (isComplete) {
    const accuracy = Math.round(answerProgress.accuracy ?? 0);

    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#D9F99D] p-4 sm:p-6">
        {/* Celebration Confetti Shower & Sparkles */}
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

          <span className="celebration-pop absolute left-[12%] bottom-[16%] text-3xl text-[#FACC15] drop-shadow-[0_2px_0_#CA8A04]">
            ✦
          </span>
          <span className="celebration-pop absolute right-[14%] top-[16%] text-3xl text-[#FACC15] drop-shadow-[0_2px_0_#CA8A04]">
            ★
          </span>
        </div>

        {/* Main Two-Column Celebration Card */}
        <div className="relative z-10 w-full max-w-5xl rounded-[2.5rem] border-[5px] border-[#56841D] bg-[#FFFDF7] p-6 shadow-[0_10px_0_#243D08,0_22px_40px_rgba(0,0,0,0.3)] sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 sm:grid-cols-[1fr_1.2fr] lg:gap-12">
            {/* ── Left Column: Character & "Magaling, Apo!" Phrase ── */}
            <div className="flex flex-col items-center justify-center gap-4">
              <div className="celebration-pop relative rounded-full border-[3px] border-[#56841D] bg-gradient-to-b from-[#FEF9C3] to-[#FDE047] px-7 py-2.5 shadow-[0_4px_0_#243D08]">
                <span className="text-xl font-black tracking-wide text-[#1B4325] sm:text-2xl">
                  Magaling, Apo!
                </span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#56841D] bg-[#FDE047]"
                />
              </div>

              <div className="relative flex items-center justify-center">
                <div
                  data-decorative
                  aria-hidden="true"
                  className="celebration-pulse absolute h-56 w-56 rounded-full bg-[#FEF08A]/85 blur-xl sm:h-64 sm:w-64 lg:h-72 lg:w-72"
                />
                <img
                  src="/images/Lolo-C.png"
                  alt="Lolo"
                  width={400}
                  height={400}
                  decoding="async"
                  className="relative z-10 h-64 w-64 object-contain drop-shadow-[0_16px_20px_rgba(0,0,0,0.3)] sm:h-72 sm:w-72 lg:h-[22rem] lg:w-[22rem]"
                />
              </div>
            </div>

            {/* ── Right Column: Content & Actions ───────────────── */}
            <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
              <h1 className="mt-4 mb-3 text-3xl font-black text-[#1B4325] sm:mt-6 sm:text-4xl">
                🎉 Practice Mode Completed!
              </h1>

              <p className="mb-6 max-w-lg text-base font-medium text-[#4E7A16] sm:text-lg">
                You completed building all {MAX_ROUNDS} sentences.
              </p>

              {/* Score Box */}
              <div className="mb-8 w-full rounded-3xl border-[3px] border-[#8CC63F] bg-gradient-to-b from-[#F9FDE8] to-[#EEF7D4] p-6 text-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.05)]">
                <h2 className="mb-1 text-sm font-bold tracking-widest text-[#4E7A16] uppercase">
                  Your Score
                </h2>
                <div className="mb-2 text-5xl font-black text-[#EA580C] sm:text-6xl">
                  {accuracy}{" "}
                  <span className="text-3xl text-[#EA580C]/60 sm:text-4xl">
                    / 100
                  </span>
                </div>
                <p className="text-base font-bold text-[#4E7A16]">
                  {accuracy}% Accuracy
                </p>
                <p className="mt-3 text-sm font-bold text-[#56841D]">
                  🎊 Hurray! You did an amazing job!
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex w-full flex-col gap-4">
                <button
                  onClick={handlePlayAgain}
                  className="group relative flex w-full flex-col items-center justify-center rounded-2xl border-[3px] border-[#C2410C] bg-[#F97316] px-6 py-4 text-white shadow-[0_6px_0_#9A3412] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] hover:shadow-[0_8px_0_#9A3412] active:translate-y-1 active:shadow-none"
                >
                  <span className="text-xl font-black uppercase tracking-wide">
                    Try Again
                  </span>
                </button>

                <button
                  onClick={() => navigate("/home")}
                  className="group relative flex w-full flex-col items-center justify-center rounded-2xl border-[3px] border-[#56841D] bg-white px-6 py-4 text-[#4E7A16] shadow-[0_6px_0_#56841D] transition-all hover:-translate-y-0.5 hover:bg-[#F4F9E4] hover:shadow-[0_8px_0_#56841D] active:translate-y-1 active:shadow-none"
                >
                  <span className="text-xl font-black uppercase tracking-wide">
                    Back to Home
                  </span>
                </button>
              </div>
            </div>
          </div>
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
              transform: scale(0.85);
            }
            50% {
              transform: scale(1.06);
            }
            100% {
              transform: scale(1);
            }
          }
          @keyframes celebrationPulse {
            0%, 100% {
              transform: scale(0.96);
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

  if (!task) return null;

  // Visual steps
  const steps = ["pakinggan", "kilalanin", "basahin", "gamitin"];
  const currentStepIndex = 3;
  const stage = scaffoldStage(wrongAttempts);

  return (
    <div
      className="relative h-screen w-full bg-cover bg-center flex flex-col font-sans overflow-hidden"
      style={{ backgroundImage: "url('/images/module-bg/m-House.jpg')" }}
    >
      <div
        data-decorative
        className="absolute inset-0 bg-black/15 z-0 pointer-events-none"
      />
      {/* Top Bar: title centred, controls left, HUD upper right. */}
      <div className="relative w-full z-20 flex justify-between items-start px-4 pt-3 pb-1 md:px-6 md:pt-4 md:pb-2 min-h-[90px] md:min-h-[116px]">
        <div className="flex flex-col items-start gap-2.5 z-30">
          <button
            onClick={() => setShowQuitModal(true)} // <-- CHANGE THIS LINE
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black px-4 py-2 rounded-full border-b-4 border-orange-700 active:border-b-0 active:translate-y-1 transition-all shadow-lg"
          >
            <ArrowLeft className="w-5 h-5 stroke-[3]" />
            Home
          </button>
          <FocusViewToggle enabled={focusView} onToggle={toggleFocusView} />
        </div>

        {/* Center: Title (decorative in Focus View) */}
        <div
          data-decorative
          className="absolute left-1/2 -translate-x-1/2 top-0 md:top-2 pointer-events-none z-20 flex flex-col items-center justify-center w-full leading-tight"
        >
          <h1
            className="text-3xl md:text-5xl lg:text-6xl font-black text-center tracking-wide"
            style={{
              color: "#FFD700",
              WebkitTextStroke: "3px black",
              paintOrder: "stroke fill",
              textShadow: "0 4px 4px rgba(0,0,0,0.4)",
            }}
          >
            Pagsasanay:
          </h1>
          <h1
            className="text-2xl md:text-4xl lg:text-5xl font-black text-center tracking-wide mt-0.5 md:mt-1"
            style={{
              color: "#FFD700",
              WebkitTextStroke: "3px black",
              paintOrder: "stroke fill",
              textShadow: "0 4px 4px rgba(0,0,0,0.4)",
            }}
          >
            Pagbuo ng Pangungusap
          </h1>
        </div>

        <div className="relative z-30 flex flex-col items-end gap-2 md:flex-row md:items-center md:gap-3">
          <ProgressPill
            value={answerProgress.progress}
            label={`${answerProgress.correctItems}/${MAX_ROUNDS}`}
          />
          <AccuracyChip accuracy={answerProgress.accuracy} />
          <PracticeModeBadge />
        </div>
      </div>
      {/* Sub-level Steps are decorative in Focus View; the HUD stays visible. */}
      <div data-decorative>
        <PracticeStepRail
          className="mt-0.5"
          steps={steps.map((step, idx) => ({
            label: STEP_LABELS[step].split(". ")[1],
            state:
              idx === currentStepIndex
                ? "current"
                : idx < currentStepIndex
                  ? "done"
                  : "pending",
          }))}
        />
      </div>
      {/* Main Game Content */}
      <div className="flex-1 min-h-0 relative flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-4 pb-3 mt-1 z-10 gap-2 md:gap-2.5">
        {/* NPC Dialogue */}
        <div className="w-full flex justify-center z-30 mb-2 md:mb-3 shrink-0">
          <NPCDialogue
            npc="lolo"
            line={NPC_LINE.fil}
            lineEn={NPC_LINE.en}
            audioUrl={NPC_AUDIO}
            autoPlay={!introPlayed}
            onAudioEnd={() => setIntroPlayed(true)}
            celebrate={celebrate}
            resetKey={round}
            moduleNumber={4}
          />
        </div>

        {/* Wooden Board */}
        <div
          className="relative w-full max-w-2xl bg-cover bg-center bg-no-repeat rounded-3xl p-4 md:p-5 shadow-2xl flex flex-col items-center justify-center border-b-[8px] border-[#5c2e16] min-h-[124px] md:min-h-[140px] shrink-0"
          style={{ backgroundImage: "url('/images/module-bg/m4_w.png')" }}
        >
          <div className="relative z-10 w-full flex flex-col items-center justify-center gap-2.5">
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
              <p className="text-sm font-bold text-white drop-shadow-md mb-0.5">
                Iyong pangungusap:
              </p>
              <p className="text-xl md:text-2xl font-black text-yellow-400 drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)] flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-0.5">
                {arrangedSentence}
              </p>
            </div>
          </div>
        </div>

        {/* Word Tiles Tray + Action Button */}
        <div className="relative w-full max-w-2xl bg-[#F0DFC8] p-3 md:p-3.5 rounded-3xl shadow-[0_8px_16px_rgba(0,0,0,0.15),inset_0_-4px_6px_rgba(0,0,0,0.1)] border-2 border-[#D1B894] shrink-0">
          {showGesture && (
            <GestureDemo
              label={GESTURE_LABEL}
              onComplete={() => setShowGesture(false)}
            />
          )}

          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#8A6D4D] sm:text-sm">
              <MousePointerClick className="h-4 w-4" aria-hidden="true" />
              <span>I-drag o i-click ang dalawang salita:</span>
            </div>
            {!submitted && (
              <button
                type="button"
                onClick={handleResetOrder}
                className="flex items-center gap-1 text-xs font-bold text-[#8A6D4D] hover:text-[#5C3A21] transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" /> I-reset
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
            <div className="flex-1 min-w-0 bg-[#E8D5B5] p-2 rounded-xl shadow-[inset_0_3px_6px_rgba(0,0,0,0.15)]">
              <WordTiles
                items={arranged}
                onReorder={handleReorder}
                selectedIndex={selectedSwapIndex}
                onSelectIndex={handleSelectWord}
                disabled={submitted || showGesture}
                lockedIndices={lockedIndex >= 0 ? [lockedIndex] : []}
                ariaLabel="Mga salita ng pangungusap (Sentence words)"
              />
            </div>

            {!submitted ? (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={arranged.length === 0 || showGesture}
                className={cn(
                  "shrink-0 h-12 sm:h-auto flex items-center justify-center gap-2 bg-[#43A047] hover:bg-[#2E7D32] disabled:opacity-50 text-white font-black px-6 rounded-xl border-b-[4px] border-[#1B5E20] active:border-b-0 active:translate-y-1 transition-all shadow-md text-base whitespace-nowrap",
                )}
              >
                Submit
              </button>
            ) : isCorrect ? (
              <button
                type="button"
                onClick={handleNext}
                className={cn(
                  "shrink-0 h-12 sm:h-auto flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-amber-950 font-black px-6 rounded-xl border-b-[4px] border-amber-600 active:border-b-0 active:translate-y-1 transition-all shadow-md text-base whitespace-nowrap",
                )}
              >
                {round >= MAX_ROUNDS ? "Tapusin" : "Susunod"}
                <ChevronRight className="w-5 h-5 stroke-[3]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRetry}
                className={cn(
                  "shrink-0 h-12 sm:h-auto flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-amber-950 font-black px-6 rounded-xl border-b-[4px] border-amber-600 active:border-b-0 active:translate-y-1 transition-all shadow-md text-base whitespace-nowrap",
                )}
              >
                Try Again
                <Undo2 className="w-5 h-5 stroke-[3]" />
              </button>
            )}
          </div>
        </div>

        {/* Feedback Area: large notification pill above stage-based guidance */}
        <div className="fixed left-4 bottom-10 z-50 flex w-fit max-w-[92vw] flex-col items-start gap-3 md:left-8 md:bottom-16 md:max-w-[600px]">
          {submitted && isCorrect && (
            <div className="animate-bounce flex items-center gap-2.5 rounded-full border-[4px] border-[#4E7A16] bg-gradient-to-b from-[#A3DF46] to-[#7CB82F] px-7 py-3 text-lg font-black text-white shadow-[0_5px_0_#243D08,0_8px_16px_rgba(0,0,0,0.4)] [text-shadow:0_2px_0_#204D2B] md:text-xl">
              <span className="text-xl md:text-2xl" aria-hidden="true">
                ✓
              </span>
              <span>{STRINGS.correct.fil}</span>
            </div>
          )}

          {!isCorrect && wrongAttempts > 0 && (
            <div className="animate-in fade-in slide-in-from-top-2 flex w-full flex-col items-start gap-3 duration-200">
              <div className="flex items-center gap-2.5 rounded-full border-[4px] border-[#991B1B] bg-gradient-to-b from-[#F87171] to-[#EF4444] px-7 py-3 text-lg font-black text-white shadow-[0_5px_0_#7F1D1D,0_8px_16px_rgba(0,0,0,0.4)] [text-shadow:0_2px_0_#7F1D1D] md:text-xl">
                <span className="text-xl md:text-2xl" aria-hidden="true">
                  !
                </span>
                <span>Not quite ... try again!</span>
              </div>

              <div className="w-full rounded-3xl border-[4px] border-[#56841D] bg-[#FFFDF7]/95 p-4 shadow-[0_6px_0_#243D08,0_12px_22px_rgba(0,0,0,0.35)] backdrop-blur-xs">
                <ScaffoldMessage
                  stage={stage}
                  target={task.correctOrder.join(" ")}
                  message={stage === 2 ? PIN_MESSAGE : undefined}
                  onReplay={replaySentence}
                  onConfirm={handleGuidedConfirm}
                  className="w-full text-left"
                />
              </div>
            </div>
          )}
        </div>
      </div>{" "}
      {/* This closes the Main Game Content div */}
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
                Quit Practice?
              </h2>
              <div className="bg-[#F6EBD7] rounded-2xl p-3.5 border-2 border-[#E4CFAF]">
                <p className="text-[#3A2718] font-bold text-sm md:text-base leading-snug">
                  Your progress in this round won't be saved.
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
                onClick={() => navigate("/home")}
                className="flex-1 py-3 px-4 rounded-2xl font-black text-white bg-orange-500 hover:bg-orange-600 border-2 border-orange-300 border-b-4 border-b-orange-700 active:border-b-2 active:translate-y-0.5 transition-all flex items-center justify-center leading-tight shadow-md cursor-pointer text-sm md:text-base"
              >
                Quit to Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SentencePracticePage;
