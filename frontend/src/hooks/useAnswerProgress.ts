import { useCallback, useMemo, useState, useEffect } from "react"

export interface AnswerProgress {
  totalItems: number
  correctItems: number
  answeredItems: number
  wrongAttempts: number
  accuracy: number | null
  progress: number
}

export interface UseAnswerProgressResult extends AnswerProgress {
  recordAnswer: (itemKey: string, isCorrect: boolean) => void
  reset: () => void
  hasSolved: (itemKey: string) => boolean
}

export function useAnswerProgress(
  totalItems: number, 
  initialSolvedKeys: string[] = []
): UseAnswerProgressResult {
  // Initialize the set with the saved keys
  const [solved, setSolved] = useState<Set<string>>(() => new Set(initialSolvedKeys))
  const [answered, setAnswered] = useState<Set<string>>(() => new Set(initialSolvedKeys))
  const [totalAttempts, setTotalAttempts] = useState(0)
  const [correctAttempts, setCorrectAttempts] = useState(0)
  const [wrongAttempts, setWrongAttempts] = useState(0)

  useEffect(() => {
    if (initialSolvedKeys.length > 0) {
      setSolved((prev) => {
        // Only add keys that don't exist
        const next = new Set(prev)
        initialSolvedKeys.forEach(key => next.add(key))
        // Only update if something actually changed
        if (next.size !== prev.size) return next
        return prev
      })
    }
  }, [initialSolvedKeys])

  const recordAnswer = useCallback((itemKey: string, isCorrect: boolean) => {
    setAnswered((previous) => {
      if (previous.has(itemKey)) return previous
      const next = new Set(previous)
      next.add(itemKey)
      return next
    })

    setTotalAttempts((count) => count + 1)

    if (isCorrect) {
      setCorrectAttempts((count) => count + 1)
      setSolved((previous) => {
        if (previous.has(itemKey)) return previous
        const next = new Set(previous)
        next.add(itemKey)
        return next
      })
    } else {
      setWrongAttempts((count) => count + 1)
    }
  }, [])

  const reset = useCallback(() => {
    setSolved(new Set())
    setAnswered(new Set())
    setTotalAttempts(0)
    setCorrectAttempts(0)
    setWrongAttempts(0)
  }, [])

  const hasSolved = useCallback((itemKey: string) => solved.has(itemKey), [solved])

  const progress = useMemo(() => {
    if (totalItems <= 0) return 0
    return Math.min(100, Math.round((solved.size / totalItems) * 100))
  }, [solved, totalItems])

  const accuracy = useMemo(() => {
    if (totalAttempts === 0) return null
    return Math.round((correctAttempts / totalAttempts) * 100)
  }, [totalAttempts, correctAttempts])

  return {
    totalItems,
    correctItems: solved.size,
    answeredItems: answered.size,
    wrongAttempts,
    accuracy,
    progress,
    recordAnswer,
    reset,
    hasSolved,
  }
}