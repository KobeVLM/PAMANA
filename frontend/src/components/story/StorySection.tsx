import { Play, Star } from "lucide-react";

interface StorySectionProps {
  part2Unlocked: boolean;
}

export const StorySection: React.FC<StorySectionProps> = ({
  part2Unlocked,
}) => (
  <section className="w-full" aria-label="Pamana Story">
    <button
      type="button"
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent("pamana_play_story", {
            detail: { part2Unlocked },
          }),
        )
      }
      className="group relative flex w-full items-center justify-between overflow-hidden rounded-[2rem] border-[5px] border-white bg-gradient-to-b from-[#00D2FF] via-[#00A8E8] to-[#0080C0] p-2 shadow-[0_10px_0_#005A9C,0_16px_24px_rgba(0,0,0,0.2)] transition-all duration-200 ease-out hover:-translate-y-1 hover:brightness-105 hover:shadow-[0_12px_0_#005A9C] active:translate-y-1 active:shadow-[0_4px_0_#005A9C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-300 focus-visible:ring-offset-2 md:p-3"
    >
      <div className="pointer-events-none absolute left-6 top-3 h-6 w-32 -rotate-6 rounded-full bg-white/30 blur-[2px]" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
        <Star className="absolute left-[35%] top-2 h-5 w-5 -rotate-12 fill-yellow-400 text-yellow-400 opacity-80 md:h-6 md:w-6" />
        <Star className="absolute bottom-2 left-[45%] h-4 w-4 rotate-45 fill-pink-400 text-pink-400 opacity-80" />
        <Star className="absolute right-[35%] top-4 h-6 w-6 rotate-12 fill-yellow-300 text-yellow-300 opacity-90 md:h-8 md:w-8" />
        <Star className="absolute bottom-3 right-[25%] h-4 w-4 -rotate-12 fill-green-400 text-green-400 opacity-80" />
      </div>

      <span className="z-10 flex items-center gap-3 pl-1 md:pl-2">
        <img
          src={`${import.meta.env.BASE_URL}images/BK.png`}
          alt=""
          className="-rotate-6 h-12 w-12 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] transition-transform group-hover:scale-105 md:h-16 md:w-16"
        />
        <span
          className="mt-1 text-2xl font-black tracking-wide text-white md:text-4xl"
          style={{
            WebkitTextStroke: "2px #005A9C",
            paintOrder: "stroke fill",
            textShadow: "0 4px 0 #005A9C",
          }}
        >
          Pamana Story
        </span>
      </span>

      <span className="z-10 ml-auto flex items-center gap-1 pr-2 md:gap-2 md:pr-4">
        <span
          className="mt-1 text-2xl font-black text-white md:text-4xl"
          style={{
            WebkitTextStroke: "2px #005A9C",
            paintOrder: "stroke fill",
            textShadow: "0 4px 0 #005A9C",
          }}
        >
          GO
        </span>
        <Play className="h-8 w-8 fill-white text-white drop-shadow-[0_3px_0_#005A9C] md:h-10 md:w-10" />
      </span>
    </button>
  </section>
);
