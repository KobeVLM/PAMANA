import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import { SettingsPage } from './SettingsPage'

const mockUpdate = vi.fn().mockResolvedValue(undefined)

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Nene', email: 'nene@test.com', role: 'LEARNER', preferredDifficulty: 'AUTO' },
    updatePreferredDifficulty: mockUpdate,
  }),
}))

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ showEnglish: false, setShowEnglish: vi.fn() }),
}))

vi.mock('@/components/layout/AppShell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

describe('SettingsPage difficulty selector', () => {
  it('calls updatePreferredDifficulty when learner selects a tier', async () => {
    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>
    )
    const challengeBtn = screen.getByRole('button', { name: /Mahirap/i })
    fireEvent.click(challengeBtn)
    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('CHALLENGE')
    })
  })
})
