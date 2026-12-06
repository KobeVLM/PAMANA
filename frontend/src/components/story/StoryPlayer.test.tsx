import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StoryPlayer } from "./StoryPlayer";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "story-test-user", role: "LEARNER" } }),
}));

beforeEach(() => {
  localStorage.clear();
});

describe("StoryPlayer", () => {
  it("shows a first-login prompt without loading the video until Play is pressed", () => {
    const { container } = render(
      <MemoryRouter>
        <StoryPlayer />
      </MemoryRouter>,
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(container.querySelector("video, iframe")).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /Play Part 1/i })[0]);

    expect(screen.getByTitle("Pamana Story Part 1")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/RKyW9z8_EY8?autoplay=1&rel=0&playsinline=1",
    );
  });

  it("remembers when the first-login prompt is dismissed", () => {
    render(
      <MemoryRouter>
        <StoryPlayer />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Maybe later" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.getItem("pamana_story_part1_seen_story-test-user")).toBe(
      "1",
    );
  });
});
