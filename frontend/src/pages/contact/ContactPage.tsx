import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  MessageSquare,
  Send,
  Check,
  Star,
  Leaf,
  Sparkle,
  User,
  AtSign,
  MessageCircle,
} from "lucide-react";

export const ContactPage: React.FC = () => {
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);
  const [poppedSticker, setPoppedSticker] = useState<number | null>(null);

  // Reusable CSS filter to create the thick white sticker outline
  const stickerEffect =
    "[filter:drop-shadow(3px_0_0_#fff)_drop-shadow(-3px_0_0_#fff)_drop-shadow(0_3px_0_#fff)_drop-shadow(0_-3px_0_#fff)_drop-shadow(0_6px_4px_rgba(0,0,0,0.18))]";

  const triggerPop = (id: number) => {
    setPoppedSticker(id);
    setTimeout(() => setPoppedSticker(null), 500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => setSent(false), 3000);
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
      <div className="max-w-3xl mx-auto mt-14 md:mt-16 pb-12 relative z-10">
        {/* Header Section */}
        <div className="text-center mb-10">
          {/* Quest Ribbon */}
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[#FFD54F] via-[#FFC107] to-[#FFB300] text-[#5D4037] rounded-full px-5 py-2 mb-5 border-4 border-white shadow-[0_5px_0_#D4A017] rotate-[-2deg] animate-wiggle cursor-default">
            <MessageCircle className="w-5 h-5 stroke-[2.75]" />
            <span className="text-xs sm:text-sm font-black uppercase tracking-widest">
              Say Hello
            </span>
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-white mb-6 tracking-wider [-webkit-text-stroke:2.5px_#1a2e05] [paint-order:stroke_fill] drop-shadow-[0_7px_0_#1a2e05]">
            Contact <span className="text-[#FFC107]">Us</span>
          </h1>

          <div className="inline-block max-w-2xl">
            <p className="text-lg md:text-xl text-[#1a2e05] font-extrabold bg-white/90 px-7 py-4 rounded-[2rem] border-4 border-white shadow-[0_8px_0_rgba(26,46,5,0.15)]">
              Have questions? We&apos;d love to hear from you!
            </p>
          </div>
        </div>

        {/* Contact Channel Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-10">
          <div className="group bg-white/95 backdrop-blur-md rounded-[2.25rem] p-6 border-4 border-white shadow-[0_10px_0_#0288D1] flex items-center gap-4 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-sky-50/70 to-transparent pointer-events-none" />
            <div className="relative z-10 w-16 h-16 bg-gradient-to-b from-[#40C4FF] to-[#00B0FF] rounded-2xl border-4 border-white shadow-[0_4px_0_#01579B] flex items-center justify-center shrink-0 text-white group-hover:rotate-6 transition-transform">
              <Mail className="w-8 h-8 stroke-[2.5]" />
            </div>
            <div className="relative z-10">
              <p className="font-black text-slate-800 text-xl">Email Us</p>
              <p className="font-extrabold text-slate-500">
                support@pamana.com
              </p>
            </div>
          </div>

          <div className="group bg-white/95 backdrop-blur-md rounded-[2.25rem] p-6 border-4 border-white shadow-[0_10px_0_#2E7D32] flex items-center gap-4 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-green-50/70 to-transparent pointer-events-none" />
            <div className="relative z-10 w-16 h-16 bg-gradient-to-b from-[#66BB6A] to-[#4CAF50] rounded-2xl border-4 border-white shadow-[0_4px_0_#1B5E20] flex items-center justify-center shrink-0 text-white group-hover:-rotate-6 transition-transform">
              <MessageSquare className="w-8 h-8 stroke-[2.5]" />
            </div>
            <div className="relative z-10">
              <p className="font-black text-slate-800 text-xl">Message Us</p>
              <p className="font-extrabold text-slate-500">
                Facebook &amp; Instagram
              </p>
            </div>
          </div>
        </div>

        {/* Game Message Board Card */}
        <div className="bg-white/95 backdrop-blur-md rounded-[2.5rem] p-7 sm:p-8 md:p-10 border-4 border-white shadow-[0_12px_0_rgba(43,92,59,0.22)] relative overflow-hidden">
          {/* Glossy Top Sheen */}
          <div className="absolute top-0 inset-x-0 h-1/4 bg-gradient-to-b from-white/70 to-transparent pointer-events-none rounded-t-[2.5rem]" />

          <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label
                  htmlFor="contact-name"
                  className="text-xs sm:text-sm font-black text-[#2b5c3b] uppercase tracking-wider ml-2 flex items-center gap-1.5"
                >
                  <User className="w-4 h-4 stroke-[3]" />
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  placeholder="Your name"
                  className="w-full p-4 bg-[#f1f8e9] rounded-2xl text-slate-800 placeholder:text-slate-400 font-extrabold border-[3px] border-[#c5e1a5] focus:bg-white focus:border-[#4CAF50] focus:outline-none focus:ring-4 focus:ring-[#4CAF50]/30 shadow-inner transition-all"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-email"
                  className="text-xs sm:text-sm font-black text-[#2b5c3b] uppercase tracking-wider ml-2 flex items-center gap-1.5"
                >
                  <AtSign className="w-4 h-4 stroke-[3]" />
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  placeholder="your@email.com"
                  className="w-full p-4 bg-[#f1f8e9] rounded-2xl text-slate-800 placeholder:text-slate-400 font-extrabold border-[3px] border-[#c5e1a5] focus:bg-white focus:border-[#4CAF50] focus:outline-none focus:ring-4 focus:ring-[#4CAF50]/30 shadow-inner transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="contact-message"
                className="text-xs sm:text-sm font-black text-[#2b5c3b] uppercase tracking-wider ml-2 flex items-center gap-1.5"
              >
                <MessageSquare className="w-4 h-4 stroke-[3]" />
                Message
              </label>
              <textarea
                id="contact-message"
                required
                placeholder="How can we help you?"
                rows={4}
                className="w-full p-4 bg-[#f1f8e9] rounded-2xl text-slate-800 placeholder:text-slate-400 font-extrabold border-[3px] border-[#c5e1a5] focus:bg-white focus:border-[#4CAF50] focus:outline-none focus:ring-4 focus:ring-[#4CAF50]/30 shadow-inner transition-all resize-none"
              />
            </div>

            <button
              type="submit"
              className={`w-full py-4 rounded-[1.5rem] border-4 border-white transition-all font-black text-xl tracking-wider flex items-center justify-center gap-2.5 cursor-pointer ${
                sent
                  ? "bg-gradient-to-b from-[#FFD54F] to-[#FFC107] text-[#5D4037] shadow-[0_6px_0_#D4A017]"
                  : "bg-gradient-to-b from-[#66BB6A] to-[#388E3C] text-white shadow-[0_8px_0_#1B5E20] hover:brightness-110 hover:-translate-y-0.5 active:translate-y-2 active:shadow-none"
              }`}
            >
              {sent ? (
                <>
                  <Check className="w-6 h-6 stroke-[3.5]" /> Sent Successfully!
                </>
              ) : (
                <>
                  <Send className="w-6 h-6 stroke-[3]" /> Send Message
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};