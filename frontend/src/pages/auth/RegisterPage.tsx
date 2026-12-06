import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  ShieldCheck,
  Play,
  Users,
  Sparkles,
} from "lucide-react";
import { AdventurerOnboardingModal } from "@/components/auth/AdventurerOnboardingModal";

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"LEARNER" | "PARENT">("LEARNER");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [poppedSticker, setPoppedSticker] = useState<number | null>(null);

  // Reusable CSS filter to create the thick white sticker outline
  const stickerEffect =
    "[filter:drop-shadow(3px_0_0_#fff)_drop-shadow(-3px_0_0_#fff)_drop-shadow(0_3px_0_#fff)_drop-shadow(0_-3px_0_#fff)_drop-shadow(0_6px_4px_rgba(0,0,0,0.18))]";

  const triggerPop = (id: number) => {
    setPoppedSticker(id);
    setTimeout(() => setPoppedSticker(null), 500);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      newErrors.username = "Username is required.";
    } else if (!/^[a-zA-Z0-9_]{3,30}$/.test(trimmedUsername)) {
      if (trimmedUsername.length < 3) {
        newErrors.username = "Username must be at least 3 characters.";
      } else if (trimmedUsername.length > 30) {
        newErrors.username = "Username cannot exceed 30 characters.";
      } else {
        newErrors.username =
          "Username can only contain letters, numbers, and underscores.";
      }
    }

    if (!password) {
      newErrors.password = "Password is required.";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    return newErrors;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setIsOnboardingOpen(true);
  };

  const handleCompleteRegistration = async (data: {
    name: string;
    gender: "Lalaki" | "Babae";
  }) => {
    setIsLoading(true);
    setErrors({});

    try {
      await register(
        username.trim(),
        password,
        role,
        data.name.trim(),
        data.gender
      );
      setIsOnboardingOpen(false);

      navigate("/login", {
        state: {
          registeredUsername: username.trim(),
          registeredPassword: password,
          isNewRegistration: true,
        },
      });
    } catch (err: unknown) {
      setIsOnboardingOpen(false);
      const axiosErr = err as {
        response?: { status?: number; data?: { message?: string } };
      };
      if (
        axiosErr?.response?.status === 409 ||
        axiosErr?.response?.data?.message?.toLowerCase().includes("username")
      ) {
        setErrors({
          general: "That username is already registered. Please choose another.",
        });
      } else {
        const msg =
          axiosErr?.response?.data?.message ??
          "An error occurred. Please try again.";
        setErrors({ general: msg });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#87CEEB] to-[#98FB98] flex items-center justify-center p-3 sm:p-4 py-16 sm:py-20 relative overflow-hidden font-sans selection:bg-[#FFC107] selection:text-[#5D4037]">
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
        className="fixed top-4 left-4 md:top-5 md:left-5 z-50 flex items-center gap-2 bg-white/90 hover:bg-white text-[#2b5c3b] font-black text-sm sm:text-base md:text-lg px-4 py-2 sm:px-5 sm:py-2.5 rounded-full border-4 border-white shadow-[0_5px_0_rgba(43,92,59,0.25)] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5 stroke-[3.5]" /> Back
      </button>

      {/* Decorative Clouds & Bouncy Game Stickers */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {/* Fluffy Cartoon Clouds */}
        <div className="absolute top-14 left-[5%] opacity-85 animate-drift">
          <div className="w-32 h-12 bg-white rounded-full relative shadow-sm">
            <div className="w-16 h-16 bg-white rounded-full absolute -top-8 left-4" />
            <div className="w-12 h-12 bg-white rounded-full absolute -top-5 right-4" />
          </div>
        </div>
        <div
          className="absolute top-28 right-[7%] opacity-80 animate-drift"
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
          className={`pointer-events-auto cursor-pointer absolute top-[20%] left-[7%] transition-transform duration-300 ${
            poppedSticker === 1 ? "scale-150 rotate-45" : "hover:scale-125"
          }`}
        >
          <Star
            className={`w-12 h-12 md:w-16 md:h-16 text-orange-500 fill-yellow-400 ${stickerEffect} -rotate-12 animate-pulse`}
          />
        </button>

        <Leaf className="hidden sm:block absolute bottom-[20%] left-[6%] w-14 h-14 md:w-16 md:h-16 text-emerald-600 fill-emerald-400 stroke-white stroke-[2.5px] rotate-45 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />

        <Sparkle
          className="absolute top-[46%] left-[11%] w-8 h-8 text-white fill-white animate-ping"
          style={{ animationDuration: "3s" }}
        />

        {/* Right Stickers */}
        <button
          type="button"
          onClick={() => triggerPop(2)}
          aria-label="Floating Leaf"
          className={`pointer-events-auto cursor-pointer absolute top-[18%] right-[8%] transition-transform duration-300 ${
            poppedSticker === 2 ? "scale-150 -rotate-45" : "hover:scale-125"
          }`}
        >
          <Leaf className="w-12 h-12 md:w-16 md:h-16 text-green-500 fill-green-400 stroke-white stroke-[2.5px] -rotate-12 animate-float-slow [filter:drop-shadow(0_5px_4px_rgba(0,0,0,0.2))]" />
        </button>

        <Star
          className={`hidden sm:block absolute bottom-[22%] right-[7%] w-12 h-12 md:w-16 md:h-16 text-pink-600 fill-pink-400 ${stickerEffect} rotate-12 animate-bounce`}
          style={{ animationDuration: "4s" }}
        />

        <Sparkle
          className="absolute top-[52%] right-[13%] w-8 h-8 text-yellow-200 fill-yellow-200 animate-pulse"
          style={{ animationDuration: "2.5s" }}
        />
      </div>

      {/* Main Game Registration Card */}
      <div className="relative z-10 w-full max-w-sm md:max-w-md mt-3">

        {/* Card Container */}
        <div className="bg-white/95 backdrop-blur-md border-4 border-white rounded-[2.25rem] p-5 sm:p-7 pt-9 shadow-[0_12px_0_rgba(43,92,59,0.22)] relative overflow-hidden">
          {/* Glossy Top Sheen */}
          <div className="absolute top-0 inset-x-0 h-1/3 bg-gradient-to-b from-white/70 to-transparent pointer-events-none rounded-t-[2.25rem]" />

          <div className="relative z-10">
            {/* Header */}
            <div className="flex flex-col items-center mb-5 text-center">
              <div className="p-2 bg-gradient-to-b from-[#e8f5e9] to-[#c8e6c9] rounded-2xl border-4 border-white shadow-[0_4px_0_rgba(43,92,59,0.15)] mb-3 hover:scale-105 transition-transform">
                <img
                  src="/images/S-Logo.png"
                  alt="PAMANA Logo"
                  className="h-12 md:h-14 object-contain drop-shadow-md"
                />
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-wide [-webkit-text-stroke:2px_#1a2e05] [paint-order:stroke_fill] drop-shadow-[0_4px_0_#1a2e05]">
                Join the Quest!
              </h1>
              <p className="text-[#2b5c3b] font-extrabold text-xs sm:text-sm mt-1.5 bg-[#e8f5e9] px-4 py-1 rounded-full border-2 border-white">
                Create your account to begin.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Role Selection */}
              <div className="space-y-1.5">
                <span className="block text-xs text-[#2b5c3b] font-black uppercase tracking-wider ml-1.5">
                  Role
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {(["LEARNER", "PARENT"] as const).map((r) => {
                    const isSelected = role === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`py-2.5 px-3 rounded-2xl font-black text-xs sm:text-sm transition-all border-[3px] flex items-center justify-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? "bg-gradient-to-b from-[#FFD54F] to-[#FFC107] border-white text-[#5D4037] shadow-[0_4px_0_#D4A017] -translate-y-0.5"
                            : "bg-[#f1f8e9] border-[#c5e1a5] text-[#2b5c3b]/70 hover:bg-white hover:text-[#2b5c3b]"
                        }`}
                      >
                        {r === "LEARNER" ? (
                          <Sparkles className="w-4 h-4 stroke-[2.5]" />
                        ) : (
                          <Users className="w-4 h-4 stroke-[2.5]" />
                        )}
                        <span>{r === "LEARNER" ? "Learner" : "Parent"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Username */}
              <div className="space-y-1">
                <label
                  htmlFor="reg-username"
                  className="text-xs text-[#2b5c3b] font-black uppercase tracking-wider ml-1.5 flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 stroke-[3]" />
                  Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  placeholder="e.g. adventurer_juan"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errors.username)
                      setErrors((prev) => ({ ...prev, username: "" }));
                  }}
                  className="w-full py-3 px-3.5 bg-[#f1f8e9] rounded-2xl text-slate-800 placeholder:text-slate-400 font-extrabold text-sm focus:outline-none focus:bg-white focus:ring-4 focus:ring-[#4CAF50]/30 transition-all border-[3px] border-[#c5e1a5] focus:border-[#4CAF50] shadow-inner"
                  disabled={isLoading}
                  autoComplete="username"
                />
                {errors.username && (
                  <p className="text-red-500 font-extrabold text-[11px] ml-1.5">
                    {errors.username}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label
                  htmlFor="reg-password"
                  className="text-xs text-[#2b5c3b] font-black uppercase tracking-wider ml-1.5 flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 stroke-[3]" />
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password)
                        setErrors((prev) => ({ ...prev, password: "" }));
                    }}
                    className="w-full py-3 px-3.5 bg-[#f1f8e9] rounded-2xl text-slate-800 placeholder:text-slate-400 font-extrabold text-sm focus:outline-none focus:bg-white focus:ring-4 focus:ring-[#4CAF50]/30 transition-all border-[3px] border-[#c5e1a5] focus:border-[#4CAF50] shadow-inner pr-11"
                    disabled={isLoading}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg bg-white/80 text-[#2b5c3b] hover:bg-[#FFC107] hover:text-[#5D4037] transition-colors"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <Eye className="w-4 h-4 stroke-[2.5]" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 font-extrabold text-[11px] ml-1.5">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1">
                <label
                  htmlFor="confirm-password"
                  className="text-xs text-[#2b5c3b] font-black uppercase tracking-wider ml-1.5 flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5 stroke-[3]" />
                  Confirm Password
                </label>
                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Repeat your password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword)
                      setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                  }}
                  className="w-full py-3 px-3.5 bg-[#f1f8e9] rounded-2xl text-slate-800 placeholder:text-slate-400 font-extrabold text-sm focus:outline-none focus:bg-white focus:ring-4 focus:ring-[#4CAF50]/30 transition-all border-[3px] border-[#c5e1a5] focus:border-[#4CAF50] shadow-inner"
                  disabled={isLoading}
                  autoComplete="new-password"
                />
                {errors.confirmPassword && (
                  <p className="text-red-500 font-extrabold text-[11px] ml-1.5">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* General error */}
              {errors.general && (
                <div className="p-2.5 bg-red-100 border-[3px] border-red-300 rounded-2xl shadow-sm">
                  <p className="text-red-600 font-extrabold text-xs text-center">
                    {errors.general}
                  </p>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 flex items-center justify-center gap-2.5 bg-gradient-to-b from-[#66BB6A] to-[#43A047] text-white py-3.5 rounded-[1.5rem] border-4 border-white shadow-[0_6px_0_#2E7D32] hover:brightness-110 hover:-translate-y-0.5 active:translate-y-1.5 active:shadow-none transition-all font-black text-lg tracking-wider disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    CONTINUE...
                  </span>
                ) : (
                  <>
                    <span className="bg-white/25 p-1 rounded-full">
                      <Play className="w-4 h-4 fill-white text-white" />
                    </span>
                    <span>CONTINUE</span>
                  </>
                )}
              </button>
            </form>

            {/* Login link */}
            <p className="text-center text-slate-600 font-bold text-xs sm:text-sm mt-4">
              Already have an account?{" "}
              <Link
                to="/login"
                className="inline-block text-[#2E7D32] font-black hover:text-[#1B5E20] underline decoration-2 underline-offset-4 transition-colors"
              >
                Login here
              </Link>
            </p>
          </div>
        </div>
      </div>

      <AdventurerOnboardingModal
        open={isOnboardingOpen}
        onComplete={handleCompleteRegistration}
        isLoading={isLoading}
      />
    </div>
  );
};