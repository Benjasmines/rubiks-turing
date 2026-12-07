import { useState, useEffect, useRef, useCallback } from 'react';

const TAPE_SYMBOLS = {
  BLANK: '□',
  START: '▶',
  END: '◀',
  HEAD: '▼',
};

const STATES = {
  INIT: 'q₀',
  READ_SCRAMBLE: 'q₁',
  PARSE_MOVE: 'q₂',
  SOLVE_CROSS: 'q₃',
  SOLVE_F2L: 'q₄',
  SOLVE_OLL: 'q₅',
  SOLVE_PLL: 'q₆',
  OUTPUT: 'q₇',
  HALT: 'q₈',
};

const STATE_COLORS = {
  [STATES.INIT]: '#4ade80',
  [STATES.READ_SCRAMBLE]: '#60a5fa',
  [STATES.PARSE_MOVE]: '#fbbf24',
  [STATES.SOLVE_CROSS]: '#f97316',
  [STATES.SOLVE_F2L]: '#ec4899',
  [STATES.SOLVE_OLL]: '#a855f7',
  [STATES.SOLVE_PLL]: '#22d3ee',
  [STATES.OUTPUT]: '#f472b6',
  [STATES.HALT]: '#ef4444',
};

const STATE_LABELS = {
  [STATES.INIT]: 'Initialize',
  [STATES.READ_SCRAMBLE]: 'Read Scramble',
  [STATES.PARSE_MOVE]: 'Parse Move',
  [STATES.SOLVE_CROSS]: 'Solve Cross',
  [STATES.SOLVE_F2L]: 'Solve F2L',
  [STATES.SOLVE_OLL]: 'Solve OLL',
  [STATES.SOLVE_PLL]: 'Solve PLL',
  [STATES.OUTPUT]: 'Output Solution',
  [STATES.HALT]: 'Halt',
};

function TapeCell({ symbol, isHead, index, headPosition }) {
  const isCurrentHead = isHead && index === headPosition;
  
  return (
    <div
      className={`tape-cell ${isCurrentHead ? 'head' : ''}`}
      style={{
        borderColor: isCurrentHead ? '#fbbf24' : '#4b5563',
        background: isCurrentHead ? 'rgba(251, 191, 36, 0.1)' : '#1f2937',
      }}
    >
      <div className="cell-content">
        {isCurrentHead ? (
          <>
            <span className="head-marker">▼</span>
            <span className="symbol">{symbol}</span>
          </>
        ) : (
          <span className="symbol">{symbol}</span>
        )}
      </div>
      <div className="cell-index">{index}</div>
    </div>
  );
}

function StateIndicator({ currentState }) {
  return (
    <div className="state-indicator">
      <div className="state-label">Current State: {currentState} — {STATE_LABELS[currentState]}</div>
      <div className="state-bubbles">
        {Object.entries(STATE_LABELS).map(([key, label]) => (
          <div
            key={key}
            className={`state-bubble ${currentState === key ? 'active' : ''}`}
            style={{
              backgroundColor: currentState === key ? STATE_COLORS[key] : '#374151',
              borderColor: currentState === key ? STATE_COLORS[key] : '#4b5563',
            }}
            title={label}
          >
            {key}
          </div>
        ))}
      </div>
    </div>
  );
}

function TransitionTable({ transitions, currentTransition }) {
  return (
    <div className="transition-table">
      <div className="table-header">Transition Rules (δ)</div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Current State</th>
              <th>Read</th>
              <th>Write</th>
              <th>Move</th>
              <th>Next State</th>
            </tr>
          </thead>
          <tbody>
            {transitions.map((t, i) => (
              <tr key={i} className={currentTransition === i ? 'active' : ''}>
                <td>{t.fromState}</td>
                <td><code>{t.read}</code></td>
                <td><code>{t.write}</code></td>
                <td>{t.move === 'L' ? '←' : t.move === 'R' ? '→' : '●'}</td>
                <td>{t.toState}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StepControls({ 
  isRunning, 
  isPaused, 
  step, 
  totalSteps, 
  speed, 
  onPlay, 
  onPause, 
  onStep, 
  onReset, 
  onSpeedChange 
}) {
  return (
    <div className="step-controls">
      <div className="step-info">
        Step {step} / {totalSteps}
      </div>
      <div className="control-buttons">
        <button className="btn btn-secondary" onClick={onReset} disabled={isRunning && !isPaused}>
          ⏮ Reset
        </button>
        <button 
          className={`btn ${isRunning && !isPaused ? 'btn-danger' : 'btn-primary'}`}
          onClick={isRunning ? onPause : onPlay}
        >
          {isRunning && !isPaused ? '⏸ Pause' : '▶ Play'}
        </button>
        <button className="btn btn-secondary" onClick={onStep} disabled={isRunning && !isPaused}>
          ⏭ Step
        </button>
      </div>
      <div className="speed-control">
        <label>
          Speed: {speed}ms
          <input
            type="range"
            min="50"
            max="2000"
            value={speed}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
}

function extractFace(move) {
  return move.charAt(0).toUpperCase();
}

function formatMove(move) {
  return move
    .replace(/'/g, '′')
    .replace(/2/g, '²');
}

export function TuringMachineVisualization({ 
  scramble, 
  solution, 
  onComplete 
}) {
  const [tape, setTape] = useState([]);
  const [headPosition, setHeadPosition] = useState(0);
  const [currentState, setCurrentState] = useState(STATES.INIT);
  const [step, setStep] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(400);
  const [transitions, setTransitions] = useState([]);
  const [currentTransition, setCurrentTransition] = useState(-1);
  const [totalSteps, setTotalSteps] = useState(0);
  
  const runAnimationRef = useRef(null);
  const stepRef = useRef(0);

  const initializeTape = useCallback(() => {
    const scrambleMoves = scramble.trim() ? scramble.trim().split(/\s+/) : [];
    const solutionMoves = solution ? solution.split(/\s+/) : [];
    
    const tapeContent = [
      TAPE_SYMBOLS.START,
      ...scrambleMoves.map(m => formatMove(m)),
      TAPE_SYMBOLS.END,
      TAPE_SYMBOLS.START,
      ...solutionMoves.map(m => formatMove(m)),
      TAPE_SYMBOLS.END,
    ];
    
    setTape(tapeContent);
    setHeadPosition(0);
    setCurrentState(STATES.INIT);
    setStep(0);
    stepRef.current = 0;
    setCurrentTransition(-1);
  }, [scramble, solution]);

  const buildTransitions = useCallback(() => {
    const scrambleMoves = scramble.trim() ? scramble.trim().split(/\s+/) : [];
    const solutionMoves = solution ? solution.split(/\s+/) : [];
    const uniqueScrambleFaces = [...new Set(scrambleMoves.map(extractFace))];
    const uniqueSolutionFaces = [...new Set(solutionMoves.map(extractFace))];
    const allFaces = [...new Set([...uniqueScrambleFaces, ...uniqueSolutionFaces])];
    
    const trans = [
      { fromState: STATES.INIT, read: TAPE_SYMBOLS.START, write: TAPE_SYMBOLS.START, move: 'R', toState: STATES.READ_SCRAMBLE },
    ];
    
    allFaces.forEach(face => {
      trans.push(
        { fromState: STATES.READ_SCRAMBLE, read: face, write: face, move: 'R', toState: STATES.READ_SCRAMBLE },
        { fromState: STATES.OUTPUT, read: face, write: face, move: 'R', toState: STATES.OUTPUT }
      );
    });
    
    trans.push(
      { fromState: STATES.READ_SCRAMBLE, read: TAPE_SYMBOLS.END, write: TAPE_SYMBOLS.END, move: 'R', toState: STATES.SOLVE_CROSS },
      { fromState: STATES.SOLVE_CROSS, read: TAPE_SYMBOLS.START, write: TAPE_SYMBOLS.START, move: 'R', toState: STATES.SOLVE_F2L },
      { fromState: STATES.SOLVE_F2L, read: TAPE_SYMBOLS.START, write: TAPE_SYMBOLS.START, move: 'R', toState: STATES.SOLVE_OLL },
      { fromState: STATES.SOLVE_OLL, read: TAPE_SYMBOLS.START, write: TAPE_SYMBOLS.START, move: 'R', toState: STATES.SOLVE_PLL },
      { fromState: STATES.SOLVE_PLL, read: TAPE_SYMBOLS.START, write: TAPE_SYMBOLS.START, move: 'R', toState: STATES.OUTPUT },
      { fromState: STATES.OUTPUT, read: TAPE_SYMBOLS.END, write: TAPE_SYMBOLS.END, move: 'R', toState: STATES.HALT },
    );
    
    setTransitions(trans);
    setTotalSteps(trans.length);
  }, [scramble, solution]);

  useEffect(() => {
    initializeTape();
    buildTransitions();
  }, [initializeTape, buildTransitions]);

  const executeStep = useCallback(() => {
    if (stepRef.current >= transitions.length) {
      setIsRunning(false);
      if (onComplete) onComplete();
      return;
    }

    const transition = transitions[stepRef.current];
    const currentSymbol = tape[headPosition];
    
    if (transition.read !== currentSymbol && transition.read !== '*') {
      stepRef.current++;
      executeStep();
      return;
    }

    const newTape = [...tape];
    newTape[headPosition] = transition.write;
    setTape(newTape);

    let newHead = headPosition;
    if (transition.move === 'L') newHead = Math.max(0, headPosition - 1);
    else if (transition.move === 'R') newHead = Math.min(tape.length - 1, headPosition + 1);
    setHeadPosition(newHead);

    setCurrentState(transition.toState);
    setCurrentTransition(stepRef.current);
    stepRef.current++;
    setStep(stepRef.current);
  }, [tape, headPosition, transitions, onComplete]);

  const runAnimation = useCallback(() => {
    if (!isRunning || isPaused) return;
    
    executeStep();
    
    runAnimationRef.current = setTimeout(() => {
      runAnimation();
    }, speed);
  }, [isRunning, isPaused, speed, executeStep]);

  useEffect(() => {
    if (isRunning && !isPaused) {
      runAnimation();
    }
    return () => {
      if (runAnimationRef.current) clearTimeout(runAnimationRef.current);
    };
  }, [isRunning, isPaused, runAnimation]);

  const handlePlay = () => {
    if (!isRunning) {
      setIsRunning(true);
      setIsPaused(false);
    } else {
      setIsPaused(false);
    }
  };

  const handlePause = () => {
    setIsPaused(true);
  };

  const handleStep = () => {
    if (!isRunning) {
      setIsRunning(true);
      setIsPaused(true);
    }
    executeStep();
  };

  const handleReset = () => {
    if (runAnimationRef.current) clearTimeout(runAnimationRef.current);
    setIsRunning(false);
    setIsPaused(false);
    initializeTape();
    setCurrentTransition(-1);
  };

  const handleSpeedChange = (newSpeed) => {
    setSpeed(newSpeed);
  };

  const visibleRange = 12;
  const visibleTapeStart = Math.max(0, headPosition - visibleRange);
  const visibleTapeEnd = Math.min(tape.length, headPosition + visibleRange + 1);
  const visibleTape = tape.slice(visibleTapeStart, visibleTapeEnd);

  return (
    <div className="turing-machine">
      <div className="tm-header">
        <h3>Turing Machine Simulation</h3>
        <div className="tm-status">
          <span className={`status-badge ${isRunning ? (isPaused ? 'paused' : 'running') : 'stopped'}`}>
            {isRunning ? (isPaused ? 'Paused' : 'Running') : 'Stopped'}
          </span>
        </div>
      </div>

      <StateIndicator currentState={currentState} />

      <div className="tape-container">
        <div className="tape-track">
          {visibleTape.map((symbol, i) => (
            <TapeCell
              key={visibleTapeStart + i}
              symbol={symbol}
              isHead={true}
              index={visibleTapeStart + i}
              headPosition={headPosition}
            />
          ))}
        </div>
        <div className="tape-legend">
          <span>▶ Region Start</span>
          <span>◀ Region End</span>
          <span>F R U D L B</span>
          <span>▼ Head Position</span>
        </div>
      </div>

      <TransitionTable 
        transitions={transitions} 
        currentTransition={currentTransition}
      />

      <StepControls
        isRunning={isRunning}
        isPaused={isPaused}
        step={step}
        totalSteps={totalSteps}
        speed={speed}
        onPlay={handlePlay}
        onPause={handlePause}
        onStep={handleStep}
        onReset={handleReset}
        onSpeedChange={handleSpeedChange}
      />
    </div>
  );
}