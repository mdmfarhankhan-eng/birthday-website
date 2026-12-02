import { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, CheckCircle2, Feather, Lock, X } from 'lucide-react';
import { AREA_ORDER, AREAS, JOURNAL_ENTRIES } from '../data/levels';
import { GameProgressState, JournalEntry } from '../types/game';
import { LoreCorners, LoreDivider } from './LoreOrnaments';

interface JournalModalProps {
  progress: GameProgressState;
  onClose: () => void;
}

type CategoryFilter = 'All' | JournalEntry['category'];

export function JournalModal({ progress, onClose }: JournalModalProps) {
  const [filter, setFilter] = useState<CategoryFilter>('All');

  const visibleEntries =
    filter === 'All'
      ? JOURNAL_ENTRIES
      : JOURNAL_ENTRIES.filter((entry) => entry.category === filter);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#372c3c]/30 backdrop-blur-sm p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="surprise-bg lore-scroll relative w-full max-w-2xl rounded-[28px] sm:rounded-[30px] border border-[#f2cdd9] p-4 sm:p-8 max-h-[88dvh] overflow-y-auto shadow-[0_24px_60px_rgba(128,94,116,0.22)]"
      >
        <LoreCorners />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 font-script text-xl font-bold text-[#f4688f]">
                <Feather className="w-4 h-4 text-[#f4688f]" aria-hidden="true" />
                <span>chronicles of the sky</span>
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#372c3c] mt-0.5">
                Adventure Journal
              </h2>
              <p className="text-xs sm:text-sm text-[#6d6272] mt-1">
                Discovered sanctuaries, cherished keepsakes, and special birthday memories.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Journal"
              className="p-2 rounded-full text-[#7c6a7d] hover:bg-[#ff8bb0]/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sanctuary Discovery Ledger */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {AREA_ORDER.map((areaId, index) => {
              const area = AREAS[areaId];
              const discovered = progress.unlockedAreas.includes(areaId);
              const completed = progress.completedAreas.includes(areaId);
              return (
                <div
                  key={area.id}
                  className={`rounded-2xl p-3.5 ${discovered ? 'lore-card' : 'bg-[#f4eaf0]/70 border border-[#eadbe6] opacity-75'}`}
                >
                  <div className="text-[11px] font-medium text-[#8a7a8e]">
                    Chapter {['I', 'II', 'III'][index]} · {discovered ? 'Discovered' : 'Uncharted'}
                  </div>
                  <div className="font-editorial text-lg font-bold text-[#372c3c] mt-0.5 truncate">
                    {discovered ? area.name : 'Uncharted Sky'}
                  </div>
                  <div className="mt-1.5 text-xs flex items-center gap-1.5">
                    {completed ? (
                      <span className="inline-flex items-center gap-1 text-[#2b9078] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Visited
                      </span>
                    ) : discovered ? (
                      <span className="text-[#f4688f] font-semibold">Exploring</span>
                    ) : (
                      <span className="text-[#96869b]">Locked</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <LoreDivider className="my-5" />

          {/* Header & Interactive Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h3 className="font-editorial text-2xl font-bold text-[#372c3c]">
              Memories &amp; Chronicles{' '}
              <span className="text-base font-sans font-bold text-[#f4688f] tabular-nums">
                ({progress.unlockedJournalIds.length}/{JOURNAL_ENTRIES.length})
              </span>
            </h3>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#f4e4ec] border border-[#f2cdd9] self-start">
              {(['All', 'Discovery', 'Memory', 'Milestone'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    filter === cat
                      ? 'bg-white text-[#f4688f] shadow-xs'
                      : 'text-[#6d596e] hover:text-[#372c3c]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {visibleEntries.map((entry) => {
              const unlocked = progress.unlockedJournalIds.includes(entry.id);
              return (
                <div
                  key={entry.id}
                  className={`rounded-2xl p-4 sm:p-5 transition-colors ${
                    unlocked
                      ? 'lore-card hover:bg-white'
                      : 'bg-[#f4eaf0]/70 border border-[#eadbe6] opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#8a7a8e]">
                    <span>
                      {entry.category} <span aria-hidden="true">·</span> {entry.location}
                    </span>
                    {unlocked ? (
                      <BookOpen className="w-3.5 h-3.5 text-[#f4688f]" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#9e8ca2]" aria-hidden="true" />
                    )}
                  </div>

                  <h4 className="font-editorial text-xl font-bold text-[#372c3c] mt-1">
                    {unlocked ? entry.title : 'Sealed Sky Memory'}
                  </h4>

                  {unlocked ? (
                    <p className="text-xs sm:text-sm text-[#57495c] mt-1.5 leading-relaxed first-letter:font-editorial first-letter:text-xl first-letter:font-bold first-letter:text-[#ff6893]">
                      {entry.body}
                    </p>
                  ) : (
                    <p className="text-xs sm:text-sm text-[#8a7a8e] mt-1 italic">
                      Unlock Hint: {entry.unlockHint}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
