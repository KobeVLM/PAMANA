export type StoryPart = 1 | 2;

export const STORY_PARTS: Record<
  StoryPart,
  {
    title: string;
    youtubeUrl: string;
    fallbackSrc: string;
    coverImage: string;
    coverGradient: string;
  }
> = {
  1: {
    title: "Part 1",
    // Paste the unlisted YouTube URL here when it is ready.
    youtubeUrl: "https://www.youtube.com/watch?v=RKyW9z8_EY8",
    fallbackSrc: `${import.meta.env.BASE_URL}video/PART1.mp4`,
    coverImage: `${import.meta.env.BASE_URL}images/Lola-C.png`,
    coverGradient: "from-cyan-300 via-sky-300 to-emerald-200",
  },
  2: {
    title: "Part 2",
    // Paste the unlisted YouTube URL here when it is ready.
    youtubeUrl: "https://www.youtube.com/watch?v=k4z_zWwPASk",
    fallbackSrc: `${import.meta.env.BASE_URL}video/PART2.mp4`,
    coverImage: `${import.meta.env.BASE_URL}images/Lolo-C.png`,
    coverGradient: "from-amber-200 via-orange-200 to-rose-200",
  },
};

export const getYouTubeVideoId = (link: string): string | null => {
  if (!link.trim()) return null;

  try {
    const url = new URL(link);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    const segments = url.pathname.split("/").filter(Boolean);

    let videoId: string | null = null;
    if (hostname === "youtu.be") {
      videoId = segments[0] ?? null;
    } else if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      videoId =
        url.searchParams.get("v") ??
        (segments[0] === "embed" || segments[0] === "shorts"
          ? (segments[1] ?? null)
          : null);
    }

    return videoId && /^[\w-]{11}$/.test(videoId) ? videoId : null;
  } catch {
    return null;
  }
};
