import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import {
  AccuracyChip,
  PracticeStepRail,
  ProgressPill,
} from "@/components/practice/PracticeHud";
import { GestureDemo } from "@/components/learning/GestureDemo";
import { ScaffoldMessage } from "@/components/learning/ScaffoldMessage";
import { NPCDialogue } from "@/components/game/NPCDialogue";
import { AudioPlayer } from "@/components/game/AudioPlayer";
import { LoadingState } from "@/components/common/LoadingState";
import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { BilingualText } from "@/components/common/BilingualText";
import { useAudioElement, useSfx } from "@/hooks/useGameAudio";
import { useAnswerProgress } from "@/hooks/useAnswerProgress";
import { useFocusView } from "@/hooks/useFocusView";
import { FocusViewToggle } from "@/components/learning/FocusViewToggle";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import { bi, type Bi } from "@/lib/i18n";
import { fadedDistractorId, scaffoldStage } from "@/lib/scaffolding";
import api from "@/lib/api";
import { createRunId } from "@/lib/runId";
import type { DifficultyTier, ModuleProgress } from "@/types";
import { cn } from "@/lib/utils";
import bgmAudioFile from "@/components/music/ig-bgmusic.mp3";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";

type SpiralStep = "pakinggan" | "kilalanin" | "basahin" | "gamitin";

const TIER_LABELS: Record<DifficultyTier, string> = {
  FOUNDATIONAL: "Foundational",
  STANDARD: "Standard",
  CHALLENGE: "Challenge",
};

interface VocabWord {
  wordId: string;
  word: string;
  audioUrl: string;
  imageUrl: string;
  domain: string;
}

interface MatchOption {
  id: string;
  label?: string;
  imageUrl?: string;
}

interface Props {
  moduleNumber: 2 | 3;
  domain?: "self_body" | "family_home";
}

const GESTURE_LABEL = bi("Pindutin ang tamang sagot", "Tap the correct answer");

const GESTURE_LISTEN_LABEL = bi(
  "Pakinggan, tap ang Susunod",
  "Listen, then tap Next",
);

const STEP_LABELS: Record<SpiralStep, string> = {
  pakinggan: "1. Pakinggan",
  kilalanin: "2. Kilalanin",
  basahin: "3. Basahin",
  gamitin: "4. Gamitin",
};

const getNpcLines = (moduleNumber: 2 | 3): Record<SpiralStep, Bi> => {
  const isLola = moduleNumber === 2;
  return {
    pakinggan: bi(
      isLola
        ? "Pakinggan natin ang bagong salita! Pindutin ang tunog at tandaan!"
        : "Pakinggan natin ang bagong salita! Pindutin ang tunog at tandaan!",
      "Let's listen to the new word! Tap the sound and remember it!",
    ),
    kilalanin: bi(
      isLola
        ? "Kilalanin! Alin ang larawan ng narinig na salita?"
        : "Kilalanin! Alin ang larawan ng narinig na salita?",
      "Identify! Which picture shows the word you heard?",
    ),
    basahin: bi(
      isLola
        ? "Basahin! Alin ang tamang salitang nakasulat?"
        : "Basahin! Alin ang tamang salitang nakasulat?",
      "Read! Which is the correct written word?",
    ),
    gamitin: bi(
      isLola
        ? "Gamitin ang salita sa pangungusap. Piliin ang tamang sagot!"
        : "Gamitin ang salita sa pangungusap. Piliin ang tamang sagot!",
      "Use the word in a sentence. Choose the correct answer!",
    ),
  };
};

const SPIRAL_STEPS: SpiralStep[] = [
  "pakinggan",
  "kilalanin",
  "basahin",
  "gamitin",
];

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

export const VocabularyModulePage: React.FC<Props> = ({ moduleNumber }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playAudio, stopAudio } = useAudio();
  const { playWrong } = useSfx();

  const [currentWord, setCurrentWord] = useState<VocabWord | null>(null);
  const [currentStep, setCurrentStep] = useState<SpiralStep>("pakinggan");
  const [matchOptions, setMatchOptions] = useState<MatchOption[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correctId, setCorrectId] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [, setModuleAccuracy] = useState<number | null>(null);
  const [difficultyTier, setDifficultyTier] = useState<DifficultyTier | null>(
    null,
  );
  const [nextWordError, setNextWordError] = useState<unknown>(null);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<unknown>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [wordImageFailed, setWordImageFailed] = useState(false);
  const [wordComplete, setWordComplete] = useState(false);
  const [moduleComplete, setModuleComplete] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [showQuitModal, setShowQuitModal] = useState(false);

  const totalWords = moduleNumber === 2 ? 10 : 9;
  // pakinggan is listen-only; the other three spiral steps are scored.
  const scoredItemsPerWord = 3;
  const [runId] = useState(createRunId);
  const answerProgress = useAnswerProgress(totalWords * scoredItemsPerWord);
  const { recordAnswer, reset: resetAnswerProgress } = answerProgress;

  const { focusView, toggleFocusView } = useFocusView();
  const [showGesture, setShowGesture] = useState(true);
  const finishGesture = useCallback(() => setShowGesture(false), []);

  const stage = scaffoldStage(attempts);
  const targetId =
    currentStep === "gamitin"
      ? "correct-answer"
      : (currentWord?.wordId ?? null);
  const fadedId = fadedDistractorId(stage, matchOptions, targetId);

  const [, setWordsCompleted] = useState(0);
  const [celebrate, setCelebrate] = useState(0);
  const [gamitinSentence, setGamitinSentence] = useState<string>(
    "Ang aking _____ ay malaki at maliwanag.",
  );
  const [, setGamitinCorrectWord] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(
    null,
  );

  const { replay: replayWord } = useAudioElement(currentWord?.audioUrl ?? null);
  const optionsRequestRef = useRef(0);
  const isFirstLoad = useRef(true);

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
    if (currentWord) {
      duckBGM(4000);
    }
  }, [currentWord, currentWord?.wordId, currentStep, duckBGM]);

  useEffect(() => {
    if (moduleComplete && bgmRef.current) {
      bgmRef.current.pause();
    }
  }, [moduleComplete]);

  const isModule2 = moduleNumber === 2;
  const npc = isModule2 ? "lola" : "lolo";
  const npcName = isModule2 ? "Lola" : "Lolo";
  const npcImage = isModule2 ? "/images/Lola-C.png" : "/images/Lolo-C.png";
  const npcLines = getNpcLines(moduleNumber);

  useScrollToTop(`${currentWord?.wordId ?? ""}-${currentStep}`);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  useEffect(() => {
    setWordImageFailed(false);
  }, [currentWord?.imageUrl]);

  const refreshAccuracy = useCallback(async () => {
    try {
      const res = await api.get(`/modules/progress/${user?.id}`);
      const mod = (res.data as ModuleProgress[]).find(
        (p) => p.moduleNumber === moduleNumber,
      );

      if (mod && (mod.correctItems === 0 || mod.answeredItems === 0)) {
        setModuleAccuracy(null);
      } else {
        setModuleAccuracy(mod?.accuracy ?? null);
      }
    } catch {
      /* empty */
    }
  }, [user?.id, moduleNumber]);

  useEffect(() => {
    if (user?.id) void refreshAccuracy();
  }, [user?.id, refreshAccuracy]);

  const fetchNextWord = useCallback(async () => {
    setIsLoading(true);
    setNextWordError(null);
    setWordComplete(false);
    try {
      const res = await api.get<VocabWord | null>(
        `/vocabulary/next?userId=${user?.id}&moduleNumber=${moduleNumber}`,
      );
      if (res.status === 204 || !res.data) {
        setModuleComplete(true);
        return;
      }
      setCurrentWord(res.data);
      if (!isFirstLoad.current) {
        setWordsCompleted((prev) => Math.min(prev + 1, totalWords));
      }
      isFirstLoad.current = false;
      setCurrentStep("pakinggan");
      setShowGesture(true);
      setSelectedId(null);
      setCorrectId(null);
      setAttempts(0);
      setMatchOptions([]);
      setOptionsError(null);
      setOptionsLoading(false);
      setFeedback(null);
      setGamitinCorrectWord(null);
      void refreshAccuracy();
    } catch (err) {
      setNextWordError(err);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, moduleNumber, refreshAccuracy, totalWords]);

  useEffect(() => {
    if (user?.id) void fetchNextWord();
  }, [user?.id, fetchNextWord]);

  const loadStepOptions = useCallback(
    async (word: VocabWord, step: SpiralStep) => {
      const requestId = ++optionsRequestRef.current;
      setOptionsError(null);
      setOptionsLoading(true);
      setMatchOptions([]);
      try {
        if (step === "gamitin") {
          const res = await api.get(`/vocabulary/gamitin/${word.wordId}`);
          if (optionsRequestRef.current !== requestId) return;
          setDifficultyTier(res.data.difficultyTier ?? null);
          setGamitinSentence(res.data.sentenceTemplate);
          setGamitinCorrectWord(res.data.correctWord);

          const mappedOptions = res.data.options.map(
            (opt: string, i: number) => ({
              id:
                opt.trim().toLowerCase() ===
                res.data.correctWord.trim().toLowerCase()
                  ? "correct-answer"
                  : `opt${i}`,
              label: opt,
            }),
          );
          setMatchOptions(mappedOptions);
        } else if (step !== "pakinggan") {
          const res = await api.get(
            `/vocabulary/match/${word.wordId}?step=${step}`,
          );
          if (optionsRequestRef.current !== requestId) return;
          setDifficultyTier(res.data.difficultyTier ?? null);
          const mappedOptions = res.data.options.map(
            (o: { wordId: string; word: string; imageUrl: string }) => ({
              id: o.wordId,
              label: o.word,
              imageUrl: `/images/module${moduleNumber}/${o.word.toLowerCase()}.png`,
            }),
          );
          setMatchOptions(mappedOptions);
        }
      } catch (err) {
        if (optionsRequestRef.current === requestId) {
          setOptionsError(err);
        }
      } finally {
        if (optionsRequestRef.current === requestId) {
          setOptionsLoading(false);
        }
      }
    },
    [moduleNumber],
  );

  useEffect(() => {
    if (currentWord && currentStep !== "pakinggan") {
      void loadStepOptions(currentWord, currentStep);
    }
  }, [currentWord, currentStep, loadStepOptions]);

  const submitStepAnswer = useCallback(
    async (optionId: string, guided = false) => {
      if (!currentWord || (selectedId && !guided) || isSubmitting) return;

      duckBGM(2000);

      const answerTargetId =
        currentStep === "gamitin" ? "correct-answer" : currentWord.wordId;
      const isCorrect = guided || optionId === answerTargetId;
      const newAttempts = attempts + 1;
      const attemptStage = scaffoldStage(newAttempts);
      setAttempts(newAttempts);

      setSelectedId(optionId);
      setFeedback(isCorrect ? "correct" : "incorrect");
      setCorrectId(isCorrect || attemptStage >= 3 ? answerTargetId : null);

      if (isCorrect) {
        setCelebrate((count) => count + 1);
        if (currentStep === "gamitin") {
          try {
            await playAudio(
              `/static/assets/audio/npc/sentence_${currentWord.word.toLowerCase()}.mp3`,
              {
                fallbackText: gamitinSentence.replace(
                  /_{3,}/g,
                  currentWord.word,
                ),
              },
            );
          } catch {
            /* empty */
          }
        } else {
          replayWord();
        }
      } else {
        playWrong();
        if (attemptStage === 1) replayWord();
      }

      setIsSubmitting(true);
      try {
        await api.post("/vocabulary/progress", {
          userId: user?.id,
          wordId: currentWord.wordId,
          step: currentStep,
          correct: isCorrect,
          runId,
        });
        recordAnswer(`${currentWord.wordId}:${currentStep}`, isCorrect);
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
      void refreshAccuracy();

      if (!isCorrect) {
        setTimeout(() => {
          setSelectedId(null);
          setFeedback(null);
        }, 1200);
        return;
      }

      setTimeout(() => {
        const stepIdx = SPIRAL_STEPS.indexOf(currentStep);
        if (stepIdx < SPIRAL_STEPS.length - 1) {
          setCurrentStep(SPIRAL_STEPS[stepIdx + 1]);
          setShowGesture(true);
          setSelectedId(null);
          setCorrectId(null);
          setFeedback(null);
          setAttempts(0);
        } else {
          setWordComplete(true);
        }
      }, 1500);
    },
    [
      currentWord,
      selectedId,
      isSubmitting,
      attempts,
      user?.id,
      currentStep,
      gamitinSentence,
      playAudio,
      replayWord,
      playWrong,
      refreshAccuracy,
      duckBGM,
      runId,
      recordAnswer,
    ],
  );

  const handleStepSelect = useCallback(
    (optionId: string) => submitStepAnswer(optionId),
    [submitStepAnswer],
  );

  const handleGuidedConfirm = useCallback(() => {
    if (!targetId) return;
    void submitStepAnswer(targetId, true);
  }, [targetId, submitStepAnswer]);

  const handleResetModule = useCallback(async () => {
    setIsResetting(true);
    try {
      await api.delete(`/modules/reset/${user?.id}/${moduleNumber}`);
      setModuleComplete(false);
      setWordsCompleted(0);
      resetAnswerProgress();
      isFirstLoad.current = true;
      await fetchNextWord();
      if (bgmRef.current) {
        bgmRef.current.play()?.catch(() => {});
      }
    } catch {
      toast.error("Hindi na-reset ang module");
    } finally {
      setIsResetting(false);
    }
  }, [user?.id, moduleNumber, fetchNextWord, resetAnswerProgress]);

  const formatWordAsSyllables = (word: string) => {
    const upperWord = word.toUpperCase();
    const syllables: Record<string, string> = {
      MATA: "MA - TA",
      KAMAY: "KA - MAY",
      ILONG: "I - LONG",
      BIBIG: "BI - BIG",
      TENGA: "TE - NGA",
      ULO: "U - LO",
      PAA: "PA - A",
      LIKOD: "LI - KOD",
      TIYAN: "TI - YAN",
      NOO: "NO - O",
      NANAY: "NA - NAY",
      TATAY: "TA - TAY",
      LOLA: "LO - LA",
      LOLO: "LO - LO",
      KUYA: "KU - YA",
      ATE: "A - TE",
      BUNSO: "BUN - SO",
      TIYA: "TI - YA",
      TIYO: "TI - YO",
      BAHAY: "BA - HAY",
      KAIN: "KA - IN",
      TULOG: "TU - LOG",
      LARO: "LA - RO",
      LUTO: "LU - TO",
      LINIS: "LI - NIS",
      BASA: "BA - SA",
      LIGO: "LI - GO",
      KAPATID: "KA - PA - TID",
    };
    if (syllables[upperWord]) return syllables[upperWord];
    if (upperWord.length <= 3) return upperWord;
    const mid = Math.ceil(upperWord.length / 2);
    return `${upperWord.slice(0, mid)} - ${upperWord.slice(mid)}`;
  };

  const moduleTitle =
    moduleNumber === 2
      ? "Module 2: Salita ng Katawan"
      : moduleNumber === 3
        ? "Module 3: Salita ng Pamilya"
        : "Module 4: Bumuo ng Pangungusap";

  const nextModuleNumber = moduleNumber === 2 ? 3 : moduleNumber === 3 ? 4 : 4;

  const nextModuleTitle =
    moduleNumber === 2
      ? "Module 3: Salita ng Pamilya"
      : moduleNumber === 3
        ? "Module 4: Bumuo ng Pangungusap"
        : "Pamana Trail Champion!";

  if (moduleComplete) {
    const headingText = moduleTitle?.includes("2")
      ? "Module 2 Completed!"
      : moduleTitle?.includes("3")
        ? "Module 3 Completed!"
        : `${moduleTitle} Completed!`;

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
                  src={npcImage}
                  alt={npcName}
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
                🎉 {headingText}
              </h1>

              <p className="mb-6 max-w-lg text-base font-medium text-[#4E7A16] sm:text-lg">
                Great job! Keep up the good work and continue your learning
                journey!
              </p>

              {/* Next Module Highlight Box */}
              <div className="mb-8 w-full rounded-3xl border-[3px] border-[#8CC63F] bg-gradient-to-b from-[#F9FDE8] to-[#EEF7D4] p-6 text-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.05)]">
                <span className="mb-1 block text-xs font-black uppercase tracking-widest text-[#4E7A16]">
                  Up Next
                </span>
                <div className="text-2xl font-black text-[#1B4325] sm:text-3xl">
                  {nextModuleTitle}
                </div>
                <p className="mt-2 text-sm font-bold text-[#56841D]">
                  🎊 Hurray! You are ready for Module {nextModuleNumber}!
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex w-full flex-col gap-3.5">
                {/* Primary Continue Button */}
                <button
                  onClick={() => navigate(`/modules/${nextModuleNumber}`)}
                  className="group relative flex w-full flex-col items-center justify-center rounded-2xl border-[3px] border-[#4E7A16] bg-[#8CC63F] px-6 py-4 text-white shadow-[0_6px_0_#243D08] transition-all hover:-translate-y-0.5 hover:bg-[#7CB82F] hover:shadow-[0_8px_0_#243D08] active:translate-y-1 active:shadow-none"
                >
                  <span className="text-lg font-black uppercase tracking-wide [text-shadow:0_1.5px_0_#204D2B] sm:text-xl">
                    Continue to Module {nextModuleNumber}
                  </span>
                </button>

                {/* Secondary Retry & Trail Row */}
                <div className="grid w-full grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <button
                    onClick={() => void handleResetModule()}
                    disabled={isResetting}
                    className="group relative flex w-full flex-col items-center justify-center rounded-2xl border-[3px] border-[#C2410C] bg-[#F97316] px-4 py-3.5 text-white shadow-[0_6px_0_#9A3412] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] hover:shadow-[0_8px_0_#9A3412] active:translate-y-1 active:shadow-none disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-[0_6px_0_#9A3412]"
                  >
                    <span className="text-base font-black uppercase tracking-wide sm:text-lg">
                      {isResetting ? "Loading..." : "Try Again"}
                    </span>
                  </button>

                  <button
                    onClick={() => navigate("/trail")}
                    className="group relative flex w-full flex-col items-center justify-center rounded-2xl border-[3px] border-[#56841D] bg-white px-4 py-3.5 text-[#4E7A16] shadow-[0_6px_0_#56841D] transition-all hover:-translate-y-0.5 hover:bg-[#F4F9E4] hover:shadow-[0_8px_0_#56841D] active:translate-y-1 active:shadow-none"
                  >
                    <span className="text-base font-black uppercase tracking-wide sm:text-lg">
                      Go to Pamana Trail
                    </span>
                  </button>
                </div>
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

  if (wordComplete) {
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

        {/* Main Word Celebration Card */}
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

          {/* Character with Soft Glow */}
          <div className="relative mx-auto mb-4 flex items-center justify-center">
            <div
              data-decorative
              aria-hidden="true"
              className="celebration-pulse absolute h-36 w-36 rounded-full bg-[#FEF08A]/80 blur-lg"
            />
            <img
              src={npcImage}
              alt={npcName}
              className="relative z-10 mx-auto h-40 w-40 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.25)]"
            />
          </div>

          <h2 className="mb-2 font-heading text-2xl font-black text-[#1B4325] sm:text-3xl">
            🎉 You have learned a new word !
          </h2>

          <div className="mb-6 rounded-2xl border-[3px] border-[#8CC63F] bg-gradient-to-b from-[#F9FDE8] to-[#EEF7D4] px-4 py-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.05)]">
            <p className="text-xl font-black text-[#EA580C]">
              &ldquo;{currentWord?.word}&rdquo;
            </p>
          </div>

          <button
            onClick={() => void fetchNextWord()}
            className="group relative flex w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-[#C2410C] bg-[#F97316] px-6 py-4 text-lg font-black text-white shadow-[0_6px_0_#9A3412] transition-all hover:-translate-y-0.5 hover:bg-[#EA580C] hover:shadow-[0_8px_0_#9A3412] active:translate-y-1 active:shadow-none"
          >
            Susunod na Salita
            <ArrowRight className="h-5 w-5 stroke-[3] transition-transform group-hover:translate-x-0.5" />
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

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center">
        <LoadingState message="Loading..." />
      </div>
    );
  }

  if (nextWordError) {
    return (
      <div className="min-h-screen w-full bg-[#EAF0D8] flex items-center justify-center">
        <ErrorState
          description="Hindi ma-load ang susunod na salita. Pakisubukan muli."
          onRetry={() => void fetchNextWord()}
        />
      </div>
    );
  }

  if (!currentWord) return null;

  const stepIdx = SPIRAL_STEPS.indexOf(currentStep);

  return (
    <div
      className="relative h-screen w-full bg-cover bg-center flex flex-col font-sans overflow-hidden"
      style={{
        backgroundImage: isModule2
          ? "url('/images/module-bg/m-Garden.jpg')"
          : "url('/images/module-bg/m-Kitchen.jpg')",
      }}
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
            Pamana Trail
          </button>
          <FocusViewToggle enabled={focusView} onToggle={toggleFocusView} />
        </div>

        <div
          data-decorative
          className="absolute top-0 left-1/2 -translate-x-1/2 z-10 w-full flex justify-center pointer-events-none pt-4 md:pt-6"
        >
          <img
            src={
              isModule2
                ? "/images/moduletitles/C_m2.png"
                : "/images/moduletitles/C_m3.png"
            }
            alt={`Module ${moduleNumber}`}
            className={cn(
              "object-contain drop-shadow-2xl",
              isModule2
                ? "w-[240px] sm:w-[320px] md:w-[430px] lg:w-[510px]"
                : "w-[230px] sm:w-[280px] md:w-[360px] lg:w-[450px]",
            )}
          />
        </div>

        <div className="relative z-30 flex flex-col items-end gap-2 md:flex-row md:items-center md:gap-3">
          <ProgressPill
            value={moduleComplete ? 100 : answerProgress.progress}
            label={
              moduleComplete
                ? "100%"
                : `${answerProgress.correctItems}/${totalWords * scoredItemsPerWord}`
            }
          />
          <AccuracyChip
            accuracy={
              answerProgress.answeredItems >= 3 ? answerProgress.accuracy : null
            }
          />
          {difficultyTier && (
            <Badge
              variant="outline"
              className="fixed bottom-6 right-6 z-50 rounded-full border-4 border-[#93C5FD] bg-[#2563EB]/95 px-4 py-1.5 shadow-[0_4px_0_#1E3A8A] backdrop-blur-md md:px-6 md:py-2 text-white font-heading text-sm font-black uppercase tracking-wider drop-shadow-md md:text-base hover:bg-[#2563EB]/95"
            >
              {TIER_LABELS[difficultyTier]}
            </Badge>
          )}
        </div>
      </div>
      {/* Decorative in Focus View; the progress pill above still shows progress. */}
      <div data-decorative>
        <PracticeStepRail
          size="wide"
          className="mt-2 md:mt-4"
          steps={SPIRAL_STEPS.map((step, idx) => ({
            label: STEP_LABELS[step].split(". ")[1],
            state:
              currentStep === step
                ? "current"
                : idx < stepIdx
                  ? "done"
                  : "pending",
          }))}
        />
      </div>
      <div className="flex-1 relative flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-4 pb-4 mt-2 md:mt-3 z-10 gap-3 md:gap-5">
        <div className="w-full flex justify-center z-30 mb-6 md:mb-8">
          <NPCDialogue
            npc={npc as "lolo" | "lola"}
            line={npcLines[currentStep].fil}
            lineEn={npcLines[currentStep].en}
            audioUrl={`/static/assets/audio/npc/${npc}_mod${moduleNumber}_${currentStep}.mp3`}
            celebrate={celebrate}
            resetKey={`${currentWord.wordId}-${currentStep}`}
            moduleNumber={moduleNumber}
          />
        </div>
        <div
          className="relative w-full max-w-2xl bg-cover bg-center bg-no-repeat rounded-3xl p-6 shadow-2xl flex flex-col items-center min-h-[160px] justify-center border-b-[8px] border-[#5c2e16]"
          style={{
            backgroundImage: isModule2
              ? "url('/images/module-bg/m2_w.png')"
              : "url('/images/module-bg/m3_w.png')",
          }}
        >
          <div className="relative z-10 w-full flex items-center justify-center">
            {currentStep === "pakinggan" && (
              <div className="flex flex-wrap flex-row items-center justify-center gap-4 sm:gap-8 w-full">
                <div className="flex flex-col items-center gap-2">
                  <p
                    className="font-black text-4xl md:text-5xl uppercase tracking-wider"
                    style={{
                      color: "white",
                      WebkitTextStroke: "3.5px black",
                      paintOrder: "stroke fill",
                    }}
                  >
                    {formatWordAsSyllables(currentWord.word)}
                  </p>
                  <div onClickCapture={() => duckBGM(2000)}>
                    <AudioPlayer
                      audioUrl={currentWord.audioUrl}
                      fallbackText={currentWord.word}
                      size="md"
                      label=""
                      labelEn=""
                    />
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center bg-white p-1 rounded-xl shadow-xl border-2 border-white">
                  {!wordImageFailed ? (
                    <img
                      src={`/images/module${moduleNumber}/${currentWord.word.toLowerCase()}.png`}
                      alt={currentWord.word}
                      onError={() => setWordImageFailed(true)}
                      className="h-24 w-24 md:h-28 md:w-28 object-cover rounded-xl"
                    />
                  ) : (
                    <div className="flex h-24 w-24 md:h-28 md:w-28 items-center justify-center rounded-xl bg-gray-100 font-heading text-xl font-bold text-gray-500">
                      {currentWord.word}
                    </div>
                  )}
                </div>
              </div>
            )}

            {(currentStep === "kilalanin" || currentStep === "basahin") && (
              <div className="flex flex-col items-center gap-4">
                <div onClickCapture={() => duckBGM(2000)}>
                  <AudioPlayer
                    audioUrl={currentWord.audioUrl}
                    fallbackText={currentWord.word}
                    size="lg"
                    label=""
                    labelEn=""
                  />
                </div>
                <div>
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
            )}

            {currentStep === "gamitin" && (
              <div
                className="text-xl md:text-2xl font-black text-center flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-4"
                style={{
                  color: "white",
                  WebkitTextStroke: "2px black",
                  paintOrder: "stroke fill",
                }}
              >
                {(() => {
                  const parts = gamitinSentence.split(/_{3,}/);
                  const selectedWord = selectedId
                    ? matchOptions.find((o) => o.id === selectedId)?.label
                    : null;

                  return (
                    <>
                      <span>{parts[0]}</span>
                      <span
                        className={cn(
                          "inline-block transition-all duration-300 text-amber-300",
                          selectedWord ? "scale-110" : "tracking-widest",
                        )}
                      >
                        {selectedWord || "_____"}
                      </span>
                      <span>{parts[1]}</span>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
        {currentStep === "pakinggan" && (
          <div className="relative w-full flex justify-center mt-2 z-20">
            {showGesture && (
              <GestureDemo
                label={GESTURE_LISTEN_LABEL}
                onComplete={finishGesture}
              />
            )}
            <button
              onClick={() => {
                setCurrentStep("kilalanin");
                setShowGesture(true);
              }}
              disabled={showGesture}
              className="flex items-center gap-3 bg-[#43A047] hover:bg-[#2E7D32] text-white font-black px-10 py-4 rounded-full border-b-[6px] border-[#1B5E20] active:border-b-0 active:translate-y-1 transition-all shadow-xl text-xl"
            >
              Susunod <ArrowRight className="w-6 h-6 stroke-[3]" />
            </button>
          </div>
        )}
        <div className="relative w-full max-w-2xl px-4 md:px-0 mt-2">
          {!optionsLoading &&
            !optionsError &&
            currentStep !== "pakinggan" &&
            showGesture && (
              <GestureDemo label={GESTURE_LABEL} onComplete={finishGesture} />
            )}
          {optionsLoading ? (
            <div className="text-white font-bold text-center animate-pulse">
              Loading options...
            </div>
          ) : optionsError ? (
            <div className="text-red-400 font-bold text-center bg-black/50 p-4 rounded-xl">
              Error loading options. Please try again.
            </div>
          ) : (
            currentStep !== "pakinggan" && (
              <div className="grid grid-cols-4 gap-3 md:gap-6 w-full">
                {matchOptions.map((opt) => {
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
                      aria-label={
                        isFaded ? `${opt.label} (tinanggal)` : opt.label
                      }
                      onClick={() => void handleStepSelect(opt.id)}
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
                      {opt.imageUrl && currentStep === "kilalanin" ? (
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
            )
          )}
        </div>
        {/* Feedback Area: stage-based guidance instead of a generic retry */}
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
                <span>Not quite ... try again</span>
              </div>

              <div className="w-full rounded-3xl border-[4px] border-[#56841D] bg-[#FFFDF7]/95 p-4 shadow-[0_6px_0_#243D08,0_12px_22px_rgba(0,0,0,0.35)] backdrop-blur-xs">
                <ScaffoldMessage
                  stage={stage}
                  target={
                    currentStep === "gamitin"
                      ? (matchOptions.find((o) => o.id === "correct-answer")
                          ?.label ?? currentWord.word)
                      : currentWord.word.toUpperCase()
                  }
                  parts={
                    currentStep === "gamitin"
                      ? []
                      : formatWordAsSyllables(currentWord.word).split(" - ")
                  }
                  onReplay={replayWord}
                  onConfirm={handleGuidedConfirm}
                  className="w-full text-left"
                />
              </div>
            </div>
          )}
        </div>{" "}
        {/* This closes the Feedback Area */}
      </div>{" "}
      {/* This closes the flex-1 Main Content wrapper */}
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

export default VocabularyModulePage;
