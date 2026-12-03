import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { AppShell } from "@/components/layout/AppShell";
import api from "@/lib/api";
import { Lock, Volume2, Star, X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ModuleProgress } from "@/types";

interface ReviewItem {
  id: string;
  type: "pantig" | "salita" | "talasalitaan" | "pangungusap";
  text: string;
  subtext?: string;
  audioUrl: string;
  imageUrl?: string;
  isUnlocked: boolean;
  category?: string;
}

const TAB_META: Record<
  "pantig" | "salita" | "talasalitaan" | "pangungusap",
  { label: string; hint: string }
> = {
  pantig: { label: "pantig", hint: "Pumili ng letra para buksan ang kahon" },
  salita: { label: "salita", hint: "Pindutin ang salita para marinig" },
  talasalitaan: {
    label: "talasalitaan",
    hint: "Pindutin ang larawan at salita",
  },
  pangungusap: {
    label: "pangungusap",
    hint: "Pindutin para pakinggan ang pangungusap",
  },
};

export const ModulesPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playAudio } = useAudio();

  const [items, setItems] = useState<ReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "pantig" | "salita" | "talasalitaan" | "pangungusap"
  >("pantig");
  const [playingId, setPlayingId] = useState<string | null>(null);

  const [openCabinet, setOpenCabinet] = useState<{
    title: string;
    category: string;
  } | null>(null);

  useEffect(() => {
    const fetchAllData = async () => {
      if (!user?.id) return;
      setIsLoading(true);

      try {
        const progressRes = await api.get(`/modules/progress/${user?.id}`);
        const progress = (progressRes.data as ModuleProgress[]) || [];
        const unlockedModules = progress
          .filter((p) => p.isUnlocked)
          .map((p) => p.moduleNumber);

        const allItems: ReviewItem[] = [];

        // --- PANTIG (Module 1 Syllables) ---
        if (unlockedModules.includes(1)) {
          const consonants = [
            "b",
            "d",
            "g",
            "h",
            "k",
            "l",
            "m",
            "n",
            "ng",
            "p",
            "r",
            "s",
            "t",
            "w",
            "y",
          ];
          const vowels = ["a", "e", "i", "o", "u"];

          consonants.forEach((cons) => {
            vowels.forEach((vowel) => {
              const syllable = cons + vowel;
              allItems.push({
                id: `pantig-${syllable}`,
                type: "pantig",
                category: cons.toUpperCase(),
                text: `${cons.toUpperCase()} + ${vowel.toUpperCase()}`,
                subtext: `= ${syllable.toUpperCase()}`,
                audioUrl: `/audio/syllables/${syllable}.mp3`,
                isUnlocked: true,
              });
            });
          });
        }

        // --- SALITA (Module 2 Body Parts ONLY) ---
        if (unlockedModules.includes(2)) {
          const mod2Words = [
            "mata",
            "kamay",
            "ilong",
            "bibig",
            "tenga",
            "ulo",
            "paa",
            "likod",
            "tiyan",
            "noo",
          ];
          mod2Words.forEach((word) => {
            allItems.push({
              id: `salita-m2-${word}`,
              type: "salita",
              text: word,
              audioUrl: `/audio/words/${word}.mp3`,
              imageUrl: `/images/module2/${word}.png`,
              isUnlocked: true,
            });
          });
        }

        // --- TALASALITAAN (Module 3 Family & Home) ---
        if (unlockedModules.includes(3)) {
          const mod3Words = [
            "Nanay",
            "Tatay",
            "Lola",
            "Lolo",
            "Kuya",
            "Ate",
            "bahay",
            "kain",
            "tulog",
          ];
          mod3Words.forEach((word) => {
            allItems.push({
              id: `tal-m3-${word}`,
              type: "talasalitaan",
              text: word,
              audioUrl: `/audio/words/${word.toLowerCase()}.mp3`,
              imageUrl: `/images/module3/${word.toLowerCase()}.png`,
              isUnlocked: true,
            });
          });
        }

        // --- PANGUNGUSAP (Module 4) ---
        if (unlockedModules.includes(4)) {
          const sentences = [
            { id: "1", text: "Ako si Lolo" },
            { id: "2", text: "Kumain si Nanay" },
            { id: "3", text: "Malinis ang bahay" },
            { id: "4", text: "Bumasa si Ate" },
            { id: "5", text: "Uminom si Kuya" },
            { id: "6", text: "Saan si Lola?" },
            { id: "7", text: "Sino si Tatay?" },
            { id: "8", text: "Nasaan ang baso?" },
            { id: "9", text: "Kailan ka matutulog?" },
          ];

          sentences.forEach((s) => {
            allItems.push({
              id: `sentence-${s.id}`,
              type: "pangungusap",
              text: s.text,
              audioUrl: `/static/assets/audio/npc/sentence_${s.id}.mp3`,
              isUnlocked: true,
            });
          });
        }

        setItems(allItems);
      } catch (error) {
        console.error("Failed to load review data", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllData();
  }, [user?.id]);

  const filteredItems = items.filter((item) => item.type === activeTab);

  const consonantsList = [
    "B",
    "D",
    "G",
    "H",
    "K",
    "L",
    "M",
    "N",
    "NG",
    "P",
    "R",
    "S",
    "T",
    "W",
    "Y",
  ];

  const getCabinetItems = (consonant: string) => {
    return items.filter(
      (item) => item.type === "pantig" && item.category === consonant,
    );
  };

  const handlePlayAudio = (item: ReviewItem) => {
    if (!item.audioUrl) return;
    setPlayingId(item.id);

    playAudio(item.audioUrl, { fallbackText: item.text }).catch(() => {
      console.log("Audio failed, using TTS fallback");
      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.lang = "tl-PH";
      window.speechSynthesis.speak(utterance);
    });

    setTimeout(() => setPlayingId(null), 1500);
  };

  const getCardTheme = (tab: string) => {
    switch (tab) {
      case "pantig":
        return { bgImage: "url('/images/module-bg/m1_w.png')" };
      case "salita":
        return { bgImage: "url('/images/module-bg/m2_w.png')" };
      case "talasalitaan":
        return { bgImage: "url('/images/module-bg/m3_w.png')" };
      case "pangungusap":
        return { bgImage: "url('/images/module-bg/m4_w.png')" };
      default:
        return { bgImage: "none" };
    }
  };

  const currentTheme = getCardTheme(activeTab);

  return (
    <AppShell>
      {/* Preserved full-page background image */}
      <div
        className="relative w-full h-full overflow-y-auto bg-cover bg-center bg-no-repeat flex flex-col font-sans"
        style={{ backgroundImage: "url('/images/module-bg/modulebg.png')" }}
      >
        <div className="absolute inset-0 bg-black/15 pointer-events-none z-0" />

        {/* STICKY HEADER */}
        <div className="sticky top-0 z-40 pb-5 pt-3">
          <div className="relative w-full flex justify-between items-start px-4 md:px-6 min-h-[88px] pointer-events-none">
            <button
              type="button"
              onClick={() => navigate("/trail")}
              aria-label="Back to Pamana Trail"
              className="absolute left-6 md:left-24 top-4 pointer-events-auto cursor-pointer hover:scale-110 hover:-translate-y-1 active:scale-95 active:translate-y-0.5 transition-all duration-200 z-30"
            >
              <img
                src="/images/back_btn.png"
                alt="Back"
                className="h-10 md:h-12 w-auto object-contain drop-shadow-[0_6px_4px_rgba(0,0,0,0.5)]"
              />
            </button>

            <div className="absolute left-1/2 -translate-x-1/2 top-4 pointer-events-auto z-20">
              <img
                src="/images/module-bg/modules.png"
                alt="Aking Talasalitaan"
                className="h-[3.25rem] sm:h-14 md:h-[4.5rem] lg:h-20 w-auto object-contain drop-shadow-xl"
              />
            </div>
          </div>

          {/* Toy-like Tab Selector */}
          <div className="relative z-20 max-w-5xl mx-auto w-full px-4 mt-5 md:mt-7">
            <div className="flex gap-1.5 md:gap-2.5 bg-[#FFFDF7]/95 backdrop-blur-md p-2.5 rounded-[2rem] shadow-[0_8px_20px_rgba(0,0,0,0.25)] border-4 border-white">
              {(
                ["pantig", "salita", "talasalitaan", "pangungusap"] as const
              ).map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    type="button"
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "flex-1 py-3 md:py-3.5 px-2 rounded-2xl font-black text-xs sm:text-sm md:text-lg transition-all duration-150 capitalize tracking-wide border-2",
                      isActive
                        ? "bg-amber-400 text-[#4A2E14] border-white border-b-4 border-b-amber-600 shadow-md -translate-y-0.5"
                        : "bg-[#F4EAD8]/80 text-[#5C4328] border-transparent hover:bg-[#EFE1C6] active:translate-y-0.5",
                    )}
                  >
                    {TAB_META[tab].label}
                  </button>
                );
              })}
            </div>

            {/* Kid-friendly prompt strip */}
            <div className="mt-3.5 flex justify-center">
              <div className="inline-flex items-center gap-2 bg-[#FFFDF7]/95 text-[#2b5c3b] px-4 py-1.5 rounded-full text-xs md:text-sm font-black border-2 border-white shadow-sm">
                <Sparkles className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
                <span>{TAB_META[activeTab].hint}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="relative z-20 p-4 md:p-6 pt-3 max-w-5xl mx-auto w-full pb-24">
          {isLoading ? (
            <div className="flex flex-col justify-center items-center py-16 gap-4 bg-[#FFFDF7]/90 backdrop-blur-md rounded-[2.5rem] border-4 border-white max-w-md mx-auto shadow-xl">
              <div className="w-16 h-16 border-8 border-amber-200 border-t-orange-500 rounded-full animate-spin" />
              <p className="font-heading text-[#2b5c3b] font-black text-xl animate-pulse">
                Binubuksan ang aklat...
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-16 px-6 bg-[#FFFDF7]/90 backdrop-blur-md rounded-[2.5rem] border-4 border-white max-w-lg mx-auto shadow-xl">
              <div className="w-20 h-20 rounded-full bg-amber-100 border-4 border-amber-300 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-10 h-10 text-amber-600" />
              </div>
              <h3 className="font-heading font-black text-2xl text-[#2b5c3b] mb-2">
                Wala pang laman dito!
              </h3>
              <p className="text-[#5C4328] font-bold text-base md:text-lg">
                Magpatuloy sa pagsagot ng mga module para makapag-unlock ng mga
                bagong aralin.
              </p>
            </div>
          ) : activeTab === "pantig" ? (
            /* CABINET VIEW FOR PANTIG ONLY — retains /images/module-bg/m1_w.png */
            <div className="flex flex-wrap justify-center gap-4 md:gap-6 animate-in fade-in zoom-in duration-300 mt-2">
              {consonantsList.map((cons) => {
                const cabinetItems = getCabinetItems(cons);
                if (cabinetItems.length === 0) return null;

                return (
                  <button
                    type="button"
                    key={cons}
                    onClick={() =>
                      setOpenCabinet({
                        title: `Mga Pantig ng "${cons}"`,
                        category: cons,
                      })
                    }
                    style={{
                      backgroundImage: "url('/images/module-bg/m1_w.png')",
                    }}
                    className="group relative flex flex-col items-center justify-center w-[124px] md:w-[152px] h-[128px] md:h-[156px] rounded-[2rem] border-4 border-white/80 border-b-[8px] border-b-[#5c2e16] shadow-lg hover:-translate-y-2 hover:shadow-[0_15px_28px_rgba(0,0,0,0.35)] transition-all duration-200 active:translate-y-1 active:border-b-4 overflow-hidden bg-cover bg-center cursor-pointer"
                  >
                    <span className="absolute top-2.5 right-2.5 bg-amber-300 text-[#4A2E14] text-[10px] font-black px-2 py-0.5 rounded-full border border-white shadow-sm">
                      {cabinetItems.length}
                    </span>

                    <span
                      className="relative z-10 text-4xl md:text-5xl font-black text-white group-hover:scale-110 transition-transform"
                      style={{
                        WebkitTextStroke: "3px black",
                        paintOrder: "stroke fill",
                      }}
                    >
                      {cons}
                    </span>

                    <span className="relative z-10 mt-1.5 px-2.5 py-0.5 rounded-full bg-black/35 text-amber-200 font-black uppercase tracking-wider text-[10px] md:text-xs">
                      Buksan
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            /* GRID VIEW FOR SALITA, TALASALITAAN, PANGUNGUSAP — retains module-bg themes */
            <div className="flex flex-wrap justify-center gap-4 md:gap-6 mt-3">
              {filteredItems.map((item, index) => {
                const isPlaying = playingId === item.id;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    style={{
                      animationDelay: `${index * 30}ms`,
                      backgroundImage: currentTheme.bgImage,
                    }}
                    className={cn(
                      "group relative w-[144px] md:w-[174px] flex flex-col items-center justify-center p-4 pt-6 rounded-[2rem] transition-all duration-200 animate-in fade-in zoom-in fill-mode-both shadow-xl bg-cover bg-center border-4 border-white/80 border-b-[8px] border-b-[#5c2e16]",
                      "hover:-translate-y-2 hover:shadow-[0_15px_30px_rgba(0,0,0,0.4)] cursor-pointer",
                      isPlaying &&
                        "scale-105 border-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.75)]",
                    )}
                    onClick={() => handlePlayAudio(item)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handlePlayAudio(item);
                      }
                    }}
                  >
                    <div className="absolute -top-3 -right-2 bg-amber-300 text-[#4A2E14] rounded-full p-1.5 border-2 border-white shadow-[0_3px_0_#D4A017] z-10">
                      <Star className="w-4 h-4 fill-amber-500 text-amber-700" />
                    </div>

                    {item.imageUrl ? (
                      <div className="w-20 h-20 md:w-24 md:h-24 bg-[#FFFDF7] rounded-[1.3rem] flex items-center justify-center mb-3 border-4 border-white shadow-md overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.text}
                          className="w-full h-full object-cover drop-shadow-sm group-hover:scale-105 transition-transform"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display =
                              "none";
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-20 h-20 md:w-24 md:h-24 bg-[#FFFDF7] rounded-[1.3rem] flex items-center justify-center mb-3 border-4 border-white shadow-md">
                        <Volume2
                          className={cn(
                            "w-10 h-10 md:w-12 md:h-12",
                            isPlaying
                              ? "text-amber-500 animate-bounce"
                              : "text-[#2d5e3e]",
                          )}
                        />
                      </div>
                    )}

                    <div className="text-center w-full px-1">
                      <h3
                        className="font-black text-base md:text-xl leading-tight uppercase tracking-wide text-white"
                        style={{
                          WebkitTextStroke: "3px black",
                          paintOrder: "stroke fill",
                        }}
                      >
                        {item.text}
                      </h3>
                    </div>

                    <div
                      className={cn(
                        "mt-3 px-3 py-1.5 rounded-full transition-all shadow-md border-2 flex items-center gap-1 text-xs font-black",
                        isPlaying
                          ? "bg-amber-300 text-[#4A2E14] border-white animate-bounce"
                          : "bg-white text-[#2d5e3e] border-[#e3ebe0] group-hover:bg-amber-100",
                      )}
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Pakinggan</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* MODAL FOR PANTIG CABINET */}
      {openCabinet && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setOpenCabinet(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpenCabinet(null);
          }}
        >
          <div
            role="presentation"
            className="relative bg-[#FFFDF7] rounded-[2.75rem] p-6 md:p-9 max-w-2xl w-full shadow-[0_20px_50px_rgba(0,0,0,0.6)] border-8 border-[#a4cba9] transform scale-100"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpenCabinet(null)}
              aria-label="Close cabinet"
              className="absolute top-4 right-4 md:top-6 md:right-6 bg-[#f4f9f0] text-[#2d5e3e] hover:bg-red-500 hover:text-white p-2.5 rounded-full transition-all duration-200 z-50 shadow-md border-2 border-[#a4cba9] hover:border-red-600 active:scale-90 cursor-pointer"
            >
              <X className="w-6 h-6 stroke-[3] pointer-events-none" />
            </button>

            <div className="text-center mb-7 pr-8">
              <span className="inline-block px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black uppercase tracking-wider mb-2 border border-amber-300">
                Pantig Box
              </span>
              <h2 className="text-2xl md:text-4xl font-black text-[#2b5c3b] drop-shadow-sm font-heading">
                {openCabinet.title}
              </h2>
            </div>

            <div className="flex flex-wrap justify-center gap-4 md:gap-5">
              {getCabinetItems(openCabinet.category).map((item) => {
                const isPlaying = playingId === item.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayAudio(item);
                    }}
                    style={{
                      backgroundImage: "url('/images/module-bg/m1_w.png')",
                    }}
                    className={cn(
                      "flex flex-col items-center justify-center w-[124px] md:w-[144px] p-3 pt-4 rounded-[1.75rem] bg-cover bg-center border-4 border-white/80 border-b-[8px] border-b-[#5c2e16] hover:-translate-y-1 hover:shadow-lg cursor-pointer transition-all duration-200 active:translate-y-1 active:border-b-4",
                      isPlaying &&
                        "scale-105 shadow-[0_0_25px_rgba(251,191,36,0.85)] border-amber-300",
                    )}
                  >
                    <div className="w-14 h-14 bg-[#FFFDF7] rounded-[1.1rem] flex items-center justify-center mb-2.5 border-2 border-white shadow-sm">
                      <Volume2
                        className={cn(
                          "w-6 h-6",
                          isPlaying
                            ? "text-amber-500 animate-ping"
                            : "text-[#2d5e3e]",
                        )}
                      />
                    </div>

                    <span
                      className="text-xl md:text-2xl font-black text-white mb-0.5 text-center leading-tight"
                      style={{
                        WebkitTextStroke: "3px black",
                        paintOrder: "stroke fill",
                      }}
                    >
                      {item.text}
                    </span>
                    <span
                      className="text-sm md:text-base font-black text-amber-200 text-center"
                      style={{
                        WebkitTextStroke: "2px black",
                        paintOrder: "stroke fill",
                      }}
                    >
                      {item.subtext}
                    </span>

                    <div
                      className={cn(
                        "mt-2.5 px-2.5 py-1 rounded-full transition-colors shadow-md border-2 flex items-center gap-1 text-[11px] font-black",
                        isPlaying
                          ? "bg-amber-300 text-[#4A2E14] border-white animate-bounce"
                          : "bg-white text-[#2d5e3e] border-[#e3ebe0]",
                      )}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Bigkas</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};