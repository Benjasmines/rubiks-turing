import { useState, useCallback, useEffect } from 'react';
import { RubiksCube3DAnimated, createAnimationQueue } from './components/RubiksCube3D';
import { TuringMachineVisualization } from './components/TuringMachine';
import { solveCube, validateScramble } from './utils/solver';
import { getCubeStateFromScramble } from './utils/cubeState';
import './App.css';

const SCRAMBLE_EXAMPLES = [
  "R U R' U' R' F R2 U' R' U' R U R' F'",
  "R U2 R' U' R U' R'",
  "F R U R' U' F'",
  "R U R' U R U2 R'",
  "R' F R' B2 R F' R' B2 R2",
];

function ScrambleInput({ value, onChange, onSolve, onRandom, solving, error }) {
  return (
    <div className="scramble-input">
      <label htmlFor="scramble">Scramble (space-separated moves)</label>
      <div className="input-group">
        <textarea
          id="scramble"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="R U R' U' R' F R2 U' R' U' R U R' F'"
          rows={2}
          disabled={solving}
        />
        {error && <span className="error-message">Invalid move notation</span>}
      </div>
      <div className="input-actions">
        <button className="btn btn-primary" onClick={onSolve} disabled={solving || !value.trim()}>
          {solving ? 'Solving...' : 'Solve Cube'}
        </button>
        <button className="btn btn-secondary" onClick={onRandom} disabled={solving}>
          Random Scramble
        </button>
      </div>
      <div className="examples">
        Examples:{' '}
        {SCRAMBLE_EXAMPLES.map((ex, i) => (
          <button
            key={i}
            className="example-btn"
            onClick={() => onChange(ex)}
            disabled={solving}
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}

function SolutionDisplay({ solution, partitions, moveCount, onCopy, onAnimate }) {
  if (!solution) return null;

  const formatPartition = (name, moves) => {
    const moveArray = typeof moves === 'string' ? moves.split(' ') : moves;
    return (
      <div key={name} className="partition">
        <div className="partition-header">
          <span className="partition-name">{name.toUpperCase()}</span>
          <span className="partition-count">{moveArray.length} moves</span>
        </div>
        <div className="partition-moves">
          {moveArray.map((move, i) => (
            <span key={i} className="move-badge">{move}</span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="solution-display">
      <div className="solution-header">
        <h3>Solution Found</h3>
        <div className="solution-stats">
          <span>{moveCount} moves</span>
          <button className="btn btn-ghost" onClick={onCopy}>
            Copy
          </button>
          <button className="btn btn-primary" onClick={onAnimate}>
            Animate
          </button>
        </div>
      </div>
      <div className="solution-moves">
        {solution.split(' ').map((move, i) => (
          <span key={i} className="move-badge">{move}</span>
        ))}
      </div>
      {partitions && (
        <div className="partitions">
          {Object.entries(partitions).map(([name, moves]) => formatPartition(name, moves))}
        </div>
      )}
    </div>
  );
}

function CubeVisualization({ scramble, animating, animationQueue, onAnimationComplete }) {
  const [cubeState, setCubeState] = useState(() => getCubeStateFromScramble(scramble));

  useEffect(() => {
    setCubeState(getCubeStateFromScramble(scramble));
  }, [scramble]);

  return (
    <div className="cube-visualization">
      <div className="viz-header">
        <h3>3D Cube</h3>
        <div className="viz-controls">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => setCubeState(getCubeStateFromScramble(scramble))}
            disabled={animating}
          >
            Reset
          </button>
        </div>
      </div>
      <div className="cube-canvas">
        <RubiksCube3DAnimated
          cubeState={cubeState}
          animationQueue={animationQueue}
          onQueueComplete={onAnimationComplete}
        />
      </div>
      <div className="cube-legend">
        <span>F: Front (Green)</span>
        <span>R: Right (Red)</span>
        <span>U: Up (White)</span>
        <span>D: Down (Yellow)</span>
        <span>L: Left (Orange)</span>
        <span>B: Back (Blue)</span>
      </div>
    </div>
  );
}

function App() {
  const [scramble, setScramble] = useState('');
  const [solution, setSolution] = useState(null);
  const [partitions, setPartitions] = useState(null);
  const [moveCount, setMoveCount] = useState(0);
  const [solving, setSolving] = useState(false);
  const [error, setError] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [animationQueue, setAnimationQueue] = useState([]);
  const [showTuring, setShowTuring] = useState(false);

  const handleSolve = useCallback(async () => {
    if (!validateScramble(scramble)) {
      setError(true);
      return;
    }
    setError(false);
    setSolving(true);
    setSolution(null);
    setPartitions(null);

    try {
      const result = solveCube(scramble);
      console.log('Solver result:', result);
      console.log('Moves array:', result.moveArray);
      setSolution(result.moves);
      setPartitions(result.partitions);
      setMoveCount(result.moveArray.length);
    } catch (err) {
      console.error('Solve error:', err);
      setError(true);
    } finally {
      setSolving(false);
    }
  }, [scramble]);

  const handleRandom = useCallback(() => {
    const moves = ['R', 'R\'', 'R2', 'U', 'U\'', 'U2', 'F', 'F\'', 'F2', 
                   'D', 'D\'', 'D2', 'L', 'L\'', 'L2', 'B', 'B\'', 'B2'];
    const scrambleLength = 20 + Math.floor(Math.random() * 6);
    const randomScramble = Array.from({ length: scrambleLength }, () => 
      moves[Math.floor(Math.random() * moves.length)]
    ).join(' ');
    setScramble(randomScramble);
  }, []);

  const handleAnimate = useCallback(() => {
    if (!solution) return;
    const queue = createAnimationQueue(solution.split(' '));
    setAnimationQueue(queue);
    setAnimating(true);
  }, [solution]);

  const handleAnimationComplete = useCallback(() => {
    setAnimating(false);
    setAnimationQueue([]);
  }, []);

  const handleCopy = useCallback(() => {
    if (solution) {
      navigator.clipboard.writeText(solution);
    }
  }, [solution]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Rubik's Cube Solver with Turing Machine</h1>
        <p className="subtitle">CFOP Solver • 3D Visualization • Turing Machine Simulation</p>
      </header>

      <main className="app-main">
        <div className="panel input-panel">
          <ScrambleInput
            value={scramble}
            onChange={setScramble}
            onSolve={handleSolve}
            onRandom={handleRandom}
            solving={solving}
            error={error}
          />
        </div>

        <div className="panel solution-panel">
          <SolutionDisplay
            solution={solution}
            partitions={partitions}
            moveCount={moveCount}
            onCopy={handleCopy}
            onAnimate={handleAnimate}
          />
        </div>

        <div className="panel visualization-panel">
          <CubeVisualization
            scramble={scramble}
            solution={solution}
            animating={animating}
            animationQueue={animationQueue}
            onAnimationComplete={handleAnimationComplete}
          />
        </div>
      </main>

      {showTuring && solution && (
        <div className="turing-panel">
          <div className="turing-header">
            <h2>Turing Machine Simulation</h2>
            <button className="btn btn-ghost" onClick={() => setShowTuring(false)}>
              Close
            </button>
          </div>
          <TuringMachineVisualization
            scramble={scramble}
            solution={solution}
            partitions={partitions}
            onComplete={() => console.log('TM Complete')}
          />
        </div>
      )}

      <footer className="app-footer">
        <button 
          className="btn btn-secondary"
          onClick={() => setShowTuring(true)}
          disabled={!solution}
        >
          Show Turing Machine
        </button>
        <div className="move-notation">
          <strong>Notation:</strong> R U F D L B (clockwise) | R' U' F' D' L' B' (counter-clockwise) | R2 U2 F2 D2 L2 B2 (double)
        </div>
      </footer>
    </div>
  );
}

export default App;