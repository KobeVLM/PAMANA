import { getYouTubeVideoId, STORY_PARTS, type StoryPart } from "./storyVideoConfig";

interface StoryVideoSurfaceProps {
  part: StoryPart;
  autoPlay?: boolean;
  className?: string;
  onEnded?: () => void;
}

export const StoryVideoSurface: React.FC<StoryVideoSurfaceProps> = ({
  part,
  autoPlay = false,
  className,
  onEnded,
}) => {
  const story = STORY_PARTS[part];
  const videoId = getYouTubeVideoId(story.youtubeUrl);

  if (videoId) {
    return (
      <iframe
        className={className}
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=${autoPlay ? 1 : 0}&rel=0&playsinline=1`}
        title={`Pamana Story ${story.title}`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        loading="lazy"
      />
    );
  }

  return (
    <video
      className={className}
      src={story.fallbackSrc}
      aria-label={`Pamana Story ${story.title}`}
      playsInline
      controls
      autoPlay={autoPlay}
      preload="none"
      onEnded={onEnded}
    />
  );
};
