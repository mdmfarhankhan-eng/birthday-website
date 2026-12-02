import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Hand, Sparkles, Zap } from 'lucide-react';
import { InputState } from '../types/game';

interface MobileControlsProps {
  visible: boolean;
  hasNearbyInteractable: boolean;
  onInputChange: (partial: Partial<InputState>) => void;
  onInteract: () => void;
  onMagic: () => void;
}

export function MobileControls({
  visible,
  hasNearbyInteractable,
  onInputChange,
  onInteract,
  onMagic,
}: MobileControlsProps) {
  const [sprintOn, setSprintOn] = useState(false);

  // Ensure no directional/jump touches stay stuck if focus leaves or controls hide
  useEffect(() => {
    if (!visible) {
      setSprintOn(false);
      onInputChange({
        left: false,
        right: false,
        jump: false,
        sprint: false,
        interact: false,
        magic: false,
      });
    }
  }, [visible, onInputChange]);

  useEffect(() => {
    const clearHeld = () => {
      onInputChange({
        left: false,
        right: false,
        jump: false,
        interact: false,
        magic: false,
      });
    };
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);
    return () => {
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [onInputChange]);

  if (!visible) return null;

  const bindHold = (key: keyof InputState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture isn't supported
      }
      onInputChange({ [key]: true });
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onInputChange({ [key]: false });
    },
    onPointerCancel: (e: React.PointerEvent) => {
      e.preventDefault();
      onInputChange({ [key]: false });
    },
  });

  const handleToggleSprint = (e: React.PointerEvent) => {
    e.preventDefault();
    setSprintOn((prev) => {
      const next = !prev;
      onInputChange({ sprint: next });
      return next;
    });
  };

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-25 flex items-end justify-between px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.85rem,env(safe-area-inset-bottom))] pointer-events-none select-none"
      style={{ touchAction: 'none' }}
    >
      {/* Left Thumb Cluster: Tap-to-Toggle RUN pill + Generous Left/Right Pad */}
      <div className="flex flex-col items-start gap-2 pointer-events-auto" style={{ touchAction: 'none' }}>
        <button
          type="button"
          aria-label={sprintOn ? 'Sprint On' : 'Sprint Off'}
          aria-pressed={sprintOn}
          onPointerDown={handleToggleSprint}
          className={`px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wider inline-flex items-center gap-1 border transition-colors active:scale-95 ${
            sprintOn
              ? 'bg-[#ffe4ee] border-[#ff6893] text-[#d94674] shadow-sm'
              : 'hud-panel border-[#f2cdd9] text-[#5a4258]'
          }`}
        >
          <Zap className={`w-3 h-3 ${sprintOn ? 'text-[#ff6590] fill-[#ff6590]' : 'text-[#f59e0b]'}`} />
          <span>{sprintOn ? 'RUN ON' : 'RUN'}</span>
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Move Left"
            {...bindHold('left')}
            className="hud-panel w-14 h-14 sm:w-15 sm:h-15 rounded-2xl flex items-center justify-center text-[#372c3c] border-[#f2cdd9] active:scale-95 active:bg-[#ffedf3] transition-transform"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            aria-label="Move Right"
            {...bindHold('right')}
            className="hud-panel w-14 h-14 sm:w-15 sm:h-15 rounded-2xl flex items-center justify-center text-[#372c3c] border-[#f2cdd9] active:scale-95 active:bg-[#ffedf3] transition-transform"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Right Thumb Cluster: Compact Magic + Highlighted Use + Large Stitched Jump */}
      <div className="flex items-end gap-2 pointer-events-auto" style={{ touchAction: 'none' }}>
        <button
          type="button"
          aria-label="Magical Action"
          onPointerDown={(e) => {
            e.preventDefault();
            onMagic();
          }}
          className="hud-panel w-12 h-12 rounded-2xl flex flex-col items-center justify-center text-[#8f6ad6] border-[#d9ccf8] active:scale-95 active:bg-[#f4eeff]"
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-[9px] font-bold tracking-wider mt-0.5">MAGIC</span>
        </button>

        <button
          type="button"
          aria-label="Interact"
          onPointerDown={(e) => {
            e.preventDefault();
            onInteract();
          }}
          className={`hud-panel w-13 h-13 rounded-2xl flex flex-col items-center justify-center active:scale-95 transition-colors ${
            hasNearbyInteractable
              ? 'border-[#ff6893] bg-[#ffe4ee] text-[#d94674] shadow-[0_0_16px_rgba(255,104,147,0.38)]'
              : 'text-[#6e5b70] border-[#f2cdd9] opacity-85'
          }`}
        >
          <Hand className="w-4 h-4" />
          <span className="text-[9px] font-bold tracking-wider mt-0.5">USE</span>
        </button>

        <button
          type="button"
          aria-label="Jump"
          {...bindHold('jump')}
          className="surprise-btn-pink w-16 h-16 rounded-full flex flex-col items-center justify-center text-white active:scale-95"
        >
          <ArrowUp className="w-6 h-6 text-white" />
          <span className="text-[10px] font-bold tracking-wider">JUMP</span>
        </button>
      </div>
    </div>
  );
}
