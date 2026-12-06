import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StorySection } from "./StorySection";

describe("StorySection", () => {
  it("opens the story chooser with the learner's Part 2 unlock status", () => {
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");
    render(<StorySection part2Unlocked={false} />);

    fireEvent.click(screen.getByRole("button", { name: /Pamana Story/i }));

    const storyEvents = dispatchSpy.mock.calls
      .map(([event]) => event)
      .filter(
        (event): event is CustomEvent<{ part2Unlocked: boolean }> =>
          event instanceof CustomEvent && event.type === "pamana_play_story",
      );

    expect(storyEvents).toHaveLength(1);
    expect(storyEvents[0].detail.part2Unlocked).toBe(false);
    dispatchSpy.mockRestore();
  });
});
