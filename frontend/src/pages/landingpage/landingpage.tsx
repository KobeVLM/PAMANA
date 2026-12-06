import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  BookOpen,
  Globe,
  Users,
  ChevronRight,
  Star,
  Leaf,
  Sparkle,
  Play,
  Award,
} from "lucide-react";

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [poppedSticker, setPoppedSticker] = useState<number | null>(null);

  // Redirect if already logged in
  if (user) {
    const dest = user.role === "PARENT" ? "/dashboard" : "/trail";
    return <Navigate to={dest} replace />;
  }

  // Reusable CSS filter to create the thick white sticker outline
  const stickerEffect =
    "[filter:drop-shadow(3px_0_0_#fff)_drop-shadow(-3px_0_0_#fff)_drop-shadow(0_3px_0_#fff)_drop-shadow(0_-3px_0_#fff)_drop-shadow(0_6px_4px_rgba(0,0,0,0.18))]";

  const triggerPop = (id: number) => {
    setPoppedSticker(id);
    setTimeout(() => setPoppedSticker(null), 500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#87CEEB] via-[#a3e4d7] to-[#98FB98] font-sans overflow-x-hidden relative selection:bg-[#FFC107] selection:text-[#5D4037]">
      {/* Custom Keyframe Animations for Game Feel */}
      <style>{`
        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-14px) rotate(4deg); }
        }
        @keyframes driftCloud {
          0% { transform: translateX(-10%); }
          50% { transform: translateX(10%); }
          100% { transform: translateX(-10%); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(-4deg) scale(1); }
          50% { transform: rotate(4deg) scale(1.06); }
        }
        .animate-float-slow { animation: floatSlow 4.5s ease-in-out infinite; }
        .animate-drift { animation: driftCloud 18s ease-in-out infinite; }
        .animate-wiggle:hover { animation: wiggle 0.5s ease-in-out infinite; }
      `}</style>

      {/* --- SKY CLOUDS & DECORATIVE GAME STICKERS --- */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Fluffy Cartoon Clouds */}
        <div className="absolute top-24 left-[5%] opacity-85 animate-drift">
          <div className="w-32 h-12 bg-white rounded-full relative shadow-sm">
            <div className="w-16 h-16 bg-white rounded-full absolute -top-8 left-4" />
            <div className="w-12 h-12 bg-white rounded-full absolute -top-5 right-4" />
          </div>
        </div>
        <div
          className="absolute top-44 right-[8%] opacity-80 animate-drift"
          style={{ animationDelay: "-6s" }}
        >
          <div className="w-40 h-14 bg-white rounded-full relative shadow-sm">
            <div className="w-20 h-20 bg-white rounded-full absolute -top-10 left-6" />
            <div className="w-14 h-14 bg-white rounded-full absolute -top-6 right-5" />
          </div>
        </div>

        {/* Interactive / Bouncy Stickers */}
        <button
          onClick={() => triggerPop(1)}
          aria-label="Floating Leaf"
          className={`pointer-events-auto cursor-pointer absolute top-[14%] left-[4%] transition-transform duration-300 ${
            poppedSticker === 1 ? "scale-150 rotate-45" : "hover:scale-125"
          }`}
        >
          <Leaf className="w-12 h-12 md:w-16 md:h-16 text-green-500 fill-green-400 stroke-white stroke-[2.5px] -rotate-45 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />
        </button>

        <button
          onClick={() => triggerPop(2)}
          aria-label="Floating Star"
          className={`pointer-events-auto cursor-pointer absolute top-[26%] left-[9%] transition-transform duration-300 ${
            poppedSticker === 2 ? "scale-150 -rotate-45" : "hover:scale-125"
          }`}
        >
          <Star
            className={`w-12 h-12 md:w-16 md:h-16 text-orange-500 fill-yellow-400 ${stickerEffect} -rotate-12 animate-pulse`}
          />
        </button>

        <Sparkle
          className="absolute top-[42%] left-[6%] w-8 h-8 text-white fill-white animate-ping"
          style={{ animationDuration: "3s" }}
        />

        {/* BOTTOM LEFT STICKERS */}
        <Star
          className={`absolute top-[65%] left-[5%] w-10 h-10 md:w-14 md:h-14 text-pink-600 fill-pink-400 ${stickerEffect} rotate-12 animate-bounce`}
          style={{ animationDuration: "3.5s" }}
        />
        <Leaf className="absolute bottom-[18%] left-[3%] w-14 h-14 md:w-20 md:h-20 text-emerald-600 fill-emerald-400 stroke-white stroke-[2.5px] rotate-90 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />

        {/* TOP RIGHT STICKERS */}
        <button
          onClick={() => triggerPop(3)}
          aria-label="Floating Star"
          className={`pointer-events-auto cursor-pointer absolute top-[15%] right-[5%] transition-transform duration-300 ${
            poppedSticker === 3 ? "scale-150 rotate-90" : "hover:scale-125"
          }`}
        >
          <Star
            className={`w-14 h-14 md:w-20 md:h-20 text-orange-500 fill-yellow-400 ${stickerEffect} rotate-12 animate-bounce`}
            style={{ animationDuration: "3s" }}
          />
        </button>

        <Leaf className="absolute top-[36%] right-[4%] w-14 h-14 md:w-20 md:h-20 text-green-600 fill-green-400 stroke-white stroke-[2.5px] -rotate-12 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />
        <Sparkle
          className="absolute top-[52%] right-[10%] w-10 h-10 text-yellow-200 fill-yellow-200 animate-pulse"
          style={{ animationDuration: "2s" }}
        />

        {/* BOTTOM RIGHT STICKERS */}
        <Star
          className={`absolute top-[68%] right-[6%] w-12 h-12 md:w-16 md:h-16 text-pink-600 fill-pink-400 ${stickerEffect} -rotate-12 animate-bounce`}
          style={{ animationDuration: "4.5s" }}
        />
        <Star
          className={`absolute bottom-[12%] right-[8%] w-10 h-10 text-orange-500 fill-yellow-400 ${stickerEffect} rotate-45 animate-pulse`}
        />
      </div>

      {/* --- FLOATING GAME HUD NAVIGATION BAR --- */}
      <nav className="fixed top-3 left-3 right-3 md:top-4 md:left-6 md:right-6 z-50">
        <div className="max-w-[1360px] mx-auto bg-white/80 backdrop-blur-md rounded-full border-4 border-white shadow-[0_6px_0_rgba(43,92,59,0.2)] px-4 sm:px-6">
          <div className="flex justify-between items-center h-16 md:h-20">
            {/* Logo Section */}
            <Link to="/" className="flex shrink-0 items-center group">
              <img
                src="/images/S-Logo.png"
                alt="S Logo"
                className="h-8 sm:h-10 md:h-12 w-auto object-contain drop-shadow-md z-10 relative group-hover:scale-110 transition-transform"
              />
              <img
                src="/images/W-Logo.png"
                alt="PAMANA Logo"
                className="h-10 sm:h-14 md:h-16 w-auto object-contain drop-shadow-md ml-1 sm:ml-2 group-hover:rotate-2 transition-transform"
              />
            </Link>

            {/* Desktop Pill Links */}
            <div className="hidden md:flex items-center space-x-3">
              <Link
                to="/about"
                className="px-5 py-2 rounded-full bg-[#e8f5e9] border-2 border-white text-[#2b5c3b] font-black text-lg hover:bg-[#FFC107] hover:text-[#5D4037] hover:-translate-y-0.5 transition-all shadow-sm"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                className="px-5 py-2 rounded-full bg-[#e8f5e9] border-2 border-white text-[#2b5c3b] font-black text-lg hover:bg-[#FFC107] hover:text-[#5D4037] hover:-translate-y-0.5 transition-all shadow-sm"
              >
                Contact
              </Link>
            </div>

            {/* Auth Buttons */}
            <div className="flex shrink-0 items-center space-x-2 sm:space-x-3">
              <Link
                to="/login"
                className="text-[#2b5c3b] bg-white/90 hover:bg-white border-2 border-[#2b5c3b]/20 rounded-full font-black transition-all whitespace-nowrap px-3.5 py-2 text-sm sm:px-5 sm:text-base shadow-[0_3px_0_rgba(43,92,59,0.15)] active:translate-y-0.5"
              >
                Log in
              </Link>
              <Link to="/register">
                <button className="whitespace-nowrap bg-gradient-to-b from-[#66BB6A] to-[#43A047] text-white px-4 py-2 text-sm sm:px-6 sm:py-2.5 sm:text-base md:text-lg rounded-full border-[3px] border-white shadow-[0_4px_0_#2E7D32] hover:brightness-110 hover:scale-105 active:translate-y-1 active:shadow-none transition-all font-black tracking-wide">
                  Sign Up
                </button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* --- HERO SECTION (GAME TITLE SCREEN) --- */}
      <section className="relative z-10 pt-32 pb-20 md:pt-44 md:pb-28 flex flex-col items-center justify-center text-center px-4">
        {/* "Discover Your Roots" Quest Ribbon */}
        <div className="inline-flex items-center gap-2.5 bg-gradient-to-r from-[#FFD54F] via-[#FFC107] to-[#FFB300] text-[#5D4037] rounded-full px-6 py-2.5 mb-7 border-4 border-white shadow-[0_6px_0_#D4A017] rotate-[-2deg] animate-wiggle cursor-default">
          <Star
            className="w-6 h-6 fill-[#5D4037] animate-spin"
            style={{ animationDuration: "8s" }}
          />
          <span className="text-sm md:text-base font-black uppercase tracking-widest">
            Discover Your Roots
          </span>
          <Star
            className="w-6 h-6 fill-[#5D4037] animate-spin"
            style={{ animationDuration: "8s" }}
          />
        </div>

        {/* Main Cartoon Game Title */}
        <h1 className="text-5xl sm:text-6xl md:text-8xl font-black text-white mb-6 leading-[1.08] tracking-wide [-webkit-text-stroke:3px_#1a2e05] [paint-order:stroke_fill] drop-shadow-[0_8px_0_#1a2e05]">
          Explore Your <br className="md:hidden" />
          <span className="text-[#FFC107] inline-block hover:scale-105 transition-transform">
            Filipino
          </span>{" "}
          Heritage
        </h1>

        {/* Lowered Speech-Bubble Subtitle Card */}
        <div className="relative max-w-2xl mx-auto mt-6 md:mt-10 mb-10">
          <p className="text-lg md:text-xl text-[#1a2e05] font-extrabold bg-white/90 px-7 py-5 rounded-[2rem] border-4 border-white shadow-[0_8px_0_rgba(26,46,5,0.15)] leading-relaxed">
            A world of interactive, Filipino Language learning awaits! Embark on
            an immersive journey through the rich tapestry of Philippine
            traditions.
          </p>
        </div>

        {/* Lowered Matching Chunky Arcade Hero Buttons */}
        <div className="flex flex-col sm:flex-row gap-5 justify-center items-center w-full max-w-2xl mx-auto mt-4 md:mt-6">
          <Link to="/register" className="w-full sm:w-auto">
            <button className="group w-full sm:min-w-[240px] h-16 sm:h-[68px] whitespace-nowrap flex items-center justify-center gap-3 bg-gradient-to-b from-[#FFB74D] via-[#FFA726] to-[#F57C00] text-white px-7 rounded-[1.75rem] border-4 border-white shadow-[0_8px_0_#E65100] hover:brightness-110 hover:-translate-y-1 active:translate-y-2 active:shadow-none transition-all font-black text-xl sm:text-2xl tracking-wider">
              <span className="bg-white/25 p-1.5 rounded-full shrink-0">
                <Play className="w-5 h-5 fill-white text-white" />
              </span>
              <span>Get Started</span>
              <ChevronRight className="w-6 h-6 stroke-[3.5] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>

          <Link to="/about" className="w-full sm:w-auto">
            <button className="group w-full sm:min-w-[240px] h-16 sm:h-[68px] whitespace-nowrap flex items-center justify-center gap-3 bg-gradient-to-b from-[#66BB6A] to-[#388E3C] text-white px-7 rounded-[1.75rem] border-4 border-white shadow-[0_8px_0_#1B5E20] hover:brightness-110 hover:-translate-y-1 active:translate-y-2 active:shadow-none transition-all font-black text-xl sm:text-2xl tracking-wider">
              <span>Learn More</span>
            </button>
          </Link>
        </div>
      </section>

      {/* --- ROLLING HILLS SVG DIVIDER --- */}
      <div className="relative z-10 w-full overflow-hidden leading-none -mb-1">
        <svg
          viewBox="0 0 1440 120"
          className="w-full h-14 sm:h-20 md:h-24 fill-white/65"
          preserveAspectRatio="none"
        >
          <path d="M0,64 C320,140 520,0 840,64 C1120,120 1320,30 1440,64 L1440,120 L0,120 Z" />
        </svg>
      </div>

      {/* --- FEATURES SECTION (GAME WORLD STAGES / THREE PILLARS) --- */}
      <section className="relative z-10 py-16 md:py-24 bg-white/65 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-[#4CAF50] text-white px-4 py-1.5 rounded-full border-2 border-white shadow-sm mb-3 font-black text-xs uppercase tracking-widest">
               World Map
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-wider [-webkit-text-stroke:2px_#1a2e05] [paint-order:stroke_fill] drop-shadow-[0_5px_0_#1a2e05]">
              Discover the Three Pillars
            </h2>
            <p className="text-[#2b5c3b] font-extrabold text-lg md:text-xl max-w-2xl mx-auto">
              Made for Grade 2 explorers—no Tagalog needed to start!
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-10">
            {/* Pillar 1: The Trail */}
            <div className="group relative bg-white rounded-[2.25rem] p-8 pt-10 shadow-[0_10px_0_#4CAF50] border-4 border-[#A5D6A7] hover:-translate-y-3 transition-all duration-300">
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-[#4CAF50] text-white font-black text-sm px-5 py-1.5 rounded-full border-4 border-white shadow-md uppercase tracking-wider">
                World 1
              </div>
              <div className="w-20 h-20 mx-auto bg-gradient-to-b from-green-300 to-green-500 rounded-3xl border-4 border-white shadow-[0_5px_0_#2E7D32] flex items-center justify-center mb-6 text-white group-hover:rotate-6 transition-transform">
                <BookOpen className="w-10 h-10 stroke-[2.75]" />
              </div>
              <h3 className="text-2xl font-black text-slate-800 mb-3 text-center">
                Pamana Trail
              </h3>
              <p className="text-slate-600 font-bold leading-relaxed text-center">
                Embark on a guided journey through different modules. Learn syllables, vocabulary, and sentence structures step-by-step to unlock new areas.
              </p>
            </div>

            {/* Pillar 2: Mastery */}
            <div className="group relative bg-white rounded-[2.25rem] p-8 pt-10 shadow-[0_10px_0_#0288D1] border-4 border-[#81D4FA] hover:-translate-y-3 transition-all duration-300">
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-[#0288D1] text-white font-black text-sm px-5 py-1.5 rounded-full border-4 border-white shadow-md uppercase tracking-wider">
                World 2
              </div>
              <div className="w-20 h-20 mx-auto bg-gradient-to-b from-sky-300 to-sky-500 rounded-3xl border-4 border-white shadow-[0_5px_0_#01579B] flex items-center justify-center mb-6 text-white group-hover:-rotate-6 transition-transform">
                <Globe className="w-10 h-10 stroke-[2.75]" />
              </div>
              <h3 className="text-2xl font-black text-slate-800 mb-3 text-center">
                Mastery Challenges
              </h3>
              <p className="text-slate-600 font-bold leading-relaxed text-center">
                Test your skills! Complete matching games, image recognition, and sentence creation challenges to prove you've mastered the words.
              </p>
            </div>

            {/* Pillar 3: The Story */}
            <div className="group relative bg-white rounded-[2.25rem] p-8 pt-10 shadow-[0_10px_0_#7B1FA2] border-4 border-[#CE93D8] hover:-translate-y-3 transition-all duration-300">
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-[#8E24AA] text-white font-black text-sm px-5 py-1.5 rounded-full border-4 border-white shadow-md uppercase tracking-wider">
                World 3
              </div>
              <div className="w-20 h-20 mx-auto bg-gradient-to-b from-purple-300 to-purple-500 rounded-3xl border-4 border-white shadow-[0_5px_0_#4A148C] flex items-center justify-center mb-6 text-white group-hover:rotate-6 transition-transform">
                <Users className="w-10 h-10 stroke-[2.75]" />
              </div>
              <h3 className="text-2xl font-black text-slate-800 mb-3 text-center">
                Pamana Story
              </h3>
              <p className="text-slate-600 font-bold leading-relaxed text-center">
                Join Lino and Liway as they uncover the beauty of Filipino heritage. Watch their journey unfold as you progress through the game.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- CTA SECTION (TREASURE QUEST BANNER) --- */}
      <section className="relative z-10 py-20 md:py-28 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-b from-[#FFD54F] to-[#FFC107] rounded-[3rem] p-10 md:p-16 border-8 border-white shadow-[0_14px_0_#D4A017] relative overflow-visible">
            {/* Floating Trophy / Star Badge on Top */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-20 h-20 bg-gradient-to-b from-[#FF9800] to-[#F57C00] rounded-full border-4 border-white shadow-[0_6px_0_#E65100] flex items-center justify-center">
              <Award className="w-10 h-10 text-white stroke-[2.5]" />
            </div>

            {/* Glossy top sheen */}
            <div className="absolute top-0 inset-x-4 h-1/2 bg-white/25 rounded-t-[2.25rem] pointer-events-none" />

            <h2 className="relative mt-4 text-5xl md:text-6xl font-black text-white mb-4 tracking-widest [-webkit-text-stroke:2.5px_#5D4037] [paint-order:stroke_fill] drop-shadow-[0_5px_0_#5D4037]">
              WIKA!
            </h2>
            <p className="relative text-[#5D4037] font-black text-lg md:text-2xl mb-10 max-w-xl mx-auto leading-snug">
              Start your heritage journey today and discover the beauty of the Filipino language.
            </p>
            <Link to="/register" className="relative inline-block">
              <button className="flex items-center gap-3 bg-gradient-to-b from-[#66BB6A] to-[#388E3C] text-white px-10 py-5 rounded-[1.75rem] border-4 border-white shadow-[0_8px_0_#1B5E20] hover:brightness-110 hover:scale-105 active:translate-y-2 active:shadow-none transition-all font-black text-xl md:text-2xl tracking-wider">
                <Star className="w-6 h-6 fill-yellow-300 text-yellow-300" />
                Begin Your Quest
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="relative z-10 border-t-4 border-white/70 py-8 bg-[#76d275]/60 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 text-center text-[#1a2e05] font-extrabold">
          <p>© 2024 PAMANA Heritage Quest. Appreciating Filipino Language.</p>
        </div>
      </footer>
    </div>
  );
};