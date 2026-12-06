import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { AccuracyChip, ProgressPill } from "@/components/practice/PracticeHud";
import { GestureDemo } from "@/components/learning/GestureDemo";
import { ScaffoldMessage } from "@/components/learning/ScaffoldMessage";
import { NPCDialogue } from "@/components/game/NPCDialogue";
import { AudioPlayer } from "@/components/game/AudioPlayer";
import { LoadingState } from "@/components/common/LoadingState";
import { ErrorState } from "@/components/common/ErrorState";
import { BilingualText } from "@/components/common/BilingualText";
import { Badge } from "@/components/ui/badge";
import { useAudioElement, useSfx } from "@/hooks/useGameAudio";
import { useAnswerProgress } from "@/hooks/useAnswerProgress";
import { useFocusView } from "@/hooks/useFocusView";
import { FocusViewToggle } from "@/components/learning/FocusViewToggle";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import { STRINGS, bi, type Bi } from "@/lib/i18n";
import { fadedDistractorId, scaffoldStage } from "@/lib/scaffolding";
import api from "@/lib/api";
import { createRunId } from "@/lib/runId";
import { ArrowLeft, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import bgmAudioFile from "@/components/music/ig-bgmusic.mp3";
import type { DifficultyTier } from "@/types";

type SubLevel = "pagsama" | "pakinggan" | "kilalanin" | "rhyming";

interface SyllableSet {
  setId: number;
  subLevel: SubLevel;
  consonant?: string;
  vowel?: string;
  targetSyllable: string;
  options: { id: string; label: string }[];
  audioUrl: string;
  consonantAudioUrl?: string;
  vowelAudioUrl?: string;
  difficultyTier?: DifficultyTier;
}

const TIER_LABELS: Record<DifficultyTier, string> = {
  FOUNDATIONAL: "Foundational",
  STANDARD: "Standard",
  CHALLENGE: "Challenge",
};

interface SyllableStatus {
  currentSubLevel: SubLevel;
  currentSetId: number;
  subLevelProgress: Record<SubLevel, number>;
  moduleAccuracy: number;
  module2Unlocked: boolean;
  overallAccuracy?: number;
  isComplete?: boolean;
}

interface SyllableStatusResponse {
  currentSubLevel: SubLevel;
  currentSetId: number;
  subLevelProgress: Record<SubLevel, number>;
  module1Accuracy: number;
  module2Unlocked: boolean;
  overallAccuracy?: number;
  isComplete?: boolean;
  complete?: boolean;
}

const SUB_LEVELS: SubLevel[] = ["pagsama", "pakinggan", "kilalanin", "rhyming"];
// The backend serves five sets per sub-level.
const SETS_PER_SUB_LEVEL = 5;

const GESTURE_LABEL = bi(
  "Pindutin ang tamang pantig",
  "Tap the matching syllable",
);

const SUB_LEVEL_LABELS: Record<SubLevel, Bi> = {
  pagsama: bi("1. Pagsama ng Tunog", "1. Blending Sounds"),
  pakinggan: bi("2. Pakinggan", "2. Listen"),
  kilalanin: bi("3. Kilalanin", "3. Identify"),
  rhyming: bi("4. Tumalinghaga", "4. Rhyming"),
};

const NPC_LINES: Record<SubLevel, Bi> = {
  pagsama: bi(
    "Pakinggan at pagsamahin ang mga tunog! Alin ang resulta?",
    "Listen and blend the sounds! Which one is the result?",
  ),
  pakinggan: bi(
    "Pakinggan nang mabuti! Alin ang pantig na narinig mo?",
    "Listen carefully! Which syllable did you hear?",
  ),
  kilalanin: bi(
    "Kilalanin ang pantig na nagsisimula sa salitang ito!",
    "Identify the syllable that begins this word!",
  ),
  rhyming: bi(
    "Alin sa mga salitang ito ang magkatunog sa narinig?",
    "Which of these words rhymes with what you heard?",
  ),
};

const UI_TEXT = {
  consonant: bi("Katinig", "Consonant"),
  vowel: bi("Patinig", "Vowel"),
  result: bi("Ano ang resulta?", "What is the result?"),
  listenAgain: bi("Pindutin para marinig ulit", "Tap to hear it again"),
};

const CONFETTI_PIECES = [
  { left: "6%", delay: "0ms", duration: "4.2s", color: "#FACC15", shape: "ribbon" },
  { left: "14%", delay: "600ms", duration: "4.8s", color: "#8CC63F", shape: "circle" },
  { left: "23%", delay: "1200ms", duration: "4.0s", color: "#F97316", shape: "ribbon" },
  { left: "32%", delay: "300ms", duration: "5.1s", color: "#38BDF8", shape: "circle" },
  { left: "43%", delay: "900ms", duration: "4.5s", color: "#FACC15", shape: "ribbon" },
  { left: "55%", delay: "200ms", duration: "4.9s", color: "#A855F7", shape: "circle" },
  { left: "66%", delay: "1100ms", duration: "4.3s", color: "#8CC63F", shape: "ribbon" },
  { left: "76%", delay: "450ms", duration: "4.7s", color: "#F97316", shape: "circle" },
  { left: "85%", delay: "800ms", duration: "4.1s", color: "#38BDF8", shape: "ribbon" },
  { left: "93%", delay: "150ms", duration: "5.0s", color: "#FACC15", shape: "circle" },
] as const;

export const SyllableModulePage: React.FC = () => {
  const { user } = useAuth();
  const { stopAudio } = useAudio();
  const navigate = useNavigate();
  const { playWrong } = useSfx();

  const [status, setStatus] = useState<SyllableStatus | null>(null);
  const [currentSet, setCurrentSet] = useState<SyllableSet | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correctId, setCorrectId] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [moduleComplete, setModuleComplete] = useState(false);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(
    null,
  );
  const [celebrate, setCelebrate] = useState(0);

  const [runId] = useState(createRunId);

  const [initialSolvedKeys, setInitialSolvedKeys] = useState<string[]>([]);
  const [showQuitModal, setShowQuitModal] = useState(false);

  const hasLoadedInitialRef = useRef(false);

  useEffect(() => {
    if (status && !hasLoadedInitialRef.current) {
      const keys: string[] = [];

      SUB_LEVELS.forEach((level) => {
        const acc = status.subLevelProgress[level] || 0;
        if (acc >= 80) {
          for (let i = 1; i <= SETS_PER_SUB_LEVEL; i++) {
            keys.push(`${level}:${i}`);
          }
        } else if (level === status.currentSubLevel) {
          const setsDone = Math.floor((acc / 80) * SETS_PER_SUB_LEVEL);
          for (let i = 1; i <= setsDone; i++) {
            keys.push(`${level}:${i}`);
          }
        }
      });

      setInitialSolvedKeys(keys);
      hasLoadedInitialRef.current = true;
    }
  }, [status]);

  const answerProgress = useAnswerProgress(
    SUB_LEVELS.length * SETS_PER_SUB_LEVEL,
    initialSolvedKeys,
  );
  const { recordAnswer, reset: resetAnswerProgress } = answerProgress;

  const { focusView, toggleFocusView } = useFocusView();
  const [showGesture, setShowGesture] = useState(true);
  const finishGesture = useCallback(() => setShowGesture(false), []);

  const stage = scaffoldStage(attempts);
  const fadedId = currentSet
    ? fadedDistractorId(
        stage,
        currentSet.options,
        currentSet.targetSyllable.toLowerCase(),
      )
    : null;

  // --- BGM Volume Ducking Logic ---
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const bgmDuckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const defaultVolume = 0.3;
  const duckedVolume = 0.05;

  useEffect(() => {
    const audio = new Audio(bgmAudioFile);
    audio.loop = true;
    audio.volume = defaultVolume;
    bgmRef.current = audio;

    const startAudio = () => {
      const isBgmEnabled = localStorage.getItem("pamana_bgm") !== "false";
      if (isBgmEnabled && audio.paused) {
        audio.play()?.catch(() => console.log("Autoplay blocked by browser"));
      }
    };

    startAudio();

    const handleSettingsChange = () => {
      const isBgmEnabled = localStorage.getItem("pamana_bgm") !== "false";
      if (!isBgmEnabled) {
        audio.pause();
      } else {
        audio.play()?.catch(() => {});
      }
    };

    window.addEventListener("pamana_settings_changed", handleSettingsChange);

    const handleInteraction = () => {
      if (audio.paused) startAudio();
      document.removeEventListener("click", handleInteraction);
    };
    document.addEventListener("click", handleInteraction);

    return () => {
      audio.pause();
      document.removeEventListener("click", handleInteraction);
      window.removeEventListener(
        "pamana_settings_changed",
        handleSettingsChange,
      );
      if (bgmDuckTimerRef.current) clearTimeout(bgmDuckTimerRef.current);
    };
  }, []);

  const duckBGM = useCallback((durationMs = 2000) => {
    if (bgmRef.current) bgmRef.current.volume = duckedVolume;
    if (bgmDuckTimerRef.current) clearTimeout(bgmDuckTimerRef.current);
    bgmDuckTimerRef.current = setTimeout(() => {
      if (bgmRef.current) bgmRef.current.volume = defaultVolume;
    }, durationMs);
  }, []);

  useEffect(() => {
    if (currentSet) {
      duckBGM(4000);
    }
  }, [currentSet, currentSet?.setId, currentSet?.subLevel, duckBGM]);

  useEffect(() => {
    if (moduleComplete && bgmRef.current) {
      bgmRef.current.pause();
    }
  }, [moduleComplete]);
  // --------------------------------

  const { replay: replayVoice } = useAudioElement(currentSet?.audioUrl ?? null);

  useScrollToTop(`${currentSet?.subLevel ?? ""}-${currentSet?.setId ?? ""}`);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const fetchStatus = useCallback(async (): Promise<SyllableStatus> => {
    const res = await api.get<SyllableStatusResponse>("/syllables/status");
    const data = res.data;

    return {
      currentSubLevel: data.currentSubLevel,
      currentSetId: data.currentSetId,
      subLevelProgress: data.subLevelProgress,
      moduleAccuracy: data.module1Accuracy || 0,
      module2Unlocked: Boolean(data.module2Unlocked),
      overallAccuracy:
        (data.overallAccuracy !== undefined
          ? data.overallAccuracy
          : data.module1Accuracy) ?? 0,
      isComplete: Boolean(data.isComplete ?? data.complete),
    };
  }, []);

  const fetchSet = useCallback(
    async (subLevel: SubLevel, setId: number): Promise<SyllableSet> => {
      const res = await api.get<SyllableSet>(
        `/syllables/set?subLevel=${subLevel}&setId=${setId}`,
      );
      const set = res.data;
      if (!set?.targetSyllable || !Array.isArray(set.options)) {
        throw new Error("Malformed syllable set response");
      }
      return set;
    },
    [],
  );

  const init = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const s = await fetchStatus();
      setStatus(s);
      const set = await fetchSet(s.currentSubLevel, s.currentSetId);
      setCurrentSet(set);
      setShowGesture(true);
    } catch (err) {
      setLoadError(err);
    } finally {
      setIsLoading(false);
    }
  }, [fetchStatus, fetchSet]);

  useEffect(() => {
    if (user?.id) void init();
  }, [user?.id, init]);

  const advance = useCallback(
    async (subLevel: SubLevel, setId: number) => {
      setSelectedId(null);
      setCorrectId(null);
      setAttempts(0);
      setFeedback(null);
      try {
        const updatedStatus = await fetchStatus();
        setStatus(updatedStatus);
        const set = await fetchSet(subLevel, setId);
        setCurrentSet(set);
        setShowGesture(true);
      } catch {
        toast.error("Hindi ma-load ang susunod na gawain.");
      }
    },
    [fetchStatus, fetchSet],
  );

  const submitAnswer = useCallback(
    async (optionId: string, guided = false) => {
      if (!currentSet || (selectedId && !guided) || isSubmitting) return;

      duckBGM(2000);

      const targetId = currentSet.targetSyllable.toLowerCase();
      const isCorrect = guided || optionId.toLowerCase() === targetId;
      const newAttempts = attempts + 1;
      const attemptStage = scaffoldStage(newAttempts);

      setSelectedId(optionId);
      setFeedback(isCorrect ? "correct" : "incorrect");
      setAttempts(newAttempts);
      setCorrectId(isCorrect || attemptStage >= 3 ? targetId : null);

      if (isCorrect) {
        setCelebrate((count) => count + 1);
        replayVoice();
      } else {
        playWrong();
        if (attemptStage === 1) replayVoice();
      }

      const accuracy = isCorrect ? 100 : Math.max(0, 100 - newAttempts * 25);

      setIsSubmitting(true);
      let progress: { nextSetId?: number | null };
      try {
        const res = await api.post("/syllables/progress", {
          userId: user?.id,
          subLevel: currentSet.subLevel,
          setId: currentSet.setId,
          selectedAnswer: optionId,
          correct: isCorrect,
          accuracy,
          runId,
        });
        progress = res.data;
        recordAnswer(`${currentSet.subLevel}:${currentSet.setId}`, isCorrect);
      } catch {
        toast.error("Hindi naitala ang sagot", {
          description: "Pakitingnan ang koneksyon at subukan muli.",
        });
        setSelectedId(null);
        setCorrectId(null);
        setFeedback(null);
        setAttempts((a) => Math.max(0, a - 1));
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);

      if (!isCorrect) {
        setTimeout(() => {
          setSelectedId(null);
          setFeedback(null);
        }, 1200);
        return;
      }

      if (currentSet.subLevel === "rhyming" && !progress.nextSetId) {
        try {
          const updatedStatus = await fetchStatus();
          setStatus(updatedStatus);
          // eslint-disable-next-line no-empty
        } catch {}
        setTimeout(() => setModuleComplete(true), 1200);
      } else if (progress.nextSetId) {
        const nextSetId = progress.nextSetId;
        setTimeout(() => {
          void advance(currentSet.subLevel, nextSetId);
        }, 1500);
      } else {
        const currentIndex = SUB_LEVELS.indexOf(currentSet.subLevel);
        if (currentIndex < SUB_LEVELS.length - 1) {
          const nextSubLevel = SUB_LEVELS[currentIndex + 1];
          setTimeout(() => {
            void advance(nextSubLevel, 1);
          }, 1500);
        }
      }
    },
    [
      isSubmitting,
      currentSet,
      selectedId,
      attempts,
      user?.id,
      fetchStatus,
      advance,
      replayVoice,
      playWrong,
      duckBGM,
      runId,
      recordAnswer,
    ],
  );

  const handleSelect = useCallback(
    (optionId: string) => submitAnswer(optionId),
    [submitAnswer],
  );

  const handleGuidedConfirm = useCallback(() => {
    if (!currentSet) return;
    void submitAnswer(currentSet.targetSyllable.toLowerCase(), true);
  }, [currentSet, submitAnswer]);

  const handleResetModule = useCallback(async () => {
    setIsLoading(true);
    try {
      await api.delete(`/modules/reset/${user?.id}/1`);
      setModuleComplete(false);
      setSelectedId(null);
      setCorrectId(null);
      setFeedback(null);
      setAttempts(0);
      resetAnswerProgress();
      await init();
      if (bgmRef.current) {
        bgmRef.current.play()?.catch(() => {});
      }
    } catch {
      toast.error("Hindi na-reset ang module");
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, init, resetAnswerProgress]);

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center">
        <LoadingState message="Loading..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center">
        <ErrorState
          description="Hindi ma-load ang aralin ngayon. Pakisubukan muli."
          onRetry={() => void init()}
        />
      </div>
    );
  }

  if (moduleComplete) {
    const accuracy = Math.round(status?.overallAccuracy ?? 0);
    const hasPassed = Boolean(
      status?.module2Unlocked || accuracy >= 80 || status?.isComplete,
    );

    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#D9F99D] p-4 sm:p-6">
        {/* Celebration Confetti Shower & Sparkles when passed */}
        {hasPassed && (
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
        )}

        {/* Wider & Bigger Card */}
        <div className="relative z-10 w-full max-w-5xl rounded-[2.5rem] border-[5px] border-[#56841D] bg-[#FFFDF7] p-6 shadow-[0_10px_0_#243D08,0_22px_40px_rgba(0,0,0,0.3)] sm:p-10">
          {/* Two-column layout on desktop */}
          <div className="grid grid-cols-1 items-center gap-8 sm:grid-cols-[1fr_1.2fr] lg:gap-12">
            {/* ── Left Column: Character & "Magaling, Apo!" Phrase ── */}
            <div className="flex flex-col items-center justify-center gap-4">
              <div
                className={cn(
                  "relative rounded-full border-[3px] border-[#56841D] bg-gradient-to-b from-[#FEF9C3] to-[#FDE047] px-7 py-2.5 shadow-[0_4px_0_#243D08]",
                  hasPassed && "celebration-pop",
                )}
              >
                <span className="text-xl font-black tracking-wide text-[#1B4325] sm:text-2xl">
                  {hasPassed ? "Magaling, Apo!" : "Kaya mo 'yan, Apo!"}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#56841D] bg-[#FDE047]"
                />
              </div>

              <div className="relative flex items-center justify-center">
                {hasPassed && (
                  <div
                    data-decorative
                    aria-hidden="true"
                    className="celebration-pulse absolute h-56 w-56 rounded-full bg-[#FEF08A]/85 blur-xl sm:h-64 sm:w-64 lg:h-72 lg:w-72"
                  />
                )}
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

            {/* ── Right Column: Content ─────────────────────────── */}
            <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
              <h1 className="mt-4 mb-3 text-3xl font-black text-[#1B4325] sm:mt-6 sm:text-4xl">
                {hasPassed ? "🎉 Module 1 Completed!" : "Try Again Module 1!"}
              </h1>

              <p className="mb-6 max-w-lg text-base font-medium text-[#4E7A16] sm:text-lg">
                {hasPassed
                  ? "Great job! You unlocked the next lesson in the Pamana Trail."
                  : "Your score did not reach 80%. You can try again to unlock the next lesson, or continue along the Pamana Trail."}
              </p>

              {/* Score Box */}
              <div
                className={cn(
                  "mb-8 w-full rounded-3xl border-[3px] p-6 text-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.05)]",
                  hasPassed
                    ? "border-[#8CC63F] bg-gradient-to-b from-[#F9FDE8] to-[#EEF7D4]"
                    : "border-[#A3DF46] bg-[#F4F9E4]",
                )}
              >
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
                  {hasPassed
                    ? "🎊 Hurray! You did an amazing job!"
                    : "🌟 Keep practicing to improve!"}
                </p>
              </div>

              {/* Buttons */}
              <div className="flex w-full flex-col gap-4">
                <button
                  onClick={() => void handleResetModule()}
                  disabled={isLoading}
                  className="group relative flex w-full flex-col items-center justify-center rounded-2xl border-[3px] border-[#C2410C] bg-[#F97316] px-6 py-4 text-white shadow-[0_6px_0_#9A3412] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] hover:shadow-[0_8px_0_#9A3412] active:translate-y-1 active:shadow-none disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-[0_6px_0_#9A3412]"
                >
                  <span className="text-xl font-black uppercase tracking-wide">
                    {isLoading ? "Loading..." : "Try Again"}
                  </span>
                </button>

                <button
                  onClick={() => navigate("/trail")}
                  className="group relative flex w-full flex-col items-center justify-center rounded-2xl border-[3px] border-[#56841D] bg-white px-6 py-4 text-[#4E7A16] shadow-[0_6px_0_#56841D] transition-all hover:-translate-y-0.5 hover:bg-[#F4F9E4] hover:shadow-[0_8px_0_#56841D] active:translate-y-1 active:shadow-none"
                >
                  <span className="text-xl font-black uppercase tracking-wide">
                    Go to Pamana Trail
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

  if (!currentSet || !status) return null;

  return (
    <div
      className="relative h-screen w-full bg-cover bg-center flex flex-col font-sans overflow-hidden"
      style={{ backgroundImage: "url('/images/module-bg/m-Farm.jpg')" }}
    >
      <div
        data-decorative
        className="absolute inset-0 bg-black/15 z-0 pointer-events-none"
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

        {/* Center: Title Image (decorative in Focus View) */}
        <div
          data-decorative
          className="absolute top-0 left-1/2 -translate-x-1/2 z-10 w-full flex justify-center pointer-events-none pt-2 md:pt-4"
        >
          <img
            src="/images/moduletitles/C_m1.png"
            alt="Module 1"
            className="w-[240px] sm:w-[300px] md:w-[400px] lg:w-[500px] object-contain drop-shadow-2xl"
          />
        </div>

        <div className="relative z-30 flex flex-col items-end gap-2 md:flex-row md:items-center md:gap-3">
          <ProgressPill
            value={moduleComplete ? 100 : answerProgress.progress}
            label={
              moduleComplete
                ? "100%"
                : `${answerProgress.correctItems}/${SUB_LEVELS.length * SETS_PER_SUB_LEVEL}`
            }
          />
          <AccuracyChip
            accuracy={
              answerProgress.correctItems === 0
                ? null
                : (status?.moduleAccuracy ?? null)
            }
          />
          {currentSet.difficultyTier && (
            <Badge
              variant="outline"
              className="fixed bottom-6 right-6 z-50 rounded-full border-4 border-[#93C5FD] bg-[#2563EB]/95 px-4 py-1.5 shadow-[0_4px_0_#1E3A8A] backdrop-blur-md md:px-6 md:py-2 text-white font-heading text-sm font-black uppercase tracking-wider drop-shadow-md md:text-base hover:bg-[#2563EB]/95"
            >
              {TIER_LABELS[currentSet.difficultyTier]}
            </Badge>
          )}
        </div>
      </div>

      {/* Sub-level Steps (decorative; the progress pill above stays visible) */}
      <div
        data-decorative
        className="relative z-20 flex justify-center flex-wrap gap-2 md:gap-4 mt-2 md:mt-4 px-4"
      >
        {SUB_LEVELS.map((sl) => {
          const progress = status.subLevelProgress[sl] ?? 0;
          const label = SUB_LEVEL_LABELS[sl].fil.split(". ")[1];
          const isCurrent = status.currentSubLevel === sl;
          const isDone = progress >= 100;

          return (
            <div
              key={sl}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "px-5 py-2 md:px-7 md:py-2.5 rounded-full font-bold text-sm md:text-base border-b-4 shadow-md whitespace-nowrap transition-all",
                isCurrent
                  ? "bg-amber-400 border-amber-500 text-amber-950 scale-105"
                  : isDone
                    ? "bg-green-500 border-green-600 text-white"
                    : "bg-gray-200 border-gray-300 text-gray-600",
              )}
            >
              {progress > 0 ? `${label} - ${progress}%` : label}
            </div>
          );
        })}
      </div>

      {/* Main Game Content */}
      <div className="flex-1 relative flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-4 pb-4 mt-2 md:mt-3 z-10 gap-3 md:gap-5">
        {/* NPC Dialogue */}
        <div className="w-full flex justify-center z-30 mb-6 md:mb-8">
          <NPCDialogue
            npc="lolo"
            line={NPC_LINES[currentSet.subLevel].fil}
            lineEn={NPC_LINES[currentSet.subLevel].en}
            audioUrl={`/static/assets/audio/npc/lolo_mod2_${currentSet.subLevel}.mp3`}
            celebrate={celebrate}
            resetKey={`${currentSet.subLevel}-${currentSet.setId}`}
            moduleNumber={1}
          />
        </div>

        {/* Equation Board (Border only on bottom) */}
        <div
          className="relative w-full max-w-2xl bg-cover bg-center bg-no-repeat rounded-3xl p-6 shadow-2xl flex flex-col items-center min-h-[160px] justify-center border-b-[8px] border-[#C2410C]"
          style={{ backgroundImage: "url('/images/module-bg/m1_w.png')" }}
        >
          <div className="relative z-10 w-full flex items-center justify-center">
            {currentSet.subLevel === "pagsama" ? (
              <div className="flex flex-wrap flex-row items-center justify-center gap-4 sm:gap-8">
                <div className="flex flex-col items-center gap-1">
                  <div onClickCapture={() => duckBGM(2000)}>
                    <AudioPlayer
                      audioUrl={currentSet.consonantAudioUrl ?? ""}
                      fallbackText={currentSet.consonant}
                      size="md"
                      label=""
                      labelEn=""
                    />
                  </div>
                  <span className="font-black text-3xl md:text-4xl text-white drop-shadow-md">
                    {currentSet.consonant}
                  </span>
                  <span className="text-xs text-white/90 font-bold drop-shadow-sm">
                    {UI_TEXT.consonant.fil}
                  </span>
                </div>
                <span className="text-4xl font-black text-white/50">+</span>
                <div className="flex flex-col items-center gap-1">
                  <div onClickCapture={() => duckBGM(2000)}>
                    <AudioPlayer
                      audioUrl={currentSet.vowelAudioUrl ?? ""}
                      fallbackText={currentSet.vowel}
                      size="md"
                      label=""
                      labelEn=""
                    />
                  </div>
                  <span className="font-black text-3xl md:text-4xl text-white drop-shadow-md">
                    {currentSet.vowel}
                  </span>
                  <span className="text-xs text-white/90 font-bold drop-shadow-sm">
                    {UI_TEXT.vowel.fil}
                  </span>
                </div>
                <span className="text-4xl font-black text-white/50">=</span>
                <div className="flex flex-col items-center gap-1">
                  <div className="w-16 h-16 border-4 border-dashed border-white/60 rounded-xl flex items-center justify-center bg-black/10 shadow-inner">
                    <span className="text-4xl font-black text-white/60">?</span>
                  </div>
                  <span className="text-xs text-white/90 font-bold drop-shadow-sm mt-1">
                    {UI_TEXT.result.fil}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div onClickCapture={() => duckBGM(2000)}>
                  <AudioPlayer
                    audioUrl={currentSet.audioUrl}
                    fallbackText={currentSet.targetSyllable}
                    size="lg"
                    label=""
                    labelEn=""
                  />
                </div>
                <BilingualText
                  as="p"
                  fil={UI_TEXT.listenAgain.fil}
                  en={UI_TEXT.listenAgain.en}
                  className="text-center"
                  filClassName="text-sm font-black text-white drop-shadow-md"
                  enClassName="text-xs text-white/80 font-bold"
                />
              </div>
            )}
          </div>
        </div>

        {/* Options / Choices */}
        <div className="relative w-full max-w-2xl px-4 md:px-0 mt-2">
          {showGesture && (
            <GestureDemo label={GESTURE_LABEL} onComplete={finishGesture} />
          )}
          <div className="grid grid-cols-4 gap-3 md:gap-6 w-full">
            {currentSet.options.map((opt) => {
              const isSelected = selectedId === opt.id;
              const isCorrect = correctId === opt.id;
              const isWrong = isSelected && !isCorrect;
              const isFaded = fadedId === opt.id;

              let bgImg = "/images/Y_button.png";
              if (isCorrect) bgImg = "/images/G_button.png";
              else if (isWrong) bgImg = "/images/R_button.png";

              return (
                <button
                  key={opt.id}
                  aria-label={isFaded ? `${opt.label} (tinanggal)` : opt.label}
                  onClick={() => handleSelect(opt.id)}
                  disabled={
                    showGesture ||
                    isSubmitting ||
                    isFaded ||
                    (!!selectedId && !isWrong)
                  }
                  className={cn(
                    "relative aspect-square flex items-center justify-center bg-contain bg-center bg-no-repeat transition-transform hover:scale-105 active:scale-95 disabled:hover:scale-100 outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded-[20%] overflow-hidden drop-shadow-md",
                    isFaded && "opacity-25 grayscale",
                  )}
                  style={{ backgroundImage: `url(${bgImg})` }}
                >
                  <span
                    className="text-3xl md:text-5xl font-black text-white mt-1 md:mt-2 drop-shadow-[0_4px_2px_rgba(0,0,0,0.4)]"
                    style={{
                      WebkitTextStroke: "2px #2A1B10",
                      paintOrder: "stroke fill",
                    }}
                  >
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback Area: stage-based guidance instead of a generic retry */}
        <div className="fixed left-4 bottom-10 z-50 flex w-fit max-w-[92vw] flex-col items-start gap-3 md:left-8 md:bottom-16 md:max-w-[600px]">
          {feedback === "correct" && (
            <div className="animate-bounce flex items-center gap-2.5 rounded-full border-[4px] border-[#4E7A16] bg-gradient-to-b from-[#A3DF46] to-[#7CB82F] px-7 py-3 text-lg font-black text-white shadow-[0_5px_0_#243D08,0_8px_16px_rgba(0,0,0,0.4)] [text-shadow:0_2px_0_#204D2B] md:text-xl">
              <span className="text-xl md:text-2xl" aria-hidden="true">
                ✓
              </span>
              <span>{STRINGS.correct.fil}</span>
            </div>
          )}

          {feedback !== "correct" && stage > 0 && (
            <div className="animate-in fade-in slide-in-from-top-2 flex w-full flex-col items-start gap-3 duration-200">
              <div className="flex items-center gap-2.5 rounded-full border-[4px] border-[#991B1B] bg-gradient-to-b from-[#F87171] to-[#EF4444] px-7 py-3 text-lg font-black text-white shadow-[0_5px_0_#7F1D1D,0_8px_16px_rgba(0,0,0,0.4)] [text-shadow:0_2px_0_#7F1D1D] md:text-xl">
                <span>Not quite ... try again!</span>
              </div>

              <div className="w-full rounded-3xl border-[4px] border-[#56841D] bg-[#FFFDF7]/95 p-4 shadow-[0_6px_0_#243D08,0_12px_22px_rgba(0,0,0,0.35)] backdrop-blur-xs">
                                <ScaffoldMessage
                  stage={stage}
                  target={currentSet.targetSyllable.toUpperCase()}
                  parts={
                    currentSet.subLevel === "pagsama"
                      ? [
                          currentSet.consonant ?? "",
                          currentSet.vowel ?? "",
                        ].filter(Boolean)
                      : []
                  }
                  onReplay={replayVoice}
                  onConfirm={handleGuidedConfirm}
                  className="w-full text-left"
                />
              </div>
            </div>
          )}
        </div> {/* This closes the Feedback Area */}
      </div> {/* This closes the flex-1 Main Content wrapper */}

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
                onClick={() => {
                  setShowQuitModal(false);
                  navigate("/trail");
                }}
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

export default SyllableModulePage;