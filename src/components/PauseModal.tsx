import { motion } from 'motion/react';
import { BookOpen, Compass, Gift, Play, RotateCcw } from 'lucide-react';
import { ActiveModal } from '../types/game';
import { LoreCorners, LoreDivider } from './LoreOrnaments';

interface PauseModalProps {
  areaName: string;
  onResume: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onRestartArea: () => void;
}

export function PauseModal({
  areaName,
  onResume,
  onOpenModal,
  onRestartArea,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#372c3c]/30 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="surprise-stripes relative w-full max-w-sm rounded-[30px] border border-[#eed9e8] p-6 sm:p-7 text-center overflow-hidden shadow-[0_24px_60px_rgba(128,94,116,0.22)]"
      >
        <LoreCorners />

        <div className="relative z-10">
          <p className="font-script text-2xl font-bold text-[#f4688f]">chapter paused</p>
          <h2 className="font-editorial text-3xl font-bold text-[#372c3c] mt-0.5">{areaName}</h2>

          <LoreDivider className="my-4 max-w-[160px] mx-auto" />

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onResume}
              className="surprise-btn-pink w-full py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume Adventure</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('inventory')}
              className="w-full py-2.5 px-4 rounded-full bg-white/90 border border-[#f2cdd9] hover:bg-white text-sm font-semibold text-[#4a394b] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Gift className="w-4 h-4 text-[#f4688f]" />
              <span>Open Inventory</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('journal')}
              className="w-full py-2.5 px-4 rounded-full bg-white/90 border border-[#f2cdd9] hover:bg-white text-sm font-semibold text-[#4a394b] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#9e7ce6]" />
              <span>Open Journal</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('journey')}
              className="w-full py-2.5 px-4 rounded-full bg-white/90 border border-[#f2cdd9] hover:bg-white text-sm font-semibold text-[#4a394b] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#2b9078]" />
              <span>Sky Atlas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onRestartArea();
                onResume();
              }}
              className="w-full py-2.5 px-4 rounded-full bg-[#fff4f8] hover:bg-white border border-[#f2dce5] text-xs font-semibold text-[#756278] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Return to Area Entrance</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
