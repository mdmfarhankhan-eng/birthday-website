import { motion } from 'motion/react';
import { BookOpen, Compass, Gift, Settings, Volume2, VolumeX } from 'lucide-react';
import { ActiveModal } from '../types/game';

interface TopNavProps {
  activeModal: ActiveModal;
  soundEnabled: boolean;
  unlockedSurprisesCount: number;
  onOpenModal: (modal: ActiveModal) => void;
  onToggleSound: () => void;
}

export function TopNav({
  activeModal,
  soundEnabled,
  unlockedSurprisesCount,
  onOpenModal,
  onToggleSound,
}: TopNavProps) {
  const navItems = [
    { id: 'journey' as const, label: 'Journey', icon: Compass, aria: 'Journey Atlas' },
    { id: 'journal' as const, label: 'Journal', icon: BookOpen, aria: 'Story Journal' },
    { id: 'inventory' as const, label: 'Inventory', icon: Gift, aria: 'Keepsakes & Surprises' },
  ];

  return (
    <header className="relative z-30 w-full px-2 sm:px-6 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3 pointer-events-none">
      <div className="hud-panel mx-auto max-w-[1400px] rounded-2xl px-2.5 sm:px-5 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-6 pointer-events-auto">
        {/* Zone 1: Brand Title */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
          <svg
            className="w-4 h-4 text-[#ff6893] shrink-0"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M10 1L12.2 7.8L19 10L12.2 12.2L10 19L7.8 12.2L1 10L7.8 7.8L10 1Z" />
          </svg>
          <span className="font-editorial text-base sm:text-xl font-bold tracking-tight text-[#372c3c] whitespace-nowrap">
            Aalu&apos;s Adventure
          </span>
        </div>

        {/* Zone 2: Clean Storybook Navigation */}
        <nav className="flex items-center gap-1 sm:gap-4" aria-label="Primary Game Menu">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeModal === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenModal(isActive ? 'none' : item.id)}
                aria-label={item.aria}
                title={item.label}
                className={`relative px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#f4688f] bg-[#ffedf3]'
                    : 'text-[#6a576b] hover:text-[#372c3c] hover:bg-[#ffedf3]/65'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#f4688f]' : ''}`} aria-hidden="true" />
                <span className="hidden sm:inline">{item.label}</span>
                {item.id === 'inventory' && unlockedSurprisesCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[#ff6893] text-white text-[10px] font-bold tabular-nums leading-tight">
                    {unlockedSurprisesCount}
                  </span>
                )}
                {isActive && (
                  <motion.span
                    layoutId="topnav-underline"
                    className="absolute inset-x-2.5 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#ff8bb0] via-[#ffe073] to-[#c5b0f5]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Sound & Settings */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            title={soundEnabled ? 'Sound On' : 'Sound Off'}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-[#5c4a5e] hover:bg-[#ffedf3] hover:text-[#372c3c] transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#f4688f]" /> : <VolumeX className="w-4 h-4 opacity-60" />}
          </button>

          <button
            type="button"
            onClick={() => onOpenModal(activeModal === 'settings' ? 'none' : 'settings')}
            aria-label="Open settings"
            title="Settings"
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              activeModal === 'settings'
                ? 'bg-[#ffedf3] text-[#f4688f]'
                : 'text-[#5c4a5e] hover:bg-[#ffedf3] hover:text-[#372c3c]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
