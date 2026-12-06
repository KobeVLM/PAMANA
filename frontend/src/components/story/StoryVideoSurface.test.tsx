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
  it("uses the bundled video while the teammate's YouTube URL is still blank", () => {
    render(<StoryVideoSurface part={1} />);

    expect(screen.getByLabelText("Pamana Story Part 1")).toHaveAttribute(
      "src",
      `${import.meta.env.BASE_URL}video/PART1.mp4`,
    );
  });
});
