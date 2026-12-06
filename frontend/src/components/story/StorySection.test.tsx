import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StorySection } from "./StorySection";

describe("StorySection", () => {
  it("keeps Part 2 locked until Module 4 is complete", () => {
    render(<StorySection part2Unlocked={false} />);

    expect(
      screen.getByRole("button", {
        name: "Part 2 locked. Complete Module 4 to unlock.",
      }),
    ).toBeDisabled();
    expect(screen.getByText("Complete Module 4 to unlock")).toBeInTheDocument();
  });

  it("opens each available story part from its card", () => {
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");
    render(<StorySection part2Unlocked />);

    fireEvent.click(screen.getByRole("button", { name: "Play Pamana Story Part 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Play Pamana Story Part 2" }));

    const storyEvents = dispatchSpy.mock.calls
      .map(([event]) => event)
      .filter(
        (event): event is CustomEvent<{ part: number }> =>
          event instanceof CustomEvent && event.type === "pamana_play_story",
      );

    expect(storyEvents.map((event) => event.detail.part)).toEqual([1, 2]);
    dispatchSpy.mockRestore();
  });
});
