export type DifficultyTier = 'FOUNDATIONAL' | 'STANDARD' | 'CHALLENGE'
export type DifficultyPreference = 'AUTO' | DifficultyTier

export interface User {
  id: string
  name: string
  email: string
  role: 'LEARNER' | 'PARENT'
  preferredDifficulty?: DifficultyPreference
}

export interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string, role: 'LEARNER' | 'PARENT') => Promise<void>
  logout: () => void
  updatePreferredDifficulty: (pref: DifficultyPreference) => Promise<void>
}

export interface ModuleProgress {
  moduleNumber: number
  isUnlocked: boolean
  isComplete: boolean
  accuracy: number | null
}

export interface VocabularyWord {
  wordId: string
  word: string
  audioUrl: string
  imageUrl: string
  domain: 'self_body' | 'family_home'
}

export interface WordMasteryStatus {
  wordId: string
  word: string
  overallAccuracy: number
  status: 'green' | 'yellow' | 'red' | 'grey'
}

export interface DashboardMetrics {
  accuracyTrend: { moduleNumber: number; accuracy: number }[]
  masteredCount: number
  needsReviewCount: number
  avgSessionDuration: number
  trailCompletion: number
  wordMasteryList: WordMasteryStatus[]
}
