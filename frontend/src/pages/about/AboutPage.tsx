import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Star,
  Heart,
  Shield,
  Leaf,
  Sparkle,
  BookOpen,
} from "lucide-react";

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();
  const [poppedSticker, setPoppedSticker] = useState<number | null>(null);

  // Reusable CSS filter to create the thick white sticker outline
  const stickerEffect =
    "[filter:drop-shadow(3px_0_0_#fff)_drop-shadow(-3px_0_0_#fff)_drop-shadow(0_3px_0_#fff)_drop-shadow(0_-3px_0_#fff)_drop-shadow(0_6px_4px_rgba(0,0,0,0.18))]";

  const triggerPop = (id: number) => {
    setPoppedSticker(id);
    setTimeout(() => setPoppedSticker(null), 500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#87CEEB] to-[#98FB98] p-4 sm:p-6 md:p-12 relative overflow-x-hidden overflow-y-auto font-sans selection:bg-[#FFC107] selection:text-[#5D4037]">
      {/* Custom Keyframe Animations */}
      <style>{`
        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-12px) rotate(4deg); }
        }
        @keyframes driftCloud {
          0% { transform: translateX(-8%); }
          50% { transform: translateX(8%); }
          100% { transform: translateX(-8%); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(-2deg) scale(1); }
          50% { transform: rotate(2deg) scale(1.04); }
        }
        .animate-float-slow { animation: floatSlow 4.5s ease-in-out infinite; }
        .animate-drift { animation: driftCloud 18s ease-in-out infinite; }
        .animate-wiggle:hover { animation: wiggle 0.5s ease-in-out infinite; }
      `}</style>

      {/* Chunky Game Back Button */}
      <button
        onClick={() => navigate("/")}
        className="fixed top-4 left-4 md:top-6 md:left-6 z-50 flex items-center gap-2 bg-white/90 hover:bg-white text-[#2b5c3b] font-black text-base md:text-lg px-4 py-2 md:px-5 md:py-2.5 rounded-full border-4 border-white shadow-[0_5px_0_rgba(43,92,59,0.25)] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5 md:w-6 md:h-6 stroke-[3.5]" /> Back
      </button>

      {/* Decorative Clouds & Bouncy Game Stickers */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {/* Fluffy Cartoon Clouds */}
        <div className="absolute top-16 left-[5%] opacity-85 animate-drift">
          <div className="w-32 h-12 bg-white rounded-full relative shadow-sm">
            <div className="w-16 h-16 bg-white rounded-full absolute -top-8 left-4" />
            <div className="w-12 h-12 bg-white rounded-full absolute -top-5 right-4" />
          </div>
        </div>
        <div
          className="absolute top-28 right-[6%] opacity-80 animate-drift"
          style={{ animationDelay: "-6s" }}
        >
          <div className="w-36 h-12 bg-white rounded-full relative shadow-sm">
            <div className="w-16 h-16 bg-white rounded-full absolute -top-8 left-6" />
            <div className="w-12 h-12 bg-white rounded-full absolute -top-5 right-5" />
          </div>
        </div>

        {/* Left Stickers */}
        <button
          type="button"
          onClick={() => triggerPop(1)}
          aria-label="Floating Star"
          className={`pointer-events-auto cursor-pointer absolute top-[22%] left-[4%] transition-transform duration-300 ${
            poppedSticker === 1 ? "scale-150 rotate-45" : "hover:scale-125"
          }`}
        >
          <Star
            className={`w-12 h-12 md:w-16 md:h-16 text-orange-500 fill-yellow-400 ${stickerEffect} -rotate-12 animate-pulse`}
          />
        </button>

        <Leaf className="hidden lg:block absolute bottom-[22%] left-[4%] w-16 h-16 text-emerald-600 fill-emerald-400 stroke-white stroke-[2.5px] rotate-45 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />

        <Sparkle
          className="absolute top-[48%] left-[7%] w-8 h-8 text-white fill-white animate-ping"
          style={{ animationDuration: "3s" }}
        />

        {/* Right Stickers */}
        <button
          type="button"
          onClick={() => triggerPop(2)}
          aria-label="Floating Leaf"
          className={`pointer-events-auto cursor-pointer absolute top-[18%] right-[5%] transition-transform duration-300 ${
            poppedSticker === 2 ? "scale-150 -rotate-45" : "hover:scale-125"
          }`}
        >
          <Leaf className="w-12 h-12 md:w-16 md:h-16 text-green-500 fill-green-400 stroke-white stroke-[2.5px] -rotate-12 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />
        </button>

        <Star
          className={`hidden lg:block absolute bottom-[24%] right-[5%] w-14 h-14 text-pink-600 fill-pink-400 ${stickerEffect} rotate-12 animate-bounce`}
          style={{ animationDuration: "4s" }}
        />

        <Sparkle
          className="absolute top-[52%] right-[8%] w-8 h-8 text-yellow-200 fill-yellow-200 animate-pulse"
          style={{ animationDuration: "2.5s" }}
        />
      </div>

      {/* Main Content Container */}
      <div className="max-w-4xl mx-auto mt-14 md:mt-16 pb-12 relative z-10">
        {/* Header Section */}
        <div className="text-center mb-12">
          {/* Quest Ribbon */}
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[#FFD54F] via-[#FFC107] to-[#FFB300] text-[#5D4037] rounded-full px-5 py-2 mb-5 border-4 border-white shadow-[0_5px_0_#D4A017] rotate-[-2deg] animate-wiggle cursor-default">
            <BookOpen className="w-5 h-5 stroke-[2.75]" />
            <span className="text-xs sm:text-sm font-black uppercase tracking-widest">
              Our Story
            </span>
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-white mb-6 tracking-wider [-webkit-text-stroke:2.5px_#1a2e05] [paint-order:stroke_fill] drop-shadow-[0_7px_0_#1a2e05]">
            About <span className="text-[#FFC107]">PAMANA</span>
          </h1>

          <div className="inline-block max-w-2xl">
            <p className="text-lg sm:text-xl text-[#1a2e05] font-extrabold bg-white/90 px-7 py-4 rounded-[2rem] border-4 border-white shadow-[0_8px_0_rgba(26,46,5,0.15)]">
              Preserving the Filipino Language, One Quest at a Time.
            </p>
          </div>
        </div>

        {/* Game Story Cards Stack */}
        <div className="space-y-8 text-slate-700 text-base sm:text-lg leading-relaxed font-bold">
          {/* Card 1: Our Mission */}
          <div className="group bg-white/95 backdrop-blur-md rounded-[2.25rem] p-6 sm:p-8 md:p-10 shadow-[0_10px_0_#4CAF50] border-4 border-white hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-green-50/70 to-transparent pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-b from-green-300 to-green-500 rounded-3xl border-4 border-white shadow-[0_5px_0_#2E7D32] flex items-center justify-center shrink-0 text-white group-hover:rotate-6 transition-transform">
                <Star className="w-8 h-8 sm:w-10 sm:h-10 fill-white stroke-[2.5]" />
              </div>
              <div>
                <span className="inline-block bg-green-100 text-green-700 font-black text-xs uppercase tracking-widest px-3 py-1 rounded-full mb-2">
                  Chapter 1
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-800 mb-2">
                  Our Mission
                </h2>
                <p className="text-slate-600 font-bold">
                  PAMANA (Philippine Indigenous and Modern Arts for Nurturing
                  Appreciation) was born out of a simple goal: to make learning
                  the Filipino language fun, interactive, and deeply rooted in
                  our rich cultural heritage. We believe that language is the
                  key to understanding our identity.
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Why We Built This */}
          <div className="group bg-white/95 backdrop-blur-md rounded-[2.25rem] p-6 sm:p-8 md:p-10 shadow-[0_10px_0_#0288D1] border-4 border-white hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-sky-50/70 to-transparent pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-b from-sky-300 to-sky-500 rounded-3xl border-4 border-white shadow-[0_5px_0_#01579B] flex items-center justify-center shrink-0 text-white group-hover:-rotate-6 transition-transform">
                <Shield className="w-8 h-8 sm:w-10 sm:h-10 fill-white/30 stroke-[2.5]" />
              </div>
              <div>
                <span className="inline-block bg-sky-100 text-sky-700 font-black text-xs uppercase tracking-widest px-3 py-1 rounded-full mb-2">
                  Chapter 2
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-800 mb-2">
                  Why We Built This
                </h2>
                <p className="text-slate-600 font-bold">
                  Many children growing up today struggle to connect with their
                  roots. Traditional methods of learning can be boring. We
                  gamified the experience—turning vocabulary, grammar, and
                  culture into an epic quest. With Lino and Liway as your
                  guides, every lesson becomes an adventure.
                </p>
              </div>
            </div>
          </div>

          {/* Card 3: For Every Learner */}
          <div className="group bg-white/95 backdrop-blur-md rounded-[2.25rem] p-6 sm:p-8 md:p-10 shadow-[0_10px_0_#EC407A] border-4 border-white hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-pink-50/70 to-transparent pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-b from-pink-300 to-pink-500 rounded-3xl border-4 border-white shadow-[0_5px_0_#AD1457] flex items-center justify-center shrink-0 text-white group-hover:rotate-6 transition-transform">
                <Heart className="w-8 h-8 sm:w-10 sm:h-10 fill-white stroke-[2.5]" />
              </div>
              <div>
                <span className="inline-block bg-pink-100 text-pink-700 font-black text-xs uppercase tracking-widest px-3 py-1 rounded-full mb-2">
                  Chapter 3
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-800 mb-2">
                  For Every Learner
                </h2>
                <p className="text-slate-600 font-bold">
                  Whether you are a young learner exploring words for the first
                  time, or a parent helping your child connect with their
                  heritage, PAMANA is designed to bring families together
                  through the beauty of the Filipino language.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};