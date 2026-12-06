import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import {
  AccuracyChip,
  PracticeModeBadge,
  PracticeStepRail,
  ProgressPill,
} from "@/components/practice/PracticeHud";
import { GestureDemo } from "@/components/learning/GestureDemo";
import { ScaffoldMessage } from "@/components/learning/ScaffoldMessage";
import { NPCDialogue } from "@/components/game/NPCDialogue";
import { AudioPlayer } from "@/components/game/AudioPlayer";
import { LoadingState } from "@/components/common/LoadingState";
import { ErrorState } from "@/components/common/ErrorState";
import { BilingualText } from "@/components/common/BilingualText";
import { useAudioElement, useSfx } from "@/hooks/useGameAudio";
import { usePracticeAnswerProgress } from "@/hooks/usePracticeAnswerProgress";
import { useFocusView } from "@/hooks/useFocusView";
import { FocusViewToggle } from "@/components/learning/FocusViewToggle";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import { bi } from "@/lib/i18n";
import { fadedDistractorId, scaffoldStage } from "@/lib/scaffolding";
import api from "@/lib/api";
import type { ModuleProgress } from "@/types";
import { ArrowLeft, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import bgmAudioFile from "@/components/music/ig-bgmusic.mp3";

interface VocabWord {
  wordId: string;
  word: string;
  domain: string;
  audioUrl: string;
  imageUrl: string;
  ordinal?: number;
}

interface VocabularyItemDto {
  wordId?: string;
  id?: string;
  word: string;
  domain: string;
  audioUrl: string;
  imageUrl: string;
  ordinal?: number;
}

interface MatchOptionDto {
  wordId?: string;
  id?: string;
  word?: string;
  label?: string;
  imageUrl?: string;
}

const NPC_LINE = bi(
  "Kilalanin! Alin ang larawan ng narinig na salita?",
  "Identify! Which picture shows the word you heard?",
);
const NPC_AUDIO = "/static/assets/audio/npc/lolo_mod3_kilalanin.mp3";
const GESTURE_LABEL = bi(
  "Pindutin ang larawan ng narinig na salita",
  "Tap the picture of the word you heard",
);
const ROUND_TOTAL = 5;
const STEP_LABELS: Record<string, string> = {
  pakinggan: "1. Pakinggan",
  kilalanin: "2. Kilalanin",
  basahin: "3. Basahin",
  gamitin: "4. Gamitin",
};

const DOMAIN_LABELS: Record<string, string> = {
  self_body: "Bahagi ng Katawan",
  family_home: "Pamilya at Tahanan",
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

const pickRoundWords = (words: VocabWord[]): VocabWord[] => {
  const sorted = [...words].sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0));
  return sorted.slice(0, ROUND_TOTAL);
};

export const ImagePracticePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { stopAudio } = useAudio();
  const { playWrong } = useSfx();

  const [roundWords, setRoundWords] = useState<VocabWord[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const [currentWord, setCurrentWord] = useState<VocabWord | null>(null);
  const [options, setOptions] = useState<
    { id: string; label: string; imageUrl?: string }[]
  >([]);
  const [correctId, setCorrectId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [celebrate, setCelebrate] = useState(0);

  const [attempts, setAttempts] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [showQuitModal, setShowQuitModal] = useState(false);

  // NPC Audio Flow
  const [npcIntroDone, setNpcIntroDone] = useState(false);
  const hasPlayedNpcRef = useRef(false);

  const totalRounds = roundWords.length || ROUND_TOTAL;
  const answerProgress = usePracticeAnswerProgress(totalRounds, {
    itemType: "vocabulary_word",
    moduleNumber: 2,
  });
  const { recordAnswer, reset: resetAnswerProgress } = answerProgress;

  const { focusView, toggleFocusView } = useFocusView();
  const [showGesture, setShowGesture] = useState(true);
  const finishGesture = useCallback(() => setShowGesture(false), []);

  useScrollToTop(String(roundIndex));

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
      if (!isBgmEnabled) audio.pause();
      else audio.play()?.catch(() => {});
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
    if (currentWord) duckBGM(4000);
  }, [currentWord, currentWord?.wordId, duckBGM]);

  useEffect(() => {
    if (isComplete && bgmRef.current) bgmRef.current.pause();
  }, [isComplete]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);
  // --------------------------------

  const { replay: playTarget } = useAudioElement(currentWord?.audioUrl ?? null);

  // Route guard: Module 3 must be complete first.
  const checkPrerequisite = useCallback(async () => {
    if (!user?.id) return { allowed: false };
    const res = await api.get(`/modules/progress/${user.id}`);
    const mod = (res.data as ModuleProgress[]).find(
      (p) => p.moduleNumber === 3,
    );
    return { allowed: Boolean(mod?.isComplete) };
  }, [user?.id]);

  const loadVocabulary = useCallback(async () => {
    const res = await api.get("/vocabulary/all");
    if (!Array.isArray(res.data))
      throw new Error("Malformed vocabulary response");
    return (res.data as VocabularyItemDto[]).map((item) => ({
      wordId: String(item.wordId ?? item.id),
      word: item.word,
      domain: item.domain,
      audioUrl: item.audioUrl,
      imageUrl: item.imageUrl,
      ordinal: item.ordinal,
    }));
  }, []);

  const init = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const guard = await checkPrerequisite();
      if (!guard.allowed) {
        navigate("/trail", { replace: true });
        return;
      }
      const vocab = await loadVocabulary();
      const picked = pickRoundWords(vocab);
      setRoundWords(picked);
      if (picked.length > 0) {
        setCurrentWord(picked[0]);
        setRoundIndex(0);
        setShowGesture(true);
      }
    } catch (err) {
      setLoadError(err);
    } finally {
      setIsLoading(false);
    }
  }, [checkPrerequisite, loadVocabulary, navigate]);

  useEffect(() => {
    void init();
  }, [init]);

  // Load options when current word changes
  const loadOptions = useCallback(async () => {
    if (!currentWord) return;
    try {
      const res = await api.get(
        `/vocabulary/match/${currentWord.wordId}?step=kilalanin`,
      );
      const opts = res.data?.options as MatchOptionDto[] | undefined;
      if (Array.isArray(opts)) {
        setOptions(
          opts.map((o) => ({
            id: String(o.wordId ?? o.id),
            label: o.word ?? o.label ?? "",
            imageUrl: o.imageUrl,
          })),
        );
        setCorrectId(
          String(
            res.data?.correctId ?? res.data?.targetWordId ?? currentWord.wordId,
          ),
        );
      }
    } catch {
      toast.error("Hindi ma-load ang mga opsyon.");
    }
  }, [currentWord]);

  useEffect(() => {
    if (currentWord) {
      setSelectedId(null);
      setCorrectId(null);
      setFeedback(null);
      setOptions([]);
      setAttempts(0);
      void loadOptions();
    }
  }, [currentWord, loadOptions]);

  // Questions 2-5: play the target word automatically
  useEffect(() => {
    if (roundIndex === 0 || !currentWord) return;
    const timer = setTimeout(() => playTarget(), 300);
    return () => clearTimeout(timer);
  }, [roundIndex, currentWord, playTarget]);

  const handleNpcAudioEnd = useCallback(() => {
    if (hasPlayedNpcRef.current) return;
    hasPlayedNpcRef.current = true;
    setNpcIntroDone(true);
    playTarget();
  }, [playTarget]);

  useEffect(() => {
    if (roundIndex === 0) {
      setNpcIntroDone(false);
      hasPlayedNpcRef.current = false;
    }
  }, [roundIndex]);

  const advance = useCallback(() => {
    if (roundIndex < roundWords.length - 1) {
      const nextIdx = roundIndex + 1;
      setRoundIndex(nextIdx);
      setCurrentWord(roundWords[nextIdx]);
      setShowGesture(true);
    } else {
      setIsComplete(true);
    }
  }, [roundIndex, roundWords]);

  const submitAnswer = useCallback(
    async (optionId: string, guided = false) => {
      if (!currentWord || !correctId || (selectedId && !guided) || isSubmitting)
        return;

      duckBGM(2000);
      // Guided confirmation after stage 3 counts as a solved item; the wrong
      // attempts that led there are already in the answer log.
      const isCorrect = guided || optionId === correctId;
      const newAttempts = isCorrect ? attempts : attempts + 1;
      const attemptStage = scaffoldStage(newAttempts);
      recordAnswer(currentWord.wordId, isCorrect, "kilalanin");

      setSelectedId(optionId);
      setFeedback(isCorrect ? "correct" : "incorrect");

      if (isCorrect) {
        setCelebrate((c) => c + 1);
        playTarget();
      } else {
        setAttempts(newAttempts);
        playWrong();
        // Stage 1 replays the target word alongside the encouragement.
        if (attemptStage === 1) playTarget();
      }

      setIsSubmitting(true);
      setTimeout(() => {
        setIsSubmitting(false);
        if (isCorrect) {
          setTimeout(advance, 1200);
        } else {
          setTimeout(() => {
            setSelectedId(null);
            setFeedback(null);
          }, 1200);
        }
      }, 500);
    },
    [
      currentWord,
      correctId,
      selectedId,
      isSubmitting,
      attempts,
      advance,
      playTarget,
      playWrong,
      duckBGM,
      recordAnswer,
    ],
  );

  const handleSelect = useCallback(
    (optionId: string) => submitAnswer(optionId),
    [submitAnswer],
  );

  const handleGuidedConfirm = useCallback(() => {
    if (correctId) void submitAnswer(correctId, true);
  }, [correctId, submitAnswer]);

  const handlePlayAgain = useCallback(() => {
    const picked = pickRoundWords(roundWords);
    setRoundWords(picked);
    setRoundIndex(0);
    setCurrentWord(picked[0] ?? null);
    setSelectedId(null);
    setFeedback(null);
    setAttempts(0);
    setShowGesture(true);
    resetAnswerProgress();
    setIsComplete(false);
    if (bgmRef.current) bgmRef.current.play()?.catch(() => {});
  }, [roundWords, resetAnswerProgress]);

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center">
        <LoadingState message="Preparing practice..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center">
        <ErrorState
          description="Hindi ma-load ang pagsasanay. Pakisubukan muli."
          onRetry={() => void init()}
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
                You completed all {totalRounds} picture-matching questions.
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

  if (!currentWord) return null;

  const domainLabel = DOMAIN_LABELS[currentWord.domain] ?? currentWord.domain;

  const steps = ["pakinggan", "kilalanin", "basahin", "gamitin"];
  const currentStepIndex = 1;

  const stage = scaffoldStage(attempts);
  const fadedId = fadedDistractorId(stage, options, correctId);

  return (
    <div
      className="relative h-screen w-full bg-cover bg-center flex flex-col font-sans overflow-hidden"
      style={{ backgroundImage: "url('/images/module-bg/m-Kitchen.jpg')" }}
    >
      <div
        data-decorative
        className="absolute inset-0 bg-black/10 z-0 pointer-events-none"
      />

      {/* Top Bar: title centred, controls left, HUD upper right. */}
      <div className="relative w-full z-20 flex justify-between items-start p-4 md:p-6 min-h-[100px] md:min-h-[140px]">
        <div className="flex flex-col items-start gap-3 z-30">
          <button
            onClick={() => setShowQuitModal(true)} // <-- CHANGE THIS LINE
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-black px-4 py-2 rounded-full border-b-4 border-orange-700 active:border-b-0 active:translate-y-1 transition-all shadow-lg"
          >
            <ArrowLeft className="w-5 h-5 stroke-[3]" />
            Home
          </button>
          <FocusViewToggle enabled={focusView} onToggle={toggleFocusView} />
        </div>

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
            className="text-2xl md:text-4xl lg:text-5xl font-black text-center tracking-wide mt-1 md:mt-2"
            style={{
              color: "#FFD700",
              WebkitTextStroke: "3px black",
              paintOrder: "stroke fill",
              textShadow: "0 4px 4px rgba(0,0,0,0.4)",
            }}
          >
            Pagtutugma ng Larawan
          </h1>
        </div>

        <div className="relative z-30 flex flex-col items-end gap-2 md:flex-row md:items-center md:gap-3">
          <ProgressPill
            value={answerProgress.progress}
            label={`${answerProgress.correctItems}/${totalRounds}`}
          />
          <AccuracyChip accuracy={answerProgress.accuracy} />
          <PracticeModeBadge />
        </div>
      </div>

      {/* Sub-level Steps are decorative in Focus View; the HUD stays visible. */}
      <div data-decorative>
        <PracticeStepRail
          className="mt-1 md:mt-2"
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
      <div className="flex-1 relative flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-4 pb-3 mt-1 md:mt-2 z-10 gap-2 md:gap-3">
        {/* NPC Dialogue */}
        <div className="w-full flex justify-center z-30 mb-4 md:mb-6">
          <NPCDialogue
            npc="lolo"
            line={NPC_LINE.fil}
            lineEn={NPC_LINE.en}
            audioUrl={NPC_AUDIO}
            autoPlay={roundIndex === 0 && !npcIntroDone}
            onAudioEnd={handleNpcAudioEnd}
            celebrate={celebrate}
            resetKey={roundIndex}
            moduleNumber={3}
          />
        </div>

        {/* Equation Board */}
        <div
          className="relative w-full max-w-2xl bg-cover bg-center bg-no-repeat rounded-3xl p-6 shadow-2xl flex flex-col items-center justify-center border-b-[8px] border-[#5c2e16] h-[200px] md:h-[220px]"
          style={{ backgroundImage: "url('/images/module-bg/m3_w.png')" }}
        >
          <div className="relative z-10 w-full flex items-center justify-center h-full">
            {/* Domain Badge */}
            <div className="absolute -top-2 -left-2 md:-top-4 md:-left-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full border-2 border-[#a4cba9] shadow-md z-20">
              <span className="text-xs font-bold text-[#2d5e3e] uppercase tracking-wide">
                {domainLabel}
              </span>
            </div>

            {/* Content Container */}
            <div className="flex flex-col items-center justify-center gap-3 w-full h-full pt-1">
              <div onClickCapture={() => duckBGM(2000)}>
                <AudioPlayer
                  key={currentWord.wordId}
                  audioUrl={currentWord.audioUrl}
                  autoPlay={false}
                  fallbackText={currentWord.word}
                  size="lg"
                  label=""
                  labelEn=""
                />
              </div>
              <BilingualText
                as="p"
                fil="Pakinggan muli"
                en="Tap to hear it again"
                className="text-center"
                filClassName="text-lg md:text-xl font-black text-white [-webkit-text-stroke:3px_black] [paint-order:stroke_fill]"
                enClassName="text-base md:text-lg font-black text-white [-webkit-text-stroke:2px_black] [paint-order:stroke_fill]"
              />
            </div>
          </div>
        </div>

        {/* Options / Choices */}
        <div className="relative w-full max-w-2xl px-4 md:px-0 mt-2">
          {showGesture && (
            <GestureDemo label={GESTURE_LABEL} onComplete={finishGesture} />
          )}
          <div className="grid grid-cols-4 gap-3 md:gap-6 w-full">
            {options.map((opt) => {
              const isSelected = selectedId === opt.id;
              const isActuallyCorrect = correctId === opt.id;
              const isFaded = fadedId === opt.id;

              const showGreen = isSelected && isActuallyCorrect;
              // Stage 3 reveals the correct answer for comparison.
              const showHintGreen = stage >= 3 && isActuallyCorrect;
              const isWrong = isSelected && !isActuallyCorrect;

              let bgImg = "/images/Y_button.png";
              if (showGreen || showHintGreen) bgImg = "/images/G_button.png";
              else if (isWrong) bgImg = "/images/R_button.png";

              return (
                <button
                  key={opt.id}
                  aria-label={isFaded ? `${opt.label} (tinanggal)` : opt.label}
                  onClick={() => void handleSelect(opt.id)}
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
                  {/* Image for the option */}
                  {opt.imageUrl ? (
                    <div className="w-full h-full flex items-center justify-center p-2 md:p-3">
                      <img
                        src={opt.imageUrl}
                        alt={opt.label || "Option"}
                        className="w-full h-full object-cover rounded-[15%] drop-shadow-md"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          const fallback = e.currentTarget
                            .nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = "block";
                        }}
                      />
                      <span
                        className="hidden absolute text-2xl md:text-4xl font-black text-white drop-shadow-[0_4px_2px_rgba(0,0,0,0.4)] text-center leading-tight px-2"
                        style={{
                          WebkitTextStroke: "2px #2A1B10",
                          paintOrder: "stroke fill",
                        }}
                      >
                        {opt.label}
                      </span>
                    </div>
                  ) : (
                    <span
                      className="text-2xl md:text-4xl font-black text-white mt-1 md:mt-2 drop-shadow-[0_4px_2px_rgba(0,0,0,0.4)] text-center leading-tight px-2"
                      style={{
                        WebkitTextStroke: "2px #2A1B10",
                        paintOrder: "stroke fill",
                      }}
                    >
                      {opt.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback Area: large notification pill above stage-based guidance */}
        <div className="fixed left-4 bottom-10 z-50 flex w-fit max-w-[92vw] flex-col items-start gap-3 md:left-8 md:bottom-16 md:max-w-[600px]">
          {feedback === "correct" && (
            <div className="animate-bounce flex items-center gap-2.5 rounded-full border-[4px] border-[#4E7A16] bg-gradient-to-b from-[#A3DF46] to-[#7CB82F] px-7 py-3 text-lg font-black text-white shadow-[0_5px_0_#243D08,0_8px_16px_rgba(0,0,0,0.4)] [text-shadow:0_2px_0_#204D2B] md:text-xl">
              <span className="text-xl md:text-2xl" aria-hidden="true">
                ✓
              </span>
              <span>Tama! Magaling!</span>
            </div>
          )}

          {feedback !== "correct" && stage > 0 && (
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
                  target={currentWord.word.toUpperCase()}
                  onReplay={playTarget}
                  onConfirm={handleGuidedConfirm}
                  className="w-full text-left"
                />
              </div>
            </div>
          )}
        </div>
      </div>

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
                onClick={() => {
                  setShowQuitModal(false);
                  navigate("/home");
                }}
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

export default ImagePracticePage;
