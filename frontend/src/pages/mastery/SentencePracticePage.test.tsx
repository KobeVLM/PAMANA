import { describe, it, expect, vi, beforeEach, type Mock } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import api from "@/lib/api"
import { SentencePracticePage } from "./SentencePracticePage"
import { SentenceModulePage } from "@/pages/modules/SentenceModulePage"

const { mockNavigate, mockReplay, mockPlayWrong, mockPlayAudio } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockReplay: vi.fn(),
  mockPlayWrong: vi.fn(),
  mockPlayAudio: vi.fn(),
}))

vi.mock("@/lib/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: 1, name: "Test Learner", role: "LEARNER" } }),
}))

vi.mock("@/contexts/AudioContext", () => ({
  useAudio: () => ({
    stopAudio: vi.fn(),
    playAudio: mockPlayAudio,
  }),
}))

vi.mock("react-router-dom", () => ({ useNavigate: () => mockNavigate }))

vi.mock("@/hooks/useGameAudio", () => ({
  useAudioElement: () => ({ replay: mockReplay }),
  useSfx: () => ({ playWrong: mockPlayWrong }),
}))

vi.mock("@/components/game/NPCDialogue", () => ({ NPCDialogue: () => null }))
vi.mock("@/components/game/AudioPlayer", () => ({
  AudioPlayer: () => <button type="button">audio</button>,
}))

const task = {
  taskId: "task-1",
  scrambledWords: ["ay", "pusa", "Ang", "mabait"],
  correctOrder: ["Ang", "pusa", "ay", "mabait"],
  audioUrl: "/audio/task-1.mp3",
  tier: 1,
  completed: false,
}

const practiceTasks = [
  {
    taskId: "practice-1",
    scrambledWords: ["si", "Ako", "Lolo"],
    correctOrder: ["Ako", "si", "Lolo"],
    audioUrl: "/audio/sentence-1.mp3",
    tier: 1,
    completed: false,
  },
  {
    taskId: "practice-2",
    scrambledWords: ["si", "Kumain", "Nanay"],
    correctOrder: ["Kumain", "si", "Nanay"],
    audioUrl: "/audio/sentence-2.mp3",
    tier: 1,
    completed: false,
  },
  {
    taskId: "practice-3",
    scrambledWords: ["ang", "Malinis", "bahay"],
    correctOrder: ["Malinis", "ang", "bahay"],
    audioUrl: "/audio/sentence-3.mp3",
    tier: 1,
    completed: false,
  },
]

const mockGet = api.get as Mock
const mockPost = api.post as Mock
const submit = () => screen.getByRole("button", { name: "Isumite" })
const retry = () => screen.getByRole("button", { name: /Subukan Ulit/i })

describe("SentenceModulePage", () => {
  beforeEach(() => {
    mockGet.mockReset()
    mockPost.mockReset()
    mockPlayAudio.mockReset()
    window.localStorage.clear()
    document.documentElement.classList.remove("pamana-focus")
    mockGet.mockImplementation((url: string) => {
      if (url.startsWith("/modules/progress/")) {
        return Promise.resolve({ data: [{ moduleNumber: 4, isComplete: true }] })
      }
      if (url.startsWith("/sentences/task")) {
        return Promise.resolve({ status: 200, data: task })
      }
      return Promise.resolve({ data: null })
    })
    mockPost.mockResolvedValue({ data: {} })
    mockPlayAudio.mockResolvedValue(undefined)
  })

  it("requires Subukan Ulit after a wrong answer and keeps the current tile order", async () => {
    const user = userEvent.setup()
    render(<SentenceModulePage />)

    await screen.findByRole("group", { name: /Mga salita ng pangungusap/i })
    await user.click(screen.getByRole("button", { name: /Skip/i }))

    const tile = screen.getByRole("button", { name: "ay" })
    await user.click(tile)
    await user.click(screen.getByRole("button", { name: "pusa" }))
    const tileOrderBeforeSubmit = within(
      screen.getByRole("group", { name: /Mga salita ng pangungusap/i }),
    )
      .getAllByRole("button")
      .map((button) => button.textContent?.trim())
    await user.click(screen.getByRole("button", { name: "Submit Answer" }))

    const retryButton = await screen.findByRole("button", { name: /Subukan Ulit/i })
    expect(tile).toBeDisabled()
    expect(retryButton).toBeEnabled()

    await user.click(retryButton)
    expect(screen.getByRole("button", { name: "ay" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Submit Answer" })).toBeEnabled()
    expect(
      within(screen.getByRole("group", { name: /Mga salita ng pangungusap/i }))
        .getAllByRole("button")
        .map((button) => button.textContent?.trim()),
    ).toEqual(tileOrderBeforeSubmit)
  }, 20000)
})

describe("SentencePracticePage", () => {
  beforeEach(() => {
    mockGet.mockReset()
    mockPost.mockReset()
    window.localStorage.clear()
    document.documentElement.classList.remove("pamana-focus")
    mockGet.mockImplementation((url: string) => {
      if (url.startsWith("/modules/progress/")) {
        return Promise.resolve({ data: [{ moduleNumber: 4, isComplete: true }] })
      }
      if (url.startsWith("/sentences/practice-tasks")) {
        return Promise.resolve({ status: 200, data: practiceTasks })
      }
      if (url.startsWith("/sentences/task")) {
        return Promise.resolve({ status: 200, data: task })
      }
      return Promise.resolve({ data: null })
    })
    mockPost.mockResolvedValue({ data: {} })
  })

  it("gates tile ordering with the gesture demo and keeps the HUD in Focus View", async () => {
    const user = userEvent.setup()
    render(<SentencePracticePage />)

    await screen.findByRole("group", { name: /Mga salita ng pangungusap/i })
    const akoButton = await screen.findByText("Ako")
    const akoTile = () => akoButton.closest("button") as HTMLButtonElement
    expect(akoTile()).toBeDisabled()
    expect(
      screen.getByText("Tap two words to swap their order")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Skip/i }))
    expect(akoTile()).toBeEnabled()

    await user.click(screen.getByRole("button", { name: /Buksan ang Focus View/i }))
    expect(document.documentElement).toHaveClass("pamana-focus")
    expect(screen.getByRole("progressbar")).toBeInTheDocument()
  })

  it("does not report mastery as completed when no practice tasks are available", async () => {
    mockGet.mockImplementation((url: string) => {
      if (url.startsWith("/modules/progress/")) {
        return Promise.resolve({ data: [{ moduleNumber: 4, isComplete: true }] })
      }
      if (url.startsWith("/sentences/practice-tasks")) {
        return Promise.resolve({ status: 200, data: [] })
      }
      return Promise.resolve({ data: null })
    })

    render(<SentencePracticePage />)

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Walang available na gawain",
    )
    expect(
      screen.queryByText(/Natapos mo na ang lahat ng sentence tasks/),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Subukan Muli" }),
    ).toBeInTheDocument()
  })

  it("pins a word at stage 2 and confirms the answer at stage 3", async () => {
    const user = userEvent.setup()
    mockGet.mockImplementation((url: string) => {
      if (url.startsWith("/modules/progress/")) {
        return Promise.resolve({ data: [{ moduleNumber: 4, isComplete: true }] })
      }
      if (url.startsWith("/sentences/practice-tasks")) {
        return Promise.resolve({
          status: 200,
          data: [task, ...practiceTasks.slice(1)],
        })
      }
      return Promise.resolve({ data: null })
    })
    render(<SentencePracticePage />)

    await screen.findByRole("group", { name: /Mga salita ng pangungusap/i })
    await user.click(screen.getByRole("button", { name: /Skip/i }))

    // Stage 1: encouragement with a replay, no answer revealed.
    await user.click(submit())
    expect(screen.getByText(/Halos nakuha mo na/)).toBeInTheDocument()
    expect(screen.queryByText("Ang pusa ay mabait")).not.toBeInTheDocument()

    // Stage 2: one word is pinned in place and cannot be swapped out.
    await user.click(retry())
    await user.click(submit())
    expect(screen.getByText(/Isang salita ang naitama na/)).toBeInTheDocument()
    const pinned = screen.getByRole("button", { name: "Ang (naka-lock)" })
    expect(pinned).toBeDisabled()

    // Stage 3: the full sentence is compared and can be confirmed.
    await user.click(retry())
    await user.click(submit())
    expect(screen.getByText(/Heto ang tamang sagot: Ang pusa ay mabait/)).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Kumpirmahin/i }))
    expect(screen.getByText(/Tama... Napakahusay!/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Susunod/i })).toBeInTheDocument()
  }, 20000)

  it("uses a different sentence for each practice round", async () => {
    const user = userEvent.setup()
    render(<SentencePracticePage />)

    await screen.findByRole("group", { name: /Mga salita ng pangungusap/i })
    await screen.findByRole("button", { name: "Lolo" })
    expect(
      within(screen.getByRole("group", { name: /Mga salita ng pangungusap/i }))
        .getAllByRole("button")
        .map((button) => button.textContent?.trim()),
    ).toEqual(["si", "Ako", "Lolo"])

    const solveCurrentTask = async (firstWord: string, secondWord: string) => {
      await user.click(screen.getByRole("button", { name: /Skip/i }))
      await user.click(screen.getByRole("button", { name: firstWord }))
      await user.click(screen.getByRole("button", { name: secondWord }))
      await user.click(submit())
    }

    await solveCurrentTask("si", "Ako")
    await screen.findByRole("button", { name: /Susunod/i })
    await user.click(screen.getByRole("button", { name: /Susunod/i }))
    await screen.findByRole("button", { name: "Kumain" })
    expect(
      within(screen.getByRole("group", { name: /Mga salita ng pangungusap/i }))
        .getAllByRole("button")
        .map((button) => button.textContent?.trim()),
    ).toEqual(["si", "Kumain", "Nanay"])

    await solveCurrentTask("si", "Kumain")
    await screen.findByRole("button", { name: /Susunod/i })
    await user.click(screen.getByRole("button", { name: /Susunod/i }))
    await screen.findByRole("button", { name: "Malinis" })
    expect(
      within(screen.getByRole("group", { name: /Mga salita ng pangungusap/i }))
        .getAllByRole("button")
        .map((button) => button.textContent?.trim()),
    ).toEqual(["ang", "Malinis", "bahay"])
  }, 30000)
})
