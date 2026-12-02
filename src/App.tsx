import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameCanvas, GameCanvasHandle } from './components/GameCanvas';
import { HudOverlay } from './components/HudOverlay';
import { MobileControls } from './components/MobileControls';
import { TitleOverlay } from './components/TitleOverlay';
import { TopNav } from './components/TopNav';
import { AREAS } from './data/levels';
import { useGameProgress } from './state/useGameProgress';
import { ActiveModal, AreaId, EngineHudSnapshot, InputState, SurpriseId } from './types/game';

const CelebrationOverlay = lazy(() =>
  import('./components/CelebrationOverlay').then((m) => ({ default: m.CelebrationOverlay }))
);
const InventoryModal = lazy(() =>
  import('./components/InventoryModal').then((m) => ({ default: m.InventoryModal }))
);
const JournalModal = lazy(() =>
  import('./components/JournalModal').then((m) => ({ default: m.JournalModal }))
);
const JourneyModal = lazy(() =>
  import('./components/JourneyModal').then((m) => ({ default: m.JourneyModal }))
);
const PauseModal = lazy(() =>
  import('./components/PauseModal').then((m) => ({ default: m.PauseModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const BirthdayCakeModal = lazy(() =>
  import('./components/surprises/BirthdayCakeModal').then((m) => ({ default: m.BirthdayCakeModal }))
);
const BirthdayLetterModal = lazy(() =>
  import('./components/surprises/BirthdayLetterModal').then((m) => ({ default: m.BirthdayLetterModal }))
);
const MysteryGiftModal = lazy(() =>
  import('./components/surprises/MysteryGiftModal').then((m) => ({ default: m.MysteryGiftModal }))
);
const MemoryGalleryModal = lazy(() =>
  import('./components/surprises/MemoryGalleryModal').then((m) => ({ default: m.MemoryGalleryModal }))
);

export default function App() {
  const {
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
    resetAllProgress,
  } = useGameProgress();

  const canvasHandleRef = useRef<GameCanvasHandle | null>(null);
  const [showTitle, setShowTitle] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [showCelebration, setShowCelebration] = useState(false);
  const [shrineMessage, setShrineMessage] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [hud, setHud] = useState<EngineHudSnapshot>({
    health: 100,
    maxHealth: 100,
    areaProgress: 0,
    nearbyPrompt: null,
    magicCooldownRatio: 0,
  });

  const [isLowSpecMobile, setIsLowSpecMobile] = useState(false);

  useEffect(() => {
    const detectTouch = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const hasTouch = navigator.maxTouchPoints > 0;
      const small = window.innerWidth < 768;
      const touch = coarse || hasTouch || small;
      setIsTouchDevice(touch);

      const nav = navigator as Navigator & { deviceMemory?: number };
      const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 6;
      const lowRam = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
      setIsLowSpecMobile(touch || lowCores || lowRam);
    };
    detectTouch();
    window.addEventListener('resize', detectTouch);
    return () => window.removeEventListener('resize', detectTouch);
  }, []);

  const smoothMode =
    progress.settings.graphicsMode === 'smooth' ||
    (progress.settings.graphicsMode === 'auto' && isLowSpecMobile);

  const isGamePaused =
    showTitle || showCelebration || activeModal !== 'none' || shrineMessage !== null;

  const handleStartAdventure = useCallback(() => {
    soundEngine.unlock();
    setShowTitle(false);
  }, []);

  const handleToggleSound = useCallback(() => {
    soundEngine.unlock();
    updateSettings({ soundEnabled: !progress.settings.soundEnabled });
  }, [progress.settings.soundEnabled, updateSettings]);

  const handleTogglePause = useCallback(() => {
    if (showTitle) return;
    if (shrineMessage) {
      setShrineMessage(null);
      return;
    }
    if (showCelebration) {
      setShowCelebration(false);
      return;
    }
    setActiveModal((prev) => (prev === 'none' ? 'pause' : 'none'));
  }, [showTitle, shrineMessage, showCelebration]);

  const handleOpenSurprise = useCallback((id: SurpriseId) => {
    if (id === 'cake') setActiveModal('surprise-cake');
    else if (id === 'letter') setActiveModal('surprise-letter');
    else setActiveModal('surprise-gift');
  }, []);

  const handleEnterPortal = useCallback(
    (targetAreaId: AreaId) => {
      enterPortal(targetAreaId);
    },
    [enterPortal]
  );

  const handleTriggerCelebration = useCallback(() => {
    soundEngine.unlock();
    if (unlockCelebration()) {
      setShowCelebration(true);
    }
  }, [unlockCelebration]);

  const handleRestartArea = useCallback(() => {
    canvasHandleRef.current?.resetPosition();
    pushToast(`Returned to the entrance of ${AREAS[progress.currentAreaId].name}.`, 'info');
  }, [progress.currentAreaId, pushToast]);

  const handleTouchInput = useCallback((partial: Partial<InputState>) => {
    canvasHandleRef.current?.setTouchInput(partial);
  }, []);

  const handleTriggerInteract = useCallback(() => {
    canvasHandleRef.current?.triggerInteract();
  }, []);

  const handleTriggerMagic = useCallback(() => {
    canvasHandleRef.current?.triggerMagic();
  }, []);

  const showTouchControls =
    !showTitle &&
    !showCelebration &&
    activeModal === 'none' &&
    (progress.settings.touchControlsMode === 'always' ||
      (progress.settings.touchControlsMode === 'auto' && isTouchDevice));

  const hasSavedProgress =
    progress.collectedIds.length > 0 ||
    progress.loveCoins > 0 ||
    progress.completedAreas.length > 0;

  return (
    <main className={`relative w-full h-[100dvh] overflow-hidden surprise-bg ${smoothMode ? 'perf-smooth' : ''}`}>
      {/* Live Full-Width 2D Fantasy Platformer World */}
      <GameCanvas
        ref={canvasHandleRef}
        progress={progress}
        paused={isGamePaused}
        smoothMode={smoothMode}
        suspendRender={showCelebration}
        onCollect={recordCollectible}
        onLightLantern={lightLantern}
        onRingBell={ringBell}
        onEnterPortal={handleEnterPortal}
        onShowShrineMessage={setShrineMessage}
        onTriggerCelebration={handleTriggerCelebration}
        onHudUpdate={setHud}
        onTogglePause={handleTogglePause}
      />

      {/* Top Navigation */}
      <TopNav
        activeModal={activeModal}
        soundEnabled={progress.settings.soundEnabled}
        unlockedSurprisesCount={progress.unlockedSurprises.length}
        onOpenModal={(modal) => {
          soundEngine.unlock();
          setActiveModal(modal);
        }}
        onToggleSound={handleToggleSound}
      />

      {/* In-Game HUD */}
      {!showTitle && !showCelebration && (
        <HudOverlay
          hud={hud}
          progress={progress}
          totalHearts={totalHeartsCollected}
          totalCrystals={totalCrystalsCollected}
          toasts={toasts}
          shrineMessage={shrineMessage}
          onDismissShrine={() => setShrineMessage(null)}
          onTriggerInteract={handleTriggerInteract}
        />
      )}

      {/* Responsive Mobile Touch Controls */}
      <MobileControls
        visible={showTouchControls}
        hasNearbyInteractable={hud.nearbyPrompt !== null}
        onInputChange={handleTouchInput}
        onInteract={handleTriggerInteract}
        onMagic={handleTriggerMagic}
      />

      {/* Title Screen */}
      {showTitle && (
        <TitleOverlay hasProgress={hasSavedProgress} onStart={handleStartAdventure} />
      )}

      {/* Lazy-loaded Modals & Finale */}
      <Suspense fallback={null}>
        {activeModal === 'journey' && (
          <JourneyModal
            progress={progress}
            onTravel={travelToArea}
            onOpenCelebration={handleTriggerCelebration}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'journal' && (
          <JournalModal progress={progress} onClose={() => setActiveModal('none')} />
        )}

        {activeModal === 'inventory' && (
          <InventoryModal
            progress={progress}
            totalHearts={totalHeartsCollected}
            totalCrystals={totalCrystalsCollected}
            onPurchaseSurprise={purchaseSurprise}
            onOpenSurprise={handleOpenSurprise}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'settings' && (
          <SettingsModal
            settings={progress.settings}
            onPreviewFinale={() => {
              soundEngine.unlock();
              setShowTitle(false);
              setShowCelebration(true);
            }}
            onUpdateSettings={updateSettings}
            onResetProgress={resetAllProgress}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'pause' && (
          <PauseModal
            areaName={AREAS[progress.currentAreaId].name}
            onResume={() => setActiveModal('none')}
            onOpenModal={setActiveModal}
            onRestartArea={handleRestartArea}
          />
        )}

        {/* Birthday Surprises */}
        {activeModal === 'surprise-cake' && (
          <BirthdayCakeModal
            alreadyCut={progress.cakeCut}
            onCakeCut={() => markSurpriseInteracted('cake')}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'surprise-letter' && (
          <BirthdayLetterModal
            alreadyOpened={progress.letterOpened}
            onLetterOpened={() => markSurpriseInteracted('letter')}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'surprise-gift' && (
          <MysteryGiftModal
            alreadyOpened={progress.giftOpened}
            onGiftOpened={() => markSurpriseInteracted('gift')}
            onOpenGallery={() => {
              soundEngine.unlock();
              soundEngine.playMagic();
              setActiveModal('memory-gallery');
            }}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'memory-gallery' && (
          <MemoryGalleryModal
            onClose={() => {
              setActiveModal('none');
              setShowCelebration(false);
            }}
          />
        )}

        {/* Final Birthday Celebration */}
        {showCelebration && activeModal === 'none' && (
          <CelebrationOverlay
            musicEnabled={progress.settings.musicEnabled && progress.settings.soundEnabled}
            smoothMode={smoothMode}
            onToggleMusic={() =>
              updateSettings({
                soundEnabled: true,
                musicEnabled: !progress.settings.musicEnabled,
              })
            }
            onCakeCut={() => markSurpriseInteracted('cake')}
            onLetterOpened={() => markSurpriseInteracted('letter')}
            onOpenSurprise={handleOpenSurprise}
            onClose={() => setShowCelebration(false)}
          />
        )}
      </Suspense>
    </main>
  );
}
