import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useGameEngine } from '../hooks/useGameEngine';
import { GameCanvas } from './GameCanvas';
import { HUD } from './HUD';
import { UpgradeModal } from './UpgradeModal';
import { EpochEndModal } from './EpochEndModal';
import { TutorialOverlay } from './TutorialOverlay';
import { AudioPlayer } from './AudioPlayer';

export function GameScreen() {
  const navigate = useNavigate();
  const {
    state,
    setTool,
    handleNodeClick,
    handleConnectionClick,
    handleCanvasClick,
    moveNode,
    applyUpgrade,
    startNewEpoch,
    getUpgradeChoices,
    completeTutorial,
    handleWheelZoom,
  } = useGameEngine();

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') navigate('/');
      if (e.key === '1') setTool('select');
      if (e.key === '2') setTool('connect');
      if (e.key === '3') setTool('dropout');
      if (e.key === '4') setTool('place_hidden');
      if (e.key === '5') setTool('place_input');
      if (e.key === '6') setTool('place_output');
      if (e.key === '7') setTool('place_attention');
      if (e.key === '8') setTool('place_generative');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [navigate, setTool]);



  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        position: 'relative',
        fontFamily: "'Space Grotesk', 'Inter', sans-serif",
      }}
    >
      {/* Game canvas */}
      <GameCanvas
        state={state}
        onNodeClick={handleNodeClick}
        onConnectionClick={handleConnectionClick}
        onMoveNode={moveNode}
        onCanvasClick={handleCanvasClick}
        onWheelZoom={handleWheelZoom}
      />

      {/* HUD overlay */}
      <HUD state={state} onToolSelect={setTool} onUpgradeApply={applyUpgrade} />

      {/* Background Music */}
      <AudioPlayer />

      {/* Tutorial overlay */}
      {!state.tutorialCompleted && (
        <TutorialOverlay
          tutorialStep={state.tutorialStep}
          tutorialCompleted={state.tutorialCompleted}
          tutorialMessage={state.tutorialMessage}
          currentTool={state.selectedTool}
          onSkip={() => completeTutorial()}
        />
      )}



      {/* Epoch end modal */}
      {state.phase === 'epoch_end' && (
        <EpochEndModal
          state={state}
          onNewEpoch={(continueNet: boolean) => startNewEpoch(continueNet)}
        />
      )}
    </div>
  );
}
