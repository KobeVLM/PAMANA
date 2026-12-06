import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Play, Star } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import type { ModuleProgress } from "@/types";
import { cn } from "@/lib/utils";

interface BgBirdConfig {
  id: number;
  top: string;
  size: number;
  duration: number;
  delay: number;
  flapDuration: number;
  opacity: number;
}

const BACKGROUND_BIRDS: BgBirdConfig[] = [
  {
    id: 1,
    top: "12%",
    size: 34,
    duration: 24,
    delay: -4,
    flapDuration: 0.55,
    opacity: 0.85,
  },
  {
    id: 2,
    top: "22%",
    size: 26,
    duration: 28,
    delay: -11,
    flapDuration: 0.62,
    opacity: 0.75,
  },
  {
    id: 3,
    top: "48%",
    size: 30,
    duration: 26,
    delay: -17,
    flapDuration: 0.52,
    opacity: 0.75,
  },
  {
    id: 4,
    top: "68%",
    size: 24,
    duration: 31,
    delay: -22,
    flapDuration: 0.6,
    opacity: 0.7,
  },
];

const BackgroundBird: React.FC<{ bird: BgBirdConfig }> = ({ bird }) => (
  <div
    className="absolute left-0 pointer-events-none select-none"
    style={{
      top: bird.top,
      opacity: bird.opacity,
      animation: `home-bg-bird-glide ${bird.duration}s linear ${bird.delay}s infinite`,
    }}
  >
    <svg
      width={bird.size}
      height={bird.size * 0.65}
      viewBox="0 0 64 40"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
      style={{
        animation: `home-bg-bird-bob ${bird.flapDuration * 2}s ease-in-out infinite`,
      }}
    >
      <path
        d="M30 20 C24 8, 12 6, 6 12 C14 14, 22 18, 28 22 Z"
        fill="#6D3B1E"
        style={{
          transformOrigin: "30px 21px",
          animation: `home-bg-wing-back ${bird.flapDuration}s ease-in-out infinite`,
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
          animation: `home-bg-wing-front ${bird.flapDuration}s ease-in-out infinite`,
        }}
      />
    </svg>
  </div>
);

const HomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [moduleProgress, setModuleProgress] = useState<ModuleProgress[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    const fetchProgress = async () => {
      try {
        const res = await api.get(`/modules/progress/${user.id}`);
        setModuleProgress(res.data);
      } catch (e) {
        console.warn("Could not fetch module progress", e);
      }
    };
    fetchProgress();
  }, [user?.id]);

  const isUnlocked = (moduleId: number) => {
    return moduleProgress.some(
      (p) => p.moduleNumber === moduleId && p.isComplete,
    );
  };

  const masteryItems = [
    {
      id: 1,
      title: "Syllable Matching",
      moduleNum: 1,
      route: "/mastery/1",
      icon: "🧩",
      bgGradient: "bg-gradient-to-b from-[#00B4D8] to-[#0077B6]",
      shadow: "shadow-[0_8px_0_#023E8A]",
    },
    {
      id: 2,
      title: "Word Matching",
      moduleNum: 2,
      route: "/mastery/2",
      icon: "💬",
      bgGradient: "bg-gradient-to-b from-[#E67E22] to-[#D35400]",
      shadow: "shadow-[0_8px_0_#873600]",
    },
    {
      id: 3,
      title: "Image Matching",
      moduleNum: 3,
      route: "/mastery/3",
      icon: "🖼️",
      bgGradient: "bg-gradient-to-b from-[#9B59B6] to-[#8E44AD]",
      shadow: "shadow-[0_8px_0_#4A235A]",
    },
    {
      id: 4,
      title: "Sentence Creation",
      moduleNum: 4,
      route: "/mastery/4",
      icon: "📖",
      bgGradient: "bg-gradient-to-b from-[#E74C3C] to-[#C0392B]",
      shadow: "shadow-[0_8px_0_#641E16]",
    },
  ];

  const handleMasteryClick = (item: (typeof masteryItems)[0]) => {
    if (isUnlocked(item.moduleNum)) {
      navigate(item.route);
    } else {
      setToastMessage(
        `Tapusin muna ang Module ${item.moduleNum} sa Pamana Trail upang mabuksan ang Mastery!`,
      );
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const headerStyle =
    "text-2xl md:text-3xl font-black text-white tracking-widest mb-3 uppercase [-webkit-text-stroke:1.5px_#1a2e05] [paint-order:stroke_fill] drop-shadow-[0_4px_0_#1a2e05]";

  return (
    <div
      className="min-h-screen p-6 md:p-10 bg-cover bg-center bg-no-repeat relative overflow-y-auto"
      style={{ backgroundImage: "url('/images/module-bg/modulebg2.png')" }}
    >
      <style>{`
        @keyframes home-bg-bird-glide {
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
        @keyframes home-bg-wing-front {
          0%, 100% {
            transform: rotate(-18deg) scaleY(1);
          }
          50% {
            transform: rotate(38deg) scaleY(0.75);
          }
        }
        @keyframes home-bg-wing-back {
          0%, 100% {
            transform: rotate(-10deg) scaleY(1);
          }
          50% {
            transform: rotate(32deg) scaleY(0.8);
          }
        }
        @keyframes home-bg-bird-bob {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-4px);
          }
        }
      `}</style>

      {/* Background Flying Birds */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-[1]">
        {BACKGROUND_BIRDS.map((bird) => (
          <BackgroundBird key={bird.id} bird={bird} />
        ))}
      </div>

      <div className="max-w-5xl mx-auto relative z-10 pt-6 md:pt-10 pb-8">
        {/* CHALLENGES IMAGE */}
        <div className="w-full flex justify-center mb-6 md:mb-8 -mt-4 md:-mt-6">
          <img
            src="/images/CH.png"
            alt="Challenges"
            className="w-[90%] max-w-[700px] object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.42)]"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 mb-10">
          {/* LEFT: Beginner - TRAIL MAP */}
          <div className="flex flex-col">
            <h2 className={headerStyle}>Beginner</h2>

            <div
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigate("/trail");
                }
              }}
              onClick={() => navigate("/trail")}
              className="relative w-full flex-1 min-h-[310px] md:min-h-[330px] rounded-[2rem] border-[6px] border-white shadow-[0_10px_0_#2E7D32,0_16px_24px_rgba(0,0,0,0.22)] overflow-hidden group transition-all duration-200 hover:-translate-y-1 hover:brightness-105 hover:shadow-[0_12px_0_#2E7D32,0_20px_28px_rgba(0,0,0,0.26)] active:translate-y-1 active:shadow-[0_4px_0_#2E7D32] cursor-pointer"
            >
              <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                style={{ backgroundImage: "url('/images/TrailMap1.jpg')" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/25" />

              {/* Shiny Highlight for Trail Map */}
              <div className="absolute top-3 left-4 w-24 h-6 bg-white/35 rounded-full blur-[2px] -rotate-12 pointer-events-none" />

              <div className="absolute top-4 left-0 w-full text-center z-10">
                <h3 className="text-3xl font-black text-white tracking-wider [-webkit-text-stroke:1.5px_#1a2e05] [paint-order:stroke_fill] drop-shadow-[0_3px_0_#1a2e05]">
                  TRAIL MAP
                </h3>
              </div>

              <div className="absolute bottom-5 left-0 w-full flex justify-center z-20">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate("/trail");
                  }}
                  className="relative flex items-center gap-2 bg-gradient-to-b from-[#66BB6A] to-[#4CAF50] text-white px-8 py-2.5 rounded-full border-4 border-white shadow-[0_6px_0_#2E7D32] hover:brightness-110 active:border-b-0 active:translate-y-1.5 active:shadow-none transition-all font-black text-xl tracking-wider overflow-hidden cursor-pointer"
                >
                  <div className="absolute top-1 left-3 w-12 h-2 bg-white/40 rounded-full blur-[1px] -rotate-12 pointer-events-none" />
                  <span className="relative z-10 flex items-center gap-2">
                    PLAY <Play className="w-5 h-5 fill-white" />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Mastery */}
          <div className="flex flex-col">
            <h2 className={headerStyle}>Mastery</h2>

            <div className="grid grid-cols-2 gap-4 h-full">
              {masteryItems.map((item) => {
                const unlocked = isUnlocked(item.moduleNum);
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => handleMasteryClick(item)}
                    className={cn(
                      "relative w-full h-[165px] md:h-[175px] rounded-[1.5rem] border-[5px] border-white flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all duration-200 group",
                      item.bgGradient,
                      item.shadow,
                      unlocked
                        ? "hover:-translate-y-1 hover:brightness-105 active:translate-y-1 active:shadow-none"
                        : "brightness-[0.72] saturate-75 active:translate-y-1",
                    )}
                  >
                    {/* Shiny Highlight (Top Left) */}
                    <div className="absolute top-2.5 left-3 w-14 h-5 bg-white/35 rounded-full blur-[1.5px] -rotate-12 pointer-events-none" />

                    <div
                      className={cn(
                        "absolute inset-0 transition-colors duration-300",
                        unlocked ? "bg-black/10" : "bg-black/45",
                      )}
                    />

                    {/* Subtle Glossy Top Sheen */}
                    <div className="absolute top-0 inset-x-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent pointer-events-none rounded-t-[1.1rem]" />

                    <div className="absolute top-2 right-2 z-20">
                      {unlocked ? (
                        <span className="bg-[#A8E6CF] text-[#1E5631] border-2 border-white px-2.5 py-0.5 rounded-full text-[10px] md:text-xs font-black uppercase tracking-wider shadow-sm flex items-center gap-1">
                          BUKAS{" "}
                          <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />
                        </span>
                      ) : (
                        <span className="bg-[#3E2723] text-white border-2 border-[#5D4037] px-2.5 py-0.5 rounded-full text-[10px] md:text-xs font-black uppercase tracking-wider shadow-sm flex items-center gap-1">
                          <img
                            src="/images/Lock.png"
                            alt="lock"
                            className="w-3 h-3 md:w-3.5 md:h-3.5 object-contain brightness-150"
                          />
                          LOCK
                        </span>
                      )}
                    </div>

                    <div className="relative z-10 flex items-center justify-center w-full px-4 gap-2 mt-2">
                      <div
                        className={cn(
                          "text-5xl md:text-6xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.75)] transition-transform duration-200",
                          unlocked
                            ? "group-hover:scale-105"
                            : "opacity-45 grayscale",
                        )}
                      >
                        {item.icon}
                      </div>

                      {unlocked && (
                        <div className="relative flex items-center justify-center w-12 h-12 md:w-14 md:h-14 rotate-12">
                          <Star className="absolute inset-0 w-full h-full text-yellow-400 fill-yellow-400 drop-shadow-md stroke-[#b45309] stroke-[2px]" />
                          <span className="relative z-10 text-white font-black text-xl md:text-2xl drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] mt-0.5">
                            {item.moduleNum}
                          </span>
                        </div>
                      )}

                      {!unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <img
                            src="/images/Lock.png"
                            alt="Locked"
                            className="w-16 h-16 md:w-20 md:h-20 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] transition-transform duration-200 group-hover:scale-105 brightness-150 contrast-125"
                          />
                        </div>
                      )}
                    </div>

                    <p className="text-white font-black text-sm md:text-base drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] z-10 text-center px-2 leading-tight mt-1">
                      {item.title}
                    </p>

                    <div className="absolute bottom-2 right-2 flex gap-0.5 z-10">
                      <Star
                        strokeWidth={2}
                        className={cn(
                          "w-4 h-4 drop-shadow-sm",
                          unlocked
                            ? "text-yellow-300 fill-yellow-400 stroke-[#b45309]"
                            : "text-gray-400 fill-gray-500/50 stroke-gray-600",
                        )}
                      />
                      <Star
                        strokeWidth={2}
                        className={cn(
                          "w-4 h-4 drop-shadow-sm",
                          unlocked
                            ? "text-yellow-300 fill-yellow-400 stroke-[#b45309]"
                            : "text-gray-400 fill-gray-500/50 stroke-gray-600",
                        )}
                      />
                      <Star
                        strokeWidth={2}
                        className={cn(
                          "w-4 h-4 drop-shadow-sm",
                          unlocked
                            ? "text-yellow-300 fill-yellow-400 stroke-[#b45309]"
                            : "text-gray-400 fill-gray-500/50 stroke-gray-600",
                        )}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* STORY Section */}
        <div className="w-full">
          <h2 className={headerStyle}>Story</h2>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("pamana_play_story"))}
            className="relative w-full bg-gradient-to-b from-[#00D2FF] via-[#00A8E8] to-[#0080C0] hover:brightness-105 border-[5px] border-white rounded-[2rem] p-2 md:p-3 flex items-center justify-between shadow-[0_10px_0_#005A9C,0_16px_24px_rgba(0,0,0,0.2)] hover:-translate-y-1 hover:shadow-[0_12px_0_#005A9C] active:translate-y-1 active:shadow-[0_4px_0_#005A9C] transition-all duration-200 ease-out group overflow-hidden cursor-pointer"
          >
            <div className="absolute top-3 left-6 w-32 h-6 bg-white/30 rounded-full blur-[2px] -rotate-6 pointer-events-none" />

            {/* Background Decorations */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[2rem]">
              <Star className="absolute top-2 left-[35%] w-5 h-5 md:w-6 md:h-6 text-yellow-400 fill-yellow-400 -rotate-12 opacity-80" />
              <Star className="absolute bottom-2 left-[45%] w-4 h-4 text-pink-400 fill-pink-400 rotate-45 opacity-80" />
              <Star className="absolute top-4 right-[35%] w-6 h-6 md:w-8 md:h-8 text-yellow-300 fill-yellow-300 rotate-12 opacity-90" />
              <Star className="absolute bottom-3 right-[25%] w-4 h-4 text-green-400 fill-green-400 -rotate-12 opacity-80" />
            </div>

            <div className="flex items-center gap-3 z-10 pl-1 md:pl-2">
              <img
                src="/images/BK.png"
                alt="Book Icon"
                className="w-12 h-12 md:w-16 md:h-16 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] -rotate-6 group-hover:scale-105 transition-transform"
              />
              <span
                className="text-2xl md:text-4xl font-black tracking-wide mt-1"
                style={{
                  color: "#ffffff",
                  WebkitTextStroke: "2px #005A9C",
                  paintOrder: "stroke fill",
                  textShadow: "0 4px 0 #005A9C",
                }}
              >
                Pamana Story
              </span>
            </div>

            <div className="ml-auto z-10 flex items-center gap-1 md:gap-2 pr-2 md:pr-4">
              <span
                className="text-2xl md:text-4xl font-black mt-1"
                style={{
                  color: "#ffffff",
                  WebkitTextStroke: "2px #005A9C",
                  paintOrder: "stroke fill",
                  textShadow: "0 4px 0 #005A9C",
                }}
              >
                GO
              </span>
              <Play className="w-8 h-8 md:w-10 md:h-10 text-white fill-white drop-shadow-[0_3px_0_#005A9C]" />
            </div>
          </button>
        </div>

                {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed top-24 right-4 md:right-8 z-50 pointer-events-none animate-in slide-in-from-right-5 fade-in duration-300">
            <div className="bg-[#FFFDF7] text-[#3A2718] px-5 py-4 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.3)] flex items-center gap-3 border-4 border-amber-300 border-b-[6px] border-b-amber-500 max-w-[90vw] md:max-w-md w-auto pointer-events-auto">
              <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-amber-600" />
              </div>
              <div className="flex flex-col text-left">
                <p className="font-black text-sm md:text-base text-[#2b5c3b] leading-tight">
                  {toastMessage}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;
