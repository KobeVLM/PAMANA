import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import api from "@/lib/api";
import type { ModuleProgress } from "@/types";
import { Lock, Star, Sparkles, Compass } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrailNode {
  moduleNumber: number;
  title: string;
  titleFil: string;
  x: number; // left %
  y: number; // top %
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
    className="absolute left-0 pointer-events-none select-none"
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
      className="drop-shadow-[0_2px_2px_rgba(0,0,0,0.2)]"
      style={{
        animation: `pamana-bird-bob ${bird.flapDuration * 2}s ease-in-out infinite`,
      }}
    >
      {/* Back Wing */}
      <path
        d="M30 20 C24 8, 12 6, 6 12 C14 14, 22 18, 28 22 Z"
        fill="#6D3B1E"
        style={{
          transformOrigin: "30px 21px",
          animation: `pamana-wing-flap-back ${bird.flapDuration}s ease-in-out infinite`,
        }}
      />
      {/* Chestnut Maya Body */}
      <ellipse cx="32" cy="23" rx="11" ry="6" fill="#8B4513" />
      {/* Tail */}
      <polygon points="21,22 11,19 13,25" fill="#5C2E0E" />
      {/* Dark Head & Beak */}
      <circle cx="42" cy="21" r="4.5" fill="#2C1A10" />
      <polygon points="46,20 52,21.5 46,23" fill="#F59E0B" />
      {/* Front Wing */}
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

  const checkIsComplete = (moduleNumber: number) => {
    const p = getProgress(moduleNumber);
    return Boolean(p?.isComplete);
  };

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
        className="w-full h-full object-contain drop-shadow-md"
      />
    );

    if (isComplete) {
      icon = (
        <img
          src="/images/Done-Module.png"
          alt="Completed"
          className="w-full h-full object-contain drop-shadow-md"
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
          className="w-16 h-16 md:w-20 md:h-20 object-cover object-top rounded-full scale-110 border-2 border-orange-200/60 shadow-sm"
        />
      );
    }

    return (
      <div
        key={node.moduleNumber}
        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2 pointer-events-auto"
        style={{ left: `${node.x}%`, top: `${node.y}%`, zIndex: 10 }}
      >
        {isActive && (
          <span className="px-3 py-0.5 rounded-full bg-orange-500 text-white text-[11px] font-black uppercase tracking-wider border-2 border-white shadow-md animate-bounce">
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
              "shadow-[0_6px_0_rgba(0,0,0,0.18)] ring-4 active:translate-y-1 active:shadow-[0_2px_0_rgba(0,0,0,0.18)]",
            bgColor,
            ringColor,
            isActive &&
              "ring-amber-200 shadow-[0_0_0_6px_rgba(251,191,36,0.45),0_8px_0_rgba(0,0,0,0.2)]",
            isUnlocked
              ? "cursor-pointer hover:scale-105 active:translate-y-1"
              : "cursor-not-allowed opacity-90",
          )}
        >
          {icon}
        </button>

        {/* BRIGHT YELLOW 3D LABEL */}
        <div className="relative bg-gradient-to-b from-[#FFEE58] to-[#FBC02D] px-4 py-2 rounded-2xl shadow-[0_5px_0_#F57F17] text-center border-2 border-[#F57F17] min-w-[130px] transition-transform hover:-translate-y-1">
          <div className="text-[11px] font-black text-[#E65100] uppercase tracking-wide leading-none mb-1.5 drop-shadow-[0_1px_1px_rgba(255,255,255,0.5)]">
            Module {node.moduleNumber}
          </div>
          <div className="text-base font-extrabold text-white leading-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
            {node.titleFil}
          </div>
        </div>
      </div>
    );
  };

  return (
    <AppShell>
      <style>{`
        @keyframes pamana-bird-glide {
          0% {
            transform: translateX(-80px) translateY(0px);
          }
          25% {
            transform: translateX(26vw) translateY(-10px);
          }
          50% {
            transform: translateX(52vw) translateY(4px);
          }
          75% {
            transform: translateX(78vw) translateY(-8px);
          }
          100% {
            transform: translateX(108vw) translateY(0px);
          }
        }
        @keyframes pamana-wing-flap-front {
          0%, 100% {
            transform: rotate(-18deg) scaleY(1);
          }
          50% {
            transform: rotate(38deg) scaleY(0.75);
          }
        }
        @keyframes pamana-wing-flap-back {
          0%, 100% {
            transform: rotate(-10deg) scaleY(1);
          }
          50% {
            transform: rotate(32deg) scaleY(0.8);
          }
        }
        @keyframes pamana-bird-bob {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-4px);
          }
        }
      `}</style>

      <div className="relative w-full h-full overflow-hidden bg-[#eef4eb]">
        {/* Full Bleed Map Image */}
        <img
          src="/images/TrailMap1.jpg"
          alt="Trail Map"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Subtle Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/25 pointer-events-none z-0" />

        {/* Ambient Flying Maya Birds Across the Sky */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-[5]">
          {SKY_BIRDS.map((bird) => (
            <FlyingBird key={bird.id} bird={bird} />
          ))}
        </div>

        {/* Top Header (Floating) */}
        <div className="absolute top-4 left-4 right-4 z-20 flex items-start pointer-events-none">
          {/* Module Button (Top Left) */}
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

          {/* TRAIL MAP Title (Centered) */}
          <div className="absolute left-1/2 -translate-x-1/2 top-0 pointer-events-auto mt-2 flex flex-col items-center">
            <img
              src="/images/TM.png"
              alt="Trail Map"
              className="h-14 md:h-16 lg:h-20 w-auto object-contain drop-shadow-md"
            />

            {/* Current Quest Pill */}
            {completedCount < totalModules && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 bg-[#FFFDF7]/95 text-[#2b5c3b] px-3.5 py-1 rounded-full text-xs font-black border-2 border-white shadow-md">
                <Compass className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  {`Susunod: Module ${activeNode.moduleNumber} · ${activeNode.titleFil}`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Map Nodes Overlay */}
        <div className="absolute inset-0 w-full h-full pointer-events-none z-10">
          {isLoading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="w-16 h-16 border-4 border-amber-400 border-t-transparent rounded-full animate-spin bg-white/40 backdrop-blur-xs" />
              <span className="bg-[#FFFDF7]/95 text-[#2b5c3b] px-4 py-1.5 rounded-full text-sm font-black border-2 border-white shadow-md">
                Inihahanda ang mapa...
              </span>
            </div>
          ) : (
            TRAIL_NODES.map(renderNodeButton)
          )}
        </div>

        {/* Floating Kids Game Progress Bar (Bottom) */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[95%] max-w-6xl z-20 pointer-events-auto">
          <div className="bg-white/95 backdrop-blur-md rounded-full px-5 md:px-6 py-3.5 md:py-4 flex items-center gap-4 md:gap-6 shadow-[0_12px_35px_rgba(0,0,0,0.25),inset_0_2px_6px_rgba(255,255,255,0.8)] border-[5px] border-amber-200">
            {/* Progress Icon */}
            <div className="relative flex-shrink-0">
              <img
                src="/images/Progress-Icon.png"
                alt="Progress Icon"
                className="relative w-10 h-10 md:w-14 md:h-14 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.2)]"
              />
            </div>

            {/* Chunky 3D Inset Track */}
            <div className="flex-1 h-9 md:h-12 bg-amber-100/80 rounded-full overflow-hidden shadow-[inset_0_6px_10px_rgba(0,0,0,0.15)] border-4 border-amber-300 relative p-1">
              {/* 3D Vibrant Yellow/Gold Fill */}
              <div
                className="h-full bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 rounded-full transition-all duration-700 ease-out shadow-[inset_0_3px_5px_rgba(255,255,255,0.7),0_2px_4px_rgba(0,0,0,0.2)] relative overflow-hidden flex items-center justify-end pr-2"
                style={{ width: `${Math.max(overallPercent, 6)}%` }}
              >
                {/* Animated Glossy Shimmer Sweep */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-[shimmer_2s_infinite]" />

                {/* Glossy top highlight */}
                <div className="absolute top-1 left-3 right-3 h-2 bg-white/60 rounded-full blur-[0.5px]" />

                {/* Star knob at tip */}
                <div className="relative z-10 w-5 h-5 md:w-7 md:h-7 bg-white rounded-full flex items-center justify-center shadow-md border-2 border-amber-300">
                  <Sparkles className="w-3 h-3 md:w-3.5 md:h-3.5 text-amber-500 fill-amber-400" />
                </div>
              </div>
            </div>

            {/* Module Counter + Percentage */}
            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden sm:inline-block bg-amber-100 text-[#8B5A2B] px-3 py-1 rounded-full text-xs md:text-sm font-black border border-amber-300">
                {completedCount}/{totalModules} Modules
              </span>
              <span className="font-black text-amber-500 text-2xl md:text-4xl tracking-wide drop-shadow-[0_2px_2px_rgba(0,0,0,0.15)] [-webkit-text-stroke:1px_#b45309] min-w-[4.5ch] text-right">
                {overallPercent}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-5 fade-in duration-300 max-w-[90vw] md:max-w-xl w-auto">
          <div className="bg-[#FFFDF7] text-[#3A2718] px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border-4 border-amber-300 border-b-[6px] border-b-amber-500">
            <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex flex-col text-left">
              <p className="font-black text-sm md:text-base text-[#2b5c3b] leading-tight">
                {toastMessage.fil}
              </p>
              {toastMessage.en && (
                <p className="text-xs md:text-sm text-[#7A5C43] font-semibold mt-1 leading-snug">
                  {toastMessage.en}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmModal.isOpen && confirmModal.node && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-[#FFFDF7] rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border-4 border-[#E6C89C] border-b-8 border-b-[#C9A472] animate-in zoom-in-95 duration-200">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-amber-300 text-amber-950 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-amber-100 border-b-4 border-b-amber-500 shadow-lg">
                <Star className="w-10 h-10 fill-amber-500 text-amber-800 stroke-[2.5]" />
              </div>

              <span className="inline-block px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black uppercase tracking-wider mb-2 border border-amber-300">
                Mastery Mode
              </span>

              <h2 className="font-heading text-2xl sm:text-3xl font-black text-[#2b5c3b] mb-2">
                Retake Lesson?
              </h2>

              <div className="bg-[#F6EBD7] rounded-2xl p-3.5 border-2 border-[#E4CFAF]">
                <p className="text-[#3A2718] font-bold text-sm md:text-base leading-snug">
                  Do you want to retake
                  <br />
                  <strong className="text-orange-600 font-black">
                    Module {confirmModal.node.moduleNumber} (
                    {confirmModal.node.title ?? confirmModal.node.titleFil})
                  </strong>
                  ? <br /> Your new score will be recorded.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: false, node: null })}
                className="flex-1 py-3 px-4 rounded-2xl font-black text-[#5C3A21] bg-[#EFE3CE] hover:bg-[#E5D3B3] border-2 border-[#D4BC96] border-b-4 border-b-[#B89B6E] active:border-b-2 active:translate-y-0.5 transition-all flex items-center justify-center leading-tight shadow-sm cursor-pointer text-sm md:text-base"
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
