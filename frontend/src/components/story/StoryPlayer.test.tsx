import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StoryPlayer } from "./StoryPlayer";

describe("StoryPlayer", () => {
  it("waits for the Pamana Story button before showing both parts", () => {
    render(<StoryPlayer />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent(
      window,
      new CustomEvent("pamana_play_story", {
        detail: { part2Unlocked: false },
      }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Play Pamana Story Part 1" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", {
        name: "Part 2 locked. Complete Module 4 to unlock.",
      }),
    ).toBeDisabled();
    expect(document.querySelector("video, iframe")).not.toBeInTheDocument();
  });

  it("opens an unlocked story in the large video player", () => {
    render(<StoryPlayer />);
    fireEvent(
      window,
      new CustomEvent("pamana_play_story", {
        detail: { part2Unlocked: true },
      }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Play Pamana Story Part 1" }),
    );

    expect(screen.getByTitle("Pamana Story Part 1")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/RKyW9z8_EY8?autoplay=1&rel=0&playsinline=1",
    );
    expect(screen.getByRole("dialog").className).toContain(
      "h-[calc(100dvh-1.5rem)]",
    );
  });

  it("does not allow opening Part 2 while it is locked", () => {
    render(<StoryPlayer />);
    fireEvent(
      window,
      new CustomEvent("pamana_play_story", {
        detail: { part2Unlocked: false },
      }),
    );

    expect(
      screen.getByRole("button", {
        name: "Part 2 locked. Complete Module 4 to unlock.",
      }),
    ).toBeDisabled();
  });
});
