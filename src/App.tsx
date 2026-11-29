import { useEffect } from 'react';
import { GameBoard } from './components/board/GameBoard';
import { SplendorSoundtrack } from './components/audio/SplendorSoundtrack';
import { ConsentBanner } from './components/analytics/ConsentBanner';
import { useColorblindMode } from './hooks/useColorblindMode';
import { useDebugJewelKeyboardEgg } from './hooks/useDebugEasterEgg';
import { useGameStore } from './store/gameStore';
import { GamePhase } from './models/GameState';

function App() {
  const { enabled: colorblindMode } = useColorblindMode();
  const phase = useGameStore((s) => s.phase);
  useDebugJewelKeyboardEgg();
  
  useEffect(() => {
    if (colorblindMode) {
      document.body.classList.add('colorblind-mode');
    } else {
      document.body.classList.remove('colorblind-mode');
    }
  }, [colorblindMode]);
  
  return (
    <>
      <SplendorSoundtrack />
      <GameBoard />
      {/* Only on setup so the banner never covers in-game controls or Start Game under a bottom overlay */}
      {phase === GamePhase.SETUP && <ConsentBanner />}
    </>
  );
}

export default App;
