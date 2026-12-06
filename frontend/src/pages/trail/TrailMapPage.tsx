import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import api from "@/lib/api";
import type { ModuleProgress } from "@/types";
import { Lock, Star, Sparkles, Compass, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrailNode {
  moduleNumber: number;
  title: string;
  titleFil: string;
  x: number;
  y: number;
}

const TRAIL_NODES: TrailNode[] = [
  {
    moduleNumber: 1,
    titleFil: "Pantig",
    title: "Pakinggan at Kilalanin",
    x: 14,
    y: 54,
  },
  {
    moduleNumber: 2,
    titleFil: "Salita",
    title: "Basahin at Unawain",
    x: 38,
    y: 34,
  },
  {
    moduleNumber: 3,
    titleFil: "Talasalitaan",
    title: "Salitang Pamilya",
    x: 62,
    y: 43,
  },
  {
    moduleNumber: 4,
    titleFil: "Pangungusap",
    title: "Bumuo ng Pangungusap",
    x: 87,
    y: 26,
  },
];

interface FlyingBirdConfig {
  id: number;
  top: string;
  size: number;
  duration: number;
  delay: number;
  flapDuration: number;
  opacity: number;
}

const SKY_BIRDS: FlyingBirdConfig[] = [
  {
    id: 1,
    top: "13%",
    size: 34,
    duration: 24,
    delay: -3,
    flapDuration: 0.55,
    opacity: 0.9,
  },
  {
    id: 2,
    top: "17%",
    size: 26,
    duration: 26,
    delay: -5,
    flapDuration: 0.62,
    opacity: 0.8,
  },
  {
    id: 3,
    top: "10%",
    size: 22,
    duration: 30,
    delay: -14,
    flapDuration: 0.5,
    opacity: 0.7,
  },
  {
    id: 4,
    top: "21%",
    size: 30,
    duration: 28,
    delay: -19,
    flapDuration: 0.58,
    opacity: 0.85,
  },
];

const FlyingBird: React.FC<{ bird: FlyingBirdConfig }> = ({ bird }) => (
  <div
    className="absolute left-0 pointer-events-none select-none z-[5]"
    style={{
      top: bird.top,
      opacity: bird.opacity,
      animation: `pamana-bird-glide ${bird.duration}s linear ${bird.delay}s infinite`,
    }}
  >
    <svg
      width={bird.size}
      height={bird.size * 0.65}
      viewBox="0 0 64 40"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-[0_4px_4px_rgba(0,0,0,0.25)]"
      style={{
        animation: `pamana-bird-bob ${bird.flapDuration * 2}s ease-in-out infinite`,
      }}
    >
      <path
        d="M30 20 C24 8, 12 6, 6 12 C14 14, 22 18, 28 22 Z"
        fill="#6D3B1E"
        style={{
          transformOrigin: "30px 21px",
          animation: `pamana-wing-flap-back ${bird.flapDuration}s ease-in-out infinite`,
        }}
      />
      <ellipse cx="32" cy="23" rx="11" ry="6" fill="#8B4513" />
      <polygon points="21,22 11,19 13,25" fill="#5C2E0E" />
      <circle cx="42" cy="21" r="4.5" fill="#2C1A10" />
      <polygon points="46,20 52,21.5 46,23" fill="#F59E0B" />
      <path
        d="M32 21 C26 6, 10 3, 2 10 C12 13, 22 17, 30 23 Z"
        fill="#A0522D"
        stroke="#4A2511"
        strokeWidth="1.2"
        style={{
          transformOrigin: "32px 22px",
          animation: `pamana-wing-flap-front ${bird.flapDuration}s ease-in-out infinite`,
        }}
      />
    </svg>
  </div>
);

export const TrailMapPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [moduleProgress, setModuleProgress] = useState<ModuleProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<{
    fil: string;
    en: string;
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    node: TrailNode | null;
  }>({ isOpen: false, node: null });

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const response = await api.get(`/modules/progress/${user?.id}`);
        setModuleProgress(response.data);
      } catch {
        setModuleProgress([
          {
            moduleNumber: 1,
            isUnlocked: true,
            isComplete: false,
            accuracy: null,
            answeredItems: 0,
            correctItems: 0,
          },
          {
            moduleNumber: 2,
            isUnlocked: false,
            isComplete: false,
            accuracy: null,
            answeredItems: 0,
            correctItems: 0,
          },
          {
            moduleNumber: 3,
            isUnlocked: false,
            isComplete: false,
            accuracy: null,
            answeredItems: 0,
            correctItems: 0,
          },
          {
            moduleNumber: 4,
            isUnlocked: false,
            isComplete: false,
            accuracy: null,
            answeredItems: 0,
            correctItems: 0,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    };
    if (user?.id) fetchProgress();
  }, [user?.id]);

  const getProgress = (moduleNumber: number) =>
    moduleProgress.find((p) => p.moduleNumber === moduleNumber);
  const checkIsComplete = (moduleNumber: number) =>
    Boolean(getProgress(moduleNumber)?.isComplete);

  const completedCount = TRAIL_NODES.filter((node) =>
    checkIsComplete(node.moduleNumber),
  ).length;
  const totalModules = TRAIL_NODES.length;
  const overallPercent = Math.round((completedCount / totalModules) * 100);

  const sortedProgress = [...moduleProgress].sort(
    (a, b) => a.moduleNumber - b.moduleNumber,
  );
  const activeModule =
    sortedProgress.filter((p) => p.isUnlocked && !p.isComplete).pop()
      ?.moduleNumber ||
    sortedProgress.filter((p) => p.isUnlocked).pop()?.moduleNumber ||
    1;
  const activeNode =
    TRAIL_NODES.find((node) => node.moduleNumber === activeModule) ??
    TRAIL_NODES[0];
  const character = user?.gender || "Lalaki";

  const showToast = (fil: string, en: string) => {
    setToastMessage({ fil, en });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleModuleClick = async (node: TrailNode) => {
    const progress = getProgress(node.moduleNumber);
    if (!progress?.isUnlocked) {
      showToast(
        `Naka-lock pa ang Module ${node.moduleNumber}. Kumpletuhin muna ang naunang aralin!`,
        `Module ${node.moduleNumber} is still locked. Complete the previous lesson first!`,
      );
      return;
    }

    const isModule4Complete = getProgress(4)?.isComplete ?? false;

    if (progress?.isComplete) {
      if (!isModule4Complete) {
        showToast(
          "Tatapusin muna ang buong Pamana Trail (Module 1 hanggang 4) bago ma-ulit ang aralin na ito para sa Mastery Mode!",
          "Complete the entire Pamana Trail (Modules 1 to 4) first before replaying this lesson for Mastery Mode!",
        );
        return;
      }
      setConfirmModal({ isOpen: true, node });
    } else {
      navigate(`/modules/${node.moduleNumber}`);
    }
  };

  const handleConfirmRetake = async () => {
    if (!confirmModal.node) return;
    try {
      await api.delete(
        `/modules/reset/${user?.id}/${confirmModal.node.moduleNumber}`,
      );
      navigate(`/modules/${confirmModal.node.moduleNumber}`);
    } catch (e) {
      console.error("Failed to reset module", e);
      showToast(
        "Nagkaroon ng error sa pag-reset ng module. Subukan muli.",
        "An error occurred while resetting the module. Please try again.",
      );
    } finally {
      setConfirmModal({ isOpen: false, node: null });
    }
  };

  const renderNodeButton = (node: TrailNode) => {
    const progress = getProgress(node.moduleNumber);
    const isUnlocked = progress?.isUnlocked ?? false;
    const isComplete = checkIsComplete(node.moduleNumber);
    const isActive = !isComplete && activeModule === node.moduleNumber;

    let bgColor = "bg-transparent";
    let ringColor = "ring-transparent";
    let icon = (
      <img
        src="/images/Lock-Module.png"
        alt="Locked"
        className="w-full h-full object-contain drop-shadow-lg opacity-90"
      />
    );

    if (isComplete) {
      icon = (
        <img
          src="/images/Done-Module.png"
          alt="Completed"
          className="w-full h-full object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.35)]"
        />
      );
    } else if (isActive && isUnlocked) {
      bgColor = "bg-[#E88C30]";
      ringColor = "ring-amber-200";
      icon = (
        <img
          src={
            character === "Lalaki" ? "/images/M_User.png" : "/images/F_User.png"
          }
          alt="Character Avatar"
          className="w-16 h-16 md:w-20 md:h-20 object-cover object-top rounded-full scale-110 border-2 border-orange-200/60 shadow-md"
        />
      );
    }

    return (
      <div
        key={node.moduleNumber}
        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-3 pointer-events-auto"
        style={{ left: `${node.x}%`, top: `${node.y}%`, zIndex: 10 }}
      >
        {isActive && (
          <span className="absolute -top-12 px-4 py-1.5 rounded-full bg-gradient-to-b from-[#F97316] to-[#EA580C] text-white text-[12px] font-black uppercase tracking-wider border-2 border-white shadow-[0_4px_0_#9A3412,0_6px_12px_rgba(0,0,0,0.3)] animate-bounce z-20">
            Dito!
          </span>
        )}

        <button
          type="button"
          onClick={() => handleModuleClick(node)}
          aria-disabled={!isUnlocked}
          aria-label={`Module ${node.moduleNumber}: ${node.titleFil}`}
          title={`${node.titleFil} — ${node.title}`}
          className={cn(
            "relative w-24 h-24 md:w-28 md:h-28 rounded-full flex items-center justify-center transition-all duration-300",
            !isComplete &&
              "shadow-[0_8px_0_rgba(0,0,0,0.25)] ring-4 active:translate-y-1 active:shadow-[0_2px_0_rgba(0,0,0,0.25)]",
            bgColor,
            ringColor,
            isActive &&
              "ring-amber-200 shadow-[0_0_0_8px_rgba(251,191,36,0.4),0_10px_0_rgba(0,0,0,0.25)]",
            isUnlocked
              ? "cursor-pointer hover:scale-105 hover:-translate-y-1"
              : "cursor-not-allowed opacity-90 grayscale-[0.2]",
          )}
        >
          {isActive && (
            <div className="absolute inset-0 rounded-full bg-amber-400/20 blur-md animate-pulse" />
          )}
          {icon}
        </button>

        <button
          type="button"
          onClick={() => handleModuleClick(node)}
          className={cn(
            "relative bg-gradient-to-b from-[#FFEE58] to-[#FBC02D] px-4 py-1.5 rounded-2xl shadow-[0_6px_0_#F57F17,0_8px_12px_rgba(0,0,0,0.2)] text-center border-2 border-[#F57F17] min-w-[130px] md:min-w-[150px] transition-all duration-300",
            isUnlocked
              ? "hover:-translate-y-1 hover:shadow-[0_8px_0_#F57F17,0_12px_16px_rgba(0,0,0,0.25)]"
              : "opacity-90",
          )}
        >
          <div className="text-[10px] md:text-xs font-black text-[#E65100] uppercase tracking-wide leading-none mb-0.5 drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)]">
            Module {node.moduleNumber}
          </div>
          <div className="text-base md:text-lg font-extrabold text-white leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]">
            {node.titleFil}
          </div>
        </button>
      </div>
    );
  };

  return (
    <AppShell>
      <style>{`
        @keyframes pamana-bird-glide {
          0% { transform: translateX(-80px) translateY(0px); }
          25% { transform: translateX(26vw) translateY(-10px); }
          50% { transform: translateX(52vw) translateY(4px); }
          75% { transform: translateX(78vw) translateY(-8px); }
          100% { transform: translateX(108vw) translateY(0px); }
        }
        @keyframes pamana-wing-flap-front {
          0%, 100% { transform: rotate(-18deg) scaleY(1); }
          50% { transform: rotate(38deg) scaleY(0.75); }
        }
        @keyframes pamana-wing-flap-back {
          0%, 100% { transform: rotate(-10deg) scaleY(1); }
          50% { transform: rotate(32deg) scaleY(0.8); }
        }
        @keyframes pamana-bird-bob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        @keyframes pamana-bar-shimmer {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(220%); }
        }
        @keyframes pamana-stripe-scroll {
          0% { background-position: 0 0; }
          100% { background-position: 36px 0; }
        }
      `}</style>

      <div className="relative w-full h-full overflow-hidden bg-[#eef4eb]">
        <img
          src="/images/TrailMap1.jpg"
          alt="Trail Map"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.4)_100%)] pointer-events-none z-0" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/40 pointer-events-none z-0" />

        <div className="absolute inset-0 overflow-hidden pointer-events-none z-[5]">
          {SKY_BIRDS.map((bird) => (
            <FlyingBird key={bird.id} bird={bird} />
          ))}
        </div>

        <div className="absolute top-4 left-4 right-4 z-20 flex items-start pointer-events-none">
          <button
            type="button"
            onClick={() => navigate("/modules")}
            title="View Modules"
            aria-label="Open Modules Review"
            className="absolute left-6 md:left-20 top-2 pointer-events-auto cursor-pointer hover:scale-110 hover:-translate-y-1 hover:drop-shadow-xl active:scale-95 active:translate-y-1 transition-all duration-200"
          >
            <img
              src="/images/Module-btn.png"
              alt="Modules Button"
              className="h-12 md:h-14 w-auto object-contain drop-shadow-[0_6px_4px_rgba(0,0,0,0.5)]"
            />
          </button>

          <div className="absolute left-1/2 -translate-x-1/2 top-0 pointer-events-auto mt-2 flex flex-col items-center">
            <img
              src="/images/TM.png"
              alt="Trail Map"
              className="h-14 md:h-16 lg:h-20 w-auto object-contain drop-shadow-lg"
            />

            {completedCount < totalModules && (
              <div className="mt-2 inline-flex items-center gap-2 bg-white/70 backdrop-blur-md text-[#2b5c3b] px-4 py-1.5 rounded-full text-xs font-black border border-white/50 shadow-[0_4px_12px_rgba(0,0,0,0.15)] ring-1 ring-black/5">
                <Compass className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{`Susunod: Module ${activeNode.moduleNumber} · ${activeNode.titleFil}`}</span>
              </div>
            )}
          </div>
        </div>

        <div className="absolute inset-0 w-full h-full pointer-events-none z-10">
          {isLoading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="w-16 h-16 border-4 border-amber-400 border-t-transparent rounded-full animate-spin bg-white/40 backdrop-blur-md" />
              <span className="bg-white/80 backdrop-blur-md text-[#2b5c3b] px-5 py-2 rounded-full text-sm font-black border-2 border-white shadow-lg">
                "Preparing the map..."
              </span>
            </div>
          ) : (
            TRAIL_NODES.map(renderNodeButton)
          )}
        </div>

        {/* SMALLER Floating Progress Bar (Bottom) */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-[850px] z-20 pointer-events-auto">
          <div className="relative rounded-[1.75rem] border-[3px] border-[#56841D] bg-gradient-to-b from-[#FFFDF7] to-[#F7FBE8] px-4 py-2.5 shadow-[0_8px_0_#243D08,0_12px_24px_rgba(0,0,0,0.3)] flex items-center gap-3 sm:gap-4">
            {/* Smaller Emblem */}
            <div className="relative shrink-0 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-[#FDE047]/80 blur-md scale-110 pointer-events-none animate-pulse" />
              <div className="relative flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border-[3px] border-[#56841D] bg-gradient-to-b from-[#FEF9C3] to-[#FDE047] shadow-[0_4px_0_#243D08]">
                <img
                  src="/images/Progress-Icon.png"
                  alt="Progress Icon"
                  className="h-7 w-7 sm:h-9 sm:w-9 object-contain drop-shadow-sm"
                />
              </div>
            </div>

            {/* Center Track */}
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#1B4325] truncate">
                    Pamana Trail Progress
                  </span>
                  <span className="hidden sm:inline-block rounded-full bg-[#EEF7D4] border border-[#8CC63F] px-2 py-0.5 text-[10px] font-black text-[#4E7A16] shadow-sm">
                    {completedCount}/{totalModules} Complete
                  </span>
                </div>

                <div className="hidden sm:flex items-center gap-1.5">
                  {TRAIL_NODES.map((node) => {
                    const done = checkIsComplete(node.moduleNumber);
                    const current = !done && activeModule === node.moduleNumber;
                    return (
                      <div
                        key={node.moduleNumber}
                        title={`Module ${node.moduleNumber}: ${node.titleFil}`}
                        className={cn(
                          "flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black border-2 transition-all shadow-sm",
                          done &&
                            "bg-[#8CC63F] text-white border-[#4E7A16] shadow-[0_2px_0_#243D08]",
                          current &&
                            "bg-[#FDE047] text-[#1B4325] border-[#C2410C] shadow-[0_2px_0_#9A3412]",
                          !done &&
                            !current &&
                            "bg-[#EFE6D2] text-[#7A5C43] border-[#D5C3A3]",
                        )}
                      >
                        {done ? (
                          <Check className="h-3 w-3 stroke-[3.5]" />
                        ) : (
                          <span>M{node.moduleNumber}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Smaller Progress Track */}
              <div className="relative h-7 sm:h-9 w-full rounded-full border-[3px] border-[#C9A472] bg-[#EADBC0] p-1 shadow-[inset_0_3px_6px_rgba(58,39,24,0.3)] overflow-hidden">
                <div className="pointer-events-none absolute inset-y-1 left-1/4 w-[1px] bg-[#C9A472]/60 z-0" />
                <div className="pointer-events-none absolute inset-y-1 left-1/2 w-[1px] bg-[#C9A472]/60 z-0" />
                <div className="pointer-events-none absolute inset-y-1 left-3/4 w-[1px] bg-[#C9A472]/60 z-0" />

                <div
                  className={cn(
                    "relative z-10 h-full rounded-full transition-all duration-700 ease-out flex items-center justify-end pr-1 overflow-hidden border-[2px]",
                    overallPercent === 100
                      ? "bg-gradient-to-b from-[#A3DF46] via-[#8CC63F] to-[#56841D] border-[#243D08] shadow-[inset_0_2px_4px_rgba(255,255,255,0.7),0_2px_3px_rgba(0,0,0,0.25)]"
                      : "bg-gradient-to-b from-[#FDE047] via-[#F59E0B] to-[#EA580C] border-[#9A3412] shadow-[inset_0_2px_4px_rgba(255,255,255,0.7),0_2px_3px_rgba(0,0,0,0.25)]",
                  )}
                  style={{
                    width:
                      overallPercent === 0
                        ? "8%"
                        : `${Math.max(overallPercent, 10)}%`,
                  }}
                >
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(45deg, rgba(255,255,255,0.8) 0px, rgba(255,255,255,0.8) 8px, transparent 8px, transparent 16px)",
                      animation: "pamana-stripe-scroll 1.6s linear infinite",
                    }}
                  />

                  <div className="pointer-events-none absolute top-0.5 left-2 right-2 h-1 rounded-full bg-white/50" />
                  <div
                    className="pointer-events-none absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-[-20deg]"
                    style={{
                      animation: "pamana-bar-shimmer 2.6s ease-in-out infinite",
                    }}
                  />

                  <div className="relative z-20 flex h-5 w-5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#9A3412] bg-white shadow-[0_0_8px_rgba(255,255,255,0.8),0_2px_3px_rgba(0,0,0,0.3)]">
                    <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-[#EA580C] fill-[#FACC15]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Smaller Percentage Badge */}
            <div className="shrink-0 flex flex-col items-center justify-center rounded-xl border-[3px] border-[#C2410C] bg-gradient-to-b from-[#FFF7ED] to-[#FFEDD5] px-3 sm:px-4 py-1 sm:py-1.5 shadow-[0_4px_0_#9A3412] min-w-[60px] sm:min-w-[76px]">
              <span className="text-[9px] font-black uppercase tracking-wider text-[#9A3412] leading-none mb-0.5">
                Done
              </span>
              <span className="font-black text-[#EA580C] text-lg sm:text-2xl leading-tight tracking-tight">
                {overallPercent}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {toastMessage && (
        <div className="fixed top-24 right-4 md:right-8 z-50 pointer-events-none animate-in slide-in-from-right-5 fade-in duration-300">
          <div className="bg-[#FFFDF7] text-[#3A2718] px-5 py-4 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.3)] flex items-center gap-3 border-4 border-amber-300 border-b-[6px] border-b-amber-500 max-w-[90vw] md:max-w-md w-auto pointer-events-auto">
            <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex flex-col text-left">
              <p className="font-black text-sm md:text-base text-[#2b5c3b] leading-tight">
                {toastMessage.en}
              </p>
            </div>
          </div>
        </div>
      )}

      {confirmModal.isOpen && confirmModal.node && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative bg-[#E8F5E9] rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-4 border-[#A5D6A7] border-b-8 border-b-[#4CAF50] animate-in zoom-in-95 duration-200">
            <div className="text-center mb-6">
              {/* DYNAMIC CHARACTER IMAGE INSTEAD OF STAR */}
              <div className="w-24 h-24 bg-[#C8E6C9] rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-lg overflow-hidden">
                {user?.gender ? (
                  <img
                    src={
                      user.gender === "Babae"
                        ? "/images/Liway-H.png"
                        : "/images/Lino-H.png"
                    }
                    alt={user.gender === "Babae" ? "Liway" : "Lino"}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <Star className="w-10 h-10 fill-[#4CAF50] text-[#2E7D32] stroke-[2.5]" />
                )}
              </div>

              <span className="inline-block px-3.5 py-1 rounded-full bg-[#C8E6C9] text-[#1B5E20] text-xs font-black uppercase tracking-wider mb-2 border border-[#81C784]">
                Mastery Mode
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-black text-[#1B5E20] mb-2">
                Retake Lesson?
              </h2>
              <div className="bg-[#F1F8E9] rounded-2xl p-3.5 border-2 border-[#A5D6A7]">
                <p className="text-[#2E7D32] font-bold text-sm md:text-base leading-snug">
                  Do you want to retake
                  <br />
                  <strong className="text-orange-600 font-black">
                    Module {confirmModal.node.moduleNumber} (
                    {confirmModal.node.title ?? confirmModal.node.titleFil})
                  </strong>
                  ?<br />
                  Your new score will be recorded.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: false, node: null })}
                className="flex-1 py-3 px-4 rounded-2xl font-black text-[#1B5E20] bg-[#C8E6C9] hover:bg-[#A5D6A7] border-2 border-[#81C784] border-b-4 border-b-[#4CAF50] active:border-b-2 active:translate-y-0.5 transition-all flex items-center justify-center leading-tight shadow-sm cursor-pointer text-sm md:text-base"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRetake}
                className="flex-1 py-3 px-4 rounded-2xl font-black text-white bg-orange-500 hover:bg-orange-600 border-2 border-orange-300 border-b-4 border-b-orange-700 active:border-b-2 active:translate-y-0.5 transition-all flex items-center justify-center leading-tight shadow-md cursor-pointer text-sm md:text-base"
              >
                Retake
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
