import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { GameEngine } from '../engine/GameEngine';
import { AreaId, EngineHudSnapshot, GameProgressState, InputState } from '../types/game';

export interface GameCanvasHandle {
  setTouchInput: (partial: Partial<InputState>) => void;
  triggerInteract: () => void;
  triggerMagic: () => void;
  resetPosition: () => void;
}

interface GameCanvasProps {
  progress: GameProgressState;
  paused: boolean;
  smoothMode: boolean;
  suspendRender: boolean;
  onCollect: (id: string, type: 'heart' | 'crystal', coinValue: number) => void;
  onLightLantern: (id: string) => void;
  onRingBell: (id: string) => void;
  onEnterPortal: (targetAreaId: AreaId) => void;
  onShowShrineMessage: (message: string) => void;
  onTriggerCelebration: () => void;
  onHudUpdate: (snapshot: EngineHudSnapshot) => void;
  onTogglePause: () => void;
}

export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(function GameCanvas(
  {
    progress,
    paused,
    smoothMode,
    suspendRender,
    onCollect,
    onLightLantern,
    onRingBell,
    onEnterPortal,
    onShowShrineMessage,
    onTriggerCelebration,
    onHudUpdate,
    onTogglePause,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const callbacksRef = useRef({
    onCollect,
    onLightLantern,
    onRingBell,
    onEnterPortal,
    onShowShrineMessage,
    onTriggerCelebration,
    onHudUpdate,
    onTogglePause,
  });

  useEffect(() => {
    callbacksRef.current = {
      onCollect,
      onLightLantern,
      onRingBell,
      onEnterPortal,
      onShowShrineMessage,
      onTriggerCelebration,
      onHudUpdate,
      onTogglePause,
    };
  }, [
    onCollect,
    onLightLantern,
    onRingBell,
    onEnterPortal,
    onShowShrineMessage,
    onTriggerCelebration,
    onHudUpdate,
    onTogglePause,
  ]);

  useImperativeHandle(ref, () => ({
    setTouchInput: (partial) => engineRef.current?.setInput(partial),
    triggerInteract: () => engineRef.current?.triggerInteract(),
    triggerMagic: () => engineRef.current?.triggerMagic(),
    resetPosition: () => engineRef.current?.resetPosition(),
  }));

  // Initialize GameEngine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(
      canvas,
      progress.currentAreaId,
      {
        collectedIds: progress.collectedIds,
        litLanternIds: progress.litLanternIds,
        awakenedBellIds: progress.awakenedBellIds,
        reducedParticles: progress.settings.reducedParticles,
        smoothMode,
      },
      {
        onCollect: (id, type, coinValue) => callbacksRef.current.onCollect(id, type, coinValue),
        onLightLantern: (id) => callbacksRef.current.onLightLantern(id),
        onRingBell: (id) => callbacksRef.current.onRingBell(id),
        onEnterPortal: (target) => callbacksRef.current.onEnterPortal(target),
        onShowShrineMessage: (msg) => callbacksRef.current.onShowShrineMessage(msg),
        onTriggerCelebration: () => callbacksRef.current.onTriggerCelebration(),
        onPlaySound: (sfx) => {
          if (sfx === 'jump') soundEngine.playJump();
          else if (sfx === 'bounce') soundEngine.playBounce();
          else if (sfx === 'magic') soundEngine.playMagic();
        },
        onHudUpdate: (snapshot) => callbacksRef.current.onHudUpdate(snapshot),
      }
    );

    engineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync area changes
  useEffect(() => {
    engineRef.current?.setArea(progress.currentAreaId);
  }, [progress.currentAreaId]);

  // Sync collectibles/lanterns/bells/settings
  useEffect(() => {
    engineRef.current?.syncExternalProgress({
      collectedIds: progress.collectedIds,
      litLanternIds: progress.litLanternIds,
      awakenedBellIds: progress.awakenedBellIds,
      reducedParticles: progress.settings.reducedParticles,
      smoothMode,
    });
  }, [
    progress.collectedIds,
    progress.litLanternIds,
    progress.awakenedBellIds,
    progress.settings.reducedParticles,
    smoothMode,
  ]);

  // Sync paused and suspendRender states
  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    engineRef.current?.setSuspendRender(suspendRender);
  }, [suspendRender]);

  // Keyboard bindings
  useEffect(() => {
    const keyMap = (e: KeyboardEvent, isDown: boolean) => {
      if (e.code === 'Escape' && isDown && !e.repeat) {
        e.preventDefault();
        callbacksRef.current.onTogglePause();
        return;
      }

      const engine = engineRef.current;
      if (!engine) return;

      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          engine.setInput({ left: isDown });
          break;
        case 'KeyD':
        case 'ArrowRight':
          engine.setInput({ right: isDown });
          break;
        case 'Space':
        case 'KeyW':
        case 'ArrowUp':
          if (isDown) e.preventDefault();
          engine.setInput({ jump: isDown });
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          engine.setInput({ sprint: isDown });
          break;
        case 'KeyE':
          engine.setInput({ interact: isDown });
          break;
        case 'KeyJ':
          engine.setInput({ magic: isDown });
          break;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => keyMap(e, true);
    const onKeyUp = (e: KeyboardEvent) => keyMap(e, false);
    const onBlur = () => {
      engineRef.current?.setInput({
        left: false,
        right: false,
        jump: false,
        sprint: false,
        interact: false,
        magic: false,
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full block"
      style={{ touchAction: 'none' }}
    />
  );
});
