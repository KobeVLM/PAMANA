import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  Star,
  Leaf,
  Sparkle,
  User,
  Lock,
  Play,
} from "lucide-react";

export const LoginPage: React.FC = () => {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state as {
    registeredUsername?: string;
    registeredEmail?: string;
    registeredPassword?: string;
    isNewRegistration?: boolean;
  } | null;

  const [username, setUsername] = useState(
    state?.registeredUsername || state?.registeredEmail || ""
  );
  const [password, setPassword] = useState(state?.registeredPassword || "");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [poppedSticker, setPoppedSticker] = useState<number | null>(null);

  // Reusable CSS filter to create the thick white sticker outline
  const stickerEffect =
    "[filter:drop-shadow(3px_0_0_#fff)_drop-shadow(-3px_0_0_#fff)_drop-shadow(0_3px_0_#fff)_drop-shadow(0_-3px_0_#fff)_drop-shadow(0_6px_4px_rgba(0,0,0,0.18))]";

  const triggerPop = (id: number) => {
    setPoppedSticker(id);
    setTimeout(() => setPoppedSticker(null), 500);
  };

  // If already logged in, redirect
  React.useEffect(() => {
    if (user) {
      const dest = user.role === "PARENT" ? "/dashboard" : "/home";
      navigate(dest, { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      await login(username.trim(), password);

      if (state?.isNewRegistration) {
        navigate("/home?new=true", { replace: true });
      } else {
        navigate("/home", { replace: true });
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(
        axiosErr?.response?.data?.message ??
          "Invalid username or password. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#87CEEB] to-[#98FB98] flex items-center justify-center p-4 py-20 relative overflow-hidden font-sans selection:bg-[#FFC107] selection:text-[#5D4037]">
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
        .animate-float-slow { animation: floatSlow 4.5s ease-in-out infinite; }
        .animate-drift { animation: driftCloud 18s ease-in-out infinite; }
      `}</style>

      {/* Chunky Game Back Button */}
      <button
        onClick={() => navigate("/")}
        className="fixed top-5 left-5 z-50 flex items-center gap-2 bg-white/90 hover:bg-white text-[#2b5c3b] font-black text-base sm:text-lg px-5 py-2.5 rounded-full border-4 border-white shadow-[0_5px_0_rgba(43,92,59,0.25)] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5 stroke-[3.5]" /> Back
      </button>

      {/* Decorative Clouds & Bouncy Game Stickers */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {/* Fluffy Cartoon Clouds */}
        <div className="absolute top-16 left-[6%] opacity-85 animate-drift">
          <div className="w-32 h-12 bg-white rounded-full relative shadow-sm">
            <div className="w-16 h-16 bg-white rounded-full absolute -top-8 left-4" />
            <div className="w-12 h-12 bg-white rounded-full absolute -top-5 right-4" />
          </div>
        </div>
        <div
          className="absolute top-32 right-[8%] opacity-80 animate-drift"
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
          className={`pointer-events-auto cursor-pointer absolute top-[22%] left-[8%] transition-transform duration-300 ${
            poppedSticker === 1 ? "scale-150 rotate-45" : "hover:scale-125"
          }`}
        >
          <Star
            className={`w-12 h-12 md:w-16 md:h-16 text-orange-500 fill-yellow-400 ${stickerEffect} -rotate-12 animate-pulse`}
          />
        </button>

        <Leaf className="hidden sm:block absolute bottom-[22%] left-[7%] w-14 h-14 md:w-16 md:h-16 text-emerald-600 fill-emerald-400 stroke-white stroke-[2.5px] rotate-45 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />

        <Sparkle
          className="absolute top-[48%] left-[12%] w-8 h-8 text-white fill-white animate-ping"
          style={{ animationDuration: "3s" }}
        />

        {/* Right Stickers */}
        <button
          type="button"
          onClick={() => triggerPop(2)}
          aria-label="Floating Leaf"
          className={`pointer-events-auto cursor-pointer absolute top-[20%] right-[9%] transition-transform duration-300 ${
            poppedSticker === 2 ? "scale-150 -rotate-45" : "hover:scale-125"
          }`}
        >
          <Leaf className="w-12 h-12 md:w-16 md:h-16 text-green-500 fill-green-400 stroke-white stroke-[2.5px] -rotate-12 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />
        </button>

        <Star
          className={`hidden sm:block absolute bottom-[25%] right-[8%] w-12 h-12 md:w-16 md:h-16 text-pink-600 fill-pink-400 ${stickerEffect} rotate-12 animate-bounce`}
          style={{ animationDuration: "4s" }}
        />

        <Sparkle
          className="absolute top-[55%] right-[14%] w-8 h-8 text-yellow-200 fill-yellow-200 animate-pulse"
          style={{ animationDuration: "2.5s" }}
        />
      </div>

      {/* Main Game Login Card */}
      <div className="relative z-10 w-full max-w-md mt-4">

        {/* Card Container */}
        <div className="bg-white/95 backdrop-blur-md border-4 border-white rounded-[2.5rem] p-7 sm:p-10 pt-10 shadow-[0_12px_0_rgba(43,92,59,0.22)] relative overflow-hidden">
          {/* Glossy Top Sheen */}
          <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-white/70 to-transparent pointer-events-none rounded-t-[2.5rem]" />

          <div className="relative z-10">
            {/* Logo & Cartoon Heading */}
            <div className="flex flex-col items-center mb-7 text-center">
              <div className="p-2.5 bg-gradient-to-b from-[#e8f5e9] to-[#c8e6c9] rounded-3xl border-4 border-white shadow-[0_5px_0_rgba(43,92,59,0.15)] mb-4 hover:scale-105 transition-transform">
                <img
                  src="/images/S-Logo.png"
                  alt="PAMANA Logo"
                  className="h-16 sm:h-20 object-contain drop-shadow-md"
                />
              </div>

              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-wide [-webkit-text-stroke:2px_#1a2e05] [paint-order:stroke_fill] drop-shadow-[0_4px_0_#1a2e05]">
                Welcome Back!
              </h1>
              <p className="text-[#2b5c3b] font-extrabold text-sm sm:text-base mt-2 bg-[#e8f5e9] px-4 py-1.5 rounded-full border-2 border-white">
                Log in to continue your quest.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="username"
                  className="text-xs sm:text-sm text-[#2b5c3b] font-black uppercase tracking-wider ml-2 flex items-center gap-1.5"
                >
                  <User className="w-4 h-4 stroke-[3]" />
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  placeholder="e.g. adventurer_juan"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full p-4 bg-[#f1f8e9] rounded-2xl text-slate-800 placeholder:text-slate-400 font-extrabold focus:outline-none focus:bg-white focus:ring-4 focus:ring-[#4CAF50]/30 transition-all border-[3px] border-[#c5e1a5] focus:border-[#4CAF50] shadow-inner"
                  autoComplete="username"
                  disabled={isLoading}
                />
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="text-xs sm:text-sm text-[#2b5c3b] font-black uppercase tracking-wider ml-2 flex items-center gap-1.5"
                >
                  <Lock className="w-4 h-4 stroke-[3]" />
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-4 bg-[#f1f8e9] rounded-2xl text-slate-800 placeholder:text-slate-400 font-extrabold focus:outline-none focus:bg-white focus:ring-4 focus:ring-[#4CAF50]/30 transition-all border-[3px] border-[#c5e1a5] focus:border-[#4CAF50] shadow-inner pr-12"
                    autoComplete="current-password"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-xl bg-white/80 text-[#2b5c3b] hover:bg-[#FFC107] hover:text-[#5D4037] transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5 stroke-[2.5]" />
                    ) : (
                      <Eye className="w-5 h-5 stroke-[2.5]" />
                    )}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3.5 bg-red-100 border-[3px] border-red-300 rounded-2xl shadow-sm">
                  <p className="text-red-600 font-extrabold text-sm text-center">
                    {error}
                  </p>
                </div>
              )}

              {/* Chunky Arcade Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-3 flex items-center justify-center gap-3 bg-gradient-to-b from-[#66BB6A] to-[#43A047] text-white py-4 rounded-[1.5rem] border-4 border-white shadow-[0_7px_0_#2E7D32] hover:brightness-110 hover:-translate-y-0.5 active:translate-y-1.5 active:shadow-none transition-all font-black text-xl tracking-wider disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin" />
                    Loading...
                  </span>
                ) : (
                  <>
                    <span className="bg-white/25 p-1 rounded-full">
                      <Play className="w-5 h-5 fill-white text-white" />
                    </span>
                    <span>LOG IN</span>
                  </>
                )}
              </button>
            </form>

            {/* Register link */}
            <p className="text-center text-slate-600 font-bold mt-6 text-sm sm:text-base">
              Don&apos;t have an account?{" "}
              <Link
                to="/register"
                className="inline-block text-[#2E7D32] font-black hover:text-[#1B5E20] underline decoration-2 underline-offset-4 transition-colors"
              >
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};