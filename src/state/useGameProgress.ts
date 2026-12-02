import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { AREAS, SURPRISE_ITEMS } from '../data/levels';
import { AreaId, GameProgressState, GameSettings, SurpriseId, ToastNotice } from '../types/game';

const STORAGE_KEY = 'allu_magical_birthday_adventure_v1';

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicEnabled: true,
  showControlsHint: true,
  touchControlsMode: 'auto',
  reducedParticles: false,
  graphicsMode: 'auto',
};

const ALL_AREA_IDS: AreaId[] = [
  'dewglass-atrium',
  'whispering-gardens',
  'starlight-conservatory',
];

const INITIAL_PROGRESS: GameProgressState = {
  currentAreaId: 'dewglass-atrium',
  unlockedAreas: ALL_AREA_IDS,
  completedAreas: [],
  loveCoins: 0,
  collectedIds: [],
  litLanternIds: [],
  awakenedBellIds: [],
  unlockedSurprises: [],
  unlockedJournalIds: ['entry_arrival'],
  celebrationUnlocked: false,
  cakeCut: false,
  letterOpened: false,
  giftOpened: false,
  settings: DEFAULT_SETTINGS,
};

function loadSavedProgress(): GameProgressState {
  if (typeof window === 'undefined') return INITIAL_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<GameProgressState>;
    return {
      ...INITIAL_PROGRESS,
      ...parsed,
      loveCoins: Math.max(0, Number(parsed.loveCoins) || 0),
      unlockedAreas: ALL_AREA_IDS,
      completedAreas: Array.isArray(parsed.completedAreas) ? parsed.completedAreas : [],
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      litLanternIds: Array.isArray(parsed.litLanternIds) ? parsed.litLanternIds : [],
      awakenedBellIds: Array.isArray(parsed.awakenedBellIds) ? parsed.awakenedBellIds : [],
      unlockedSurprises: Array.isArray(parsed.unlockedSurprises) ? parsed.unlockedSurprises : [],
      unlockedJournalIds:
        Array.isArray(parsed.unlockedJournalIds) && parsed.unlockedJournalIds.length > 0
          ? parsed.unlockedJournalIds
          : ['entry_arrival'],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return INITIAL_PROGRESS;
  }
}

export function useGameProgress() {
  const [progress, setProgress] = useState<GameProgressState>(loadSavedProgress);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((text: string, tone: ToastNotice['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [progress]);

  useEffect(() => {
    soundEngine.setConfig(progress.settings.soundEnabled, progress.settings.musicEnabled);
  }, [progress.settings.soundEnabled, progress.settings.musicEnabled]);

  const recordCollectible = useCallback(
    (id: string, type: 'heart' | 'crystal', coinValue: number) => {
      if (coinValue <= 0) return;
      let added = false;
      let unlockedFirstCrystal = false;

      setProgress((prev) => {
        if (prev.collectedIds.includes(id)) return prev;
        added = true;
        const nextCollected = [...prev.collectedIds, id];
        const nextJournal = [...prev.unlockedJournalIds];
        if (type === 'crystal' && !nextJournal.includes('entry_first_crystal')) {
          nextJournal.push('entry_first_crystal');
          unlockedFirstCrystal = true;
        }
        return {
          ...prev,
          loveCoins: Math.max(0, prev.loveCoins + coinValue),
          collectedIds: nextCollected,
          unlockedJournalIds: nextJournal,
        };
      });

      if (added) {
        if (type === 'heart') {
          soundEngine.playHeart();
          pushToast(`+${coinValue} Love Coins 💗 (Magical Heart)`, 'coin');
        } else {
          soundEngine.playCrystal();
          pushToast(`+${coinValue} Love Coins 💗 (Rare Crystal)`, 'coin');
        }
        if (unlockedFirstCrystal) {
          pushToast('New Journal Entry: Glasslight & Warmth', 'info');
        }
      }
    },
    [pushToast]
  );

  const lightLantern = useCallback(
    (id: string) => {
      let litNow = false;
      setProgress((prev) => {
        if (prev.litLanternIds.includes(id)) return prev;
        litNow = true;
        const nextLanterns = [...prev.litLanternIds, id];
        const nextJournal = [...prev.unlockedJournalIds];
        if (!nextJournal.includes('entry_lanterns')) {
          nextJournal.push('entry_lanterns');
        }
        return {
          ...prev,
          litLanternIds: nextLanterns,
          unlockedJournalIds: nextJournal,
        };
      });

      if (litNow) {
        soundEngine.playCrystal();
        pushToast('Whispering Lantern lit! ✨', 'info');
      }
    },
    [pushToast]
  );

  const ringBell = useCallback(
    (id: string) => {
      let rangNow = false;

      setProgress((prev) => {
        if (prev.awakenedBellIds.includes(id)) return prev;
        rangNow = true;
        const nextBells = [...prev.awakenedBellIds, id];
        const nextJournal = [...prev.unlockedJournalIds];
        if (!nextJournal.includes('entry_bells')) {
          nextJournal.push('entry_bells');
        }

        return {
          ...prev,
          awakenedBellIds: nextBells,
          unlockedJournalIds: nextJournal,
        };
      });

      if (rangNow) {
        soundEngine.playBell();
        pushToast('Magical Bell chimed! 🔔', 'info');
      }
    },
    [pushToast]
  );

  const enterPortal = useCallback(
    (targetAreaId: AreaId): boolean => {
      let firstVisitBonus = false;
      setProgress((prev) => {
        const nextCompleted = [...prev.completedAreas];
        let bonus = 0;
        if (!nextCompleted.includes(prev.currentAreaId)) {
          nextCompleted.push(prev.currentAreaId);
          bonus = 30;
          firstVisitBonus = true;
        }

        const nextJournal = [...prev.unlockedJournalIds];
        if (prev.currentAreaId === 'dewglass-atrium' && !nextJournal.includes('entry_area1_complete')) {
          nextJournal.push('entry_area1_complete');
        }
        if (targetAreaId === 'whispering-gardens' && !nextJournal.includes('entry_gardens')) {
          nextJournal.push('entry_gardens');
        }
        if (targetAreaId === 'starlight-conservatory' && !nextJournal.includes('entry_conservatory')) {
          nextJournal.push('entry_conservatory');
        }

        return {
          ...prev,
          currentAreaId: targetAreaId,
          unlockedAreas: ALL_AREA_IDS,
          completedAreas: nextCompleted,
          unlockedJournalIds: nextJournal,
          loveCoins: prev.loveCoins + bonus,
        };
      });

      soundEngine.playPurchase();
      if (firstVisitBonus) {
        pushToast(`+30 Love Coins 💗 Welcome to ${AREAS[targetAreaId].name}`, 'mission');
      } else {
        pushToast(`Entered ${AREAS[targetAreaId].name}`, 'info');
      }
      return true;
    },
    [pushToast]
  );

  const travelToArea = useCallback(
    (areaId: AreaId) => {
      setProgress((prev) => ({
        ...prev,
        currentAreaId: areaId,
        unlockedAreas: ALL_AREA_IDS,
      }));
      pushToast(`Arrived at ${AREAS[areaId].name}`, 'info');
      return true;
    },
    [pushToast]
  );

  const purchaseSurprise = useCallback(
    (id: SurpriseId): { ok: boolean; message: string } => {
      const item = SURPRISE_ITEMS.find((s) => s.id === id);
      if (!item) return { ok: false, message: 'Item not found.' };

      if (progress.unlockedSurprises.includes(id)) {
        return { ok: true, message: 'Already unlocked!' };
      }

      if (progress.loveCoins < item.price) {
        const needed = item.price - progress.loveCoins;
        soundEngine.playError();
        const msg = `You need ${needed} more Love Coins 💗 to unlock ${item.name}.`;
        pushToast(msg, 'warning');
        return { ok: false, message: msg };
      }

      setProgress((prev) => {
        if (prev.unlockedSurprises.includes(id) || prev.loveCoins < item.price) {
          return prev;
        }
        return {
          ...prev,
          loveCoins: Math.max(0, prev.loveCoins - item.price),
          unlockedSurprises: [...prev.unlockedSurprises, id],
        };
      });

      soundEngine.playPurchase();
      pushToast(`Unlocked ${item.name}!`, 'mission');
      return { ok: true, message: `Unlocked ${item.name}!` };
    },
    [progress.loveCoins, progress.unlockedSurprises, pushToast]
  );

  const markSurpriseInteracted = useCallback((id: SurpriseId) => {
    setProgress((prev) => {
      const nextJournal = [...prev.unlockedJournalIds];
      if (id === 'cake' && !nextJournal.includes('entry_cake_cut')) {
        nextJournal.push('entry_cake_cut');
      }
      if (id === 'letter' && !nextJournal.includes('entry_letter_read')) {
        nextJournal.push('entry_letter_read');
      }
      if (id === 'gift' && !nextJournal.includes('entry_gift_opened')) {
        nextJournal.push('entry_gift_opened');
      }
      return {
        ...prev,
        cakeCut: id === 'cake' ? true : prev.cakeCut,
        letterOpened: id === 'letter' ? true : prev.letterOpened,
        giftOpened: id === 'gift' ? true : prev.giftOpened,
        unlockedJournalIds: nextJournal,
      };
    });
  }, []);

  const unlockCelebration = useCallback((): boolean => {
    setProgress((prev) => ({
      ...prev,
      celebrationUnlocked: true,
      completedAreas: prev.completedAreas.includes('starlight-conservatory')
        ? prev.completedAreas
        : [...prev.completedAreas, 'starlight-conservatory'],
    }));
    soundEngine.setCelebrationMode(true);
    soundEngine.playCelebrationFanfare();
    return true;
  }, []);

  const updateSettings = useCallback((partial: Partial<GameSettings>) => {
    setProgress((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const replayAdventure = useCallback(() => {
    // Keeps unlocked surprises & Love Coins or gives a fresh journey option?
    // "Add a replay adventure button" -> return to Area 1 while letting player replay areas smoothly
    soundEngine.setCelebrationMode(false);
    setProgress((prev) => ({
      ...prev,
      currentAreaId: 'dewglass-atrium',
    }));
    pushToast('Returned to Dewglass Atrium to explore again!', 'info');
  }, [pushToast]);

  const resetAllProgress = useCallback(() => {
    soundEngine.setCelebrationMode(false);
    setProgress(INITIAL_PROGRESS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    pushToast('Adventure progress reset.', 'info');
  }, [pushToast]);

  const totalHeartsCollected = progress.collectedIds.filter((id) => id.includes('heart')).length;
  const totalCrystalsCollected = progress.collectedIds.filter((id) => id.includes('crystal')).length;

  return {
    progress,
    toasts,
    totalHeartsCollected,
    totalCrystalsCollected,
    pushToast,
    recordCollectible,
    lightLantern,
    ringBell,
    enterPortal,
    travelToArea,
    purchaseSurprise,
    markSurpriseInteracted,
    unlockCelebration,
    updateSettings,
    replayAdventure,
    resetAllProgress,
  };
}
