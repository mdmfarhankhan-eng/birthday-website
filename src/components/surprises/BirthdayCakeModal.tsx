import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { InteractiveRealCake } from './InteractiveRealCake';

interface BirthdayCakeModalProps {
  alreadyCut: boolean;
  onCakeCut: () => void;
  onClose: () => void;
}

export function BirthdayCakeModal({ alreadyCut, onCakeCut, onClose }: BirthdayCakeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#372c3c]/35 backdrop-blur-sm p-2.5 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="surprise-bg relative w-full max-w-xl rounded-3xl p-5 sm:p-8 max-h-[92vh] overflow-y-auto text-center border border-[#f2cdd9] shadow-[0_20px_50px_rgba(92,62,84,0.22)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Birthday Cake"
          className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full text-[#7c6a7d] hover:bg-[#ff8bb0]/15 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <InteractiveRealCake
          alreadyCut={alreadyCut}
          onCakeCut={onCakeCut}
          primaryDoneLabel="Back"
          onDone={onClose}
        />
      </motion.div>
    </div>
  );
}
