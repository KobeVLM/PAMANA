import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StoryVideoSurface } from "./StoryVideoSurface";
import { getYouTubeVideoId } from "./storyVideoConfig";

describe("storyVideoConfig", () => {
  it("reads IDs from standard and short YouTube links", () => {
    expect(
      getYouTubeVideoId("https://www.youtube.com/watch?v=abcdefghijk"),
    ).toBe("abcdefghijk");
    expect(getYouTubeVideoId("https://youtu.be/abcdefghijk")).toBe(
      "abcdefghijk",
    );
  });

  it("rejects links that are not valid YouTube video URLs", () => {
    expect(getYouTubeVideoId("https://example.com/abcdefghijk")).toBeNull();
    expect(getYouTubeVideoId("")).toBeNull();
  });
});

describe("StoryVideoSurface", () => {
  it("embeds the configured YouTube video", () => {
    render(<StoryVideoSurface part={1} />);

    expect(screen.getByTitle("Pamana Story Part 1")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/RKyW9z8_EY8?autoplay=0&rel=0&playsinline=1",
    );
  });
});
