import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  ChevronRight,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { User } from '@/types'

interface ParentSidebarProps {
  user: User | null
  /** Slide the drawer off-canvas (mobile) / collapse it (desktop). */
  isHidden: boolean
  /** Avatar node built by AppShell from the saved character. */
  avatar: React.ReactNode
  /** Close the drawer after navigating on small screens. */
  onNavigate: () => void
  onLogout: () => void
}

type NavTone = 'green' | 'gold'

const PARENT_NAV: {
  label: string
  to: string
  icon: LucideIcon
  tone: NavTone
}[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, tone: 'green' },
  { label: 'Settings', to: '/settings', icon: Settings, tone: 'gold' },
]

const PARENT_TIPS = [
  {
    fil: 'Hikayatin ang inyong anak na basahin nang malakas ang mga bagong salita bago matulog.',
    en: 'Encourage your child to read the new words aloud before bed.',
  },
  {
    fil: 'Maglaan ng sampung minuto bawat araw para sanayin ang pagbigkas ng mga pantig.',
    en: 'Set aside ten minutes a day to practice pronouncing syllables.',
  },
  {
    fil: 'Purihin ang bawat pagsisikap, hindi lamang ang tamang sagot.',
    en: 'Praise the effort, not just the correct answer.',
  },
]

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const TIP_INDEX = Math.floor(Date.now() / WEEK_MS) % PARENT_TIPS.length

export const ParentSidebar: React.FC<ParentSidebarProps> = ({
  user,
  isHidden,
  avatar,
  onNavigate,
  onLogout,
}) => {
  const tip = PARENT_TIPS[TIP_INDEX]

  return (
    <aside
      aria-label="Parent navigation"
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col overflow-hidden border-r-8 border-[#33664a] bg-gradient-to-b from-[#2d5e3e] to-[#4b8a5c] shadow-2xl transition-all duration-300 ease-in-out lg:static',
        isHidden ? '-translate-x-full lg:-ml-[268px]' : 'translate-x-0 lg:ml-0'
      )}
    >
      {/* Brand accent strip */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-20 h-[3px] bg-gradient-to-r from-[#d6d63f] via-[#ffb732] to-[#f57a00]"
      />

      {/* Brand header */}
      <div className="p-4 pt-8 flex justify-center items-center">
        <div className="w-52 h-auto drop-shadow-lg hover:scale-105 transition-transform duration-200">
          <img
            src="/images/W-Logo.png"
            alt="PAMANA Heritage Quest"
            className="w-full h-auto object-contain"
            decoding="async"
          />
        </div>
      </div>

      {/* Navigation + tip */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 flex items-center gap-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">
          Menu
          <span aria-hidden="true" className="h-px flex-1 bg-white/15" />
        </p>

        <ul className="space-y-1.5">
          {PARENT_NAV.map(({ label, to, icon: Icon, tone }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={() => {
                  if (window.innerWidth < 1024) onNavigate()
                }}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-bold transition-all duration-200',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6d63f]',
                    isActive
                      ? 'bg-[#d6d63f] text-[#3b440a] shadow-[0_4px_0_#949420] before:absolute before:left-1 before:top-1/2 before:h-6 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-[#3b440a]'
                      : 'text-white/85 hover:translate-x-0.5 hover:bg-white/10 hover:text-white'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg transition-colors',
                        isActive
                          ? 'bg-[#3b440a] text-[#d6d63f] shadow-sm'
                          : tone === 'gold'
                            ? 'bg-[#ffb732]/20 text-[#ffd269] group-hover:bg-[#ffb732]/30'
                            : 'bg-white/15 text-white group-hover:bg-white/25'
                      )}
                    >
                      <Icon
                        className="h-[18px] w-[18px]"
                        strokeWidth={2.25}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="flex-1">{label}</span>
                    {isActive && (
                      <ChevronRight
                        className="h-4 w-4 text-[#3b440a]"
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-xl border-2 border-[#a4cba9] bg-[#f4f9f0] p-3.5 shadow-md">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[#d6d63f]/40 text-[#3b440a]">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2b5c3b]">
                Tip ng Magulang
              </p>
              <p className="text-[10px] font-medium text-[#4b8a5c]">
                Parent tip
              </p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#2b5c3b]">{tip.fil}</p>
          <p lang="en" className="mt-1 text-[11px] leading-snug text-[#4b8a5c]">
            {tip.en}
          </p>
        </div>
      </div>

      {/* Account + sign out */}
      <div className="border-t border-white/15 bg-[#265135]/60 p-3.5">
        <div className="rounded-xl border-2 border-[#a4cba9] bg-[#f4f9f0] p-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="relative flex-shrink-0">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#4aa883] text-sm font-bold text-[#2b5c3b] shadow-sm ring-2 ring-white">
                {avatar}
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#4aa883]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#2b5c3b]">
                {user?.name || 'Magulang'}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="rounded-full bg-[#d6d63f] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#3b440a]">
                  Parent
                </span>
                <span className="text-[10px] text-[#4b8a5c]">Account</span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border-b-4 border-[#b54300] bg-gradient-to-b from-[#ffb732] to-[#f57a00] px-3 py-2 text-sm font-black text-white shadow-[0_3px_0_#8c2f00] transition-all hover:brightness-105 active:translate-y-1 active:border-b-0 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6d63f]"
        >
          <LogOut className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </aside>
  )
}

export default ParentSidebar