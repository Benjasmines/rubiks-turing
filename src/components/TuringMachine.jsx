import { useState, useEffect, useRef, useCallback } from 'react';

const TAPE_SYMBOLS = {
  BLANK: '□',
  START: '▶',
  END: '◀',
  HEAD: '▼',
  CUBE_F: 'F',
  CUBE_R: 'R',
  CUBE_U: 'U',
  CUBE_D: 'D',
  CUBE_L: 'L',
  CUBE_B: 'B',
};

const STATES = {
  INIT: 'q₀',
  READ_SCRAMBLE: 'q₁',
  SOLVE_CROSS: 'q₂',
  SOLVE_F2L: 'q₃',
  SOLVE_OLL: 'q₄',
  SOLVE_PLL: 'q₅',
  OUTPUT: 'q₆',
  HALT: 'q₇',
};

const STATE_COLORS = {
  [STATES.INIT]: '#4ade80',
  [STATES.READ_SCRAMBLE]: '#60a5fa',
  [STATES.SOLVE_CROSS]: '#fbbf24',
  [STATES.SOLVE_F2L]: '#f97316',
  [STATES.SOLVE_OLL]: '#ec4899',
  [STATES.SOLVE_PLL]: '#a855f7',
  [STATES.OUTPUT]: '#22d3ee',
  [STATES.HALT]: '#ef4444',
};

const STATE_LABELS = {
  [STATES.INIT]: 'Initialize',
  [STATES.READ_SCRAMBLE]: 'Read Scramble',
  [STATES.SOLVE_CROSS]: 'Solve Cross',
  [STATES.SOLVE_F2L]: 'Solve F2L',
  [STATES.SOLVE_OLL]: 'Solve OLL',
  [STATES.SOLVE_PLL]: 'Solve PLL',
  [STATES.OUTPUT]: 'Output Solution',
  [STATES.HALT]: 'Halt',
};

function TapeCell({ symbol, isHead, isActive, index, headPosition }) {
  const isCurrentHead = isHead && index === headPosition;
  
  return (
    <div
      className={`tape-cell ${isCurrentHead ? 'head' : ''} ${isActive ? 'active' : ''}`}
      style={{
        '--cell-color': isCurrentHead ? '#fbbf24' : isActive ? '#60a5fa' : '#374151',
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

function StateIndicator({ currentState, states, onStateClick }) {
  return (
    <div className="state-indicator">
      <div className="state-label">Current State:</div>
      <div className="state-bubbles">
        {Object.entries(states).map(([key, label]) => (
          <button
            key={key}
            className={`state-bubble ${currentState === key ? 'active' : ''}`}
            style={{
              backgroundColor: currentState === key ? STATE_COLORS[key] : '#374151',
              borderColor: currentState === key ? STATE_COLORS[key] : '#4b5563',
            }}
            onClick={() => onStateClick(key)}
            disabled={true}
            title={label}
          >
            {key}
            <span className="state-tooltip">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function TransitionTable({ transitions, currentTransition }) {
  return (
    <div className="transition-table">
      <div className="table-header">Transition Rules (δ)</div>
      <table>
        <thead>
          <tr>
            <th>Current State</th>
            <th>Read Symbol</th>
            <th>Write Symbol</th>
            <th>Move</th>
            <th>Next State</th>
          </tr>
        </thead>
        <tbody>
          {transitions.map((t, i) => (
            <tr key={i} className={currentTransition === i ? 'active' : ''}>
              <td>{t.fromState}</td>
              <td>{t.read}</td>
              <td>{t.write}</td>
              <td>{t.move === 'L' ? '←' : t.move === 'R' ? '→' : '●'}</td>
              <td>{t.toState}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
  const [speed, setSpeed] = useState(500);
  const [transitions, setTransitions] = useState([]);
  const [currentTransition, setCurrentTransition] = useState(-1);
  const [totalSteps, setTotalSteps] = useState(0);
  
  const stepRef = useRef(0);

  const initializeTape = useCallback(() => {
    const scrambleMoves = scramble.trim() ? scramble.trim().split(/\s+/) : [];
    const solutionMoves = solution ? solution.split(/\s+/) : [];
    
    const tapeContent = [
      TAPE_SYMBOLS.START,
      ...scrambleMoves.map(m => TAPE_SYMBOLS[`CUBE_${m.replace(/[2']/g, '')}`] || m),
      TAPE_SYMBOLS.END,
      ...solutionMoves.map(m => TAPE_SYMBOLS[`CUBE_${m.replace(/[2']/g, '')}`] || m),
      TAPE_SYMBOLS.END,
    ];
    
    setTape(tapeContent);
    setHeadPosition(0);
    setCurrentState(STATES.INIT);
    setStep(0);
    stepRef.current = 0;
  }, [scramble, solution]);

  const buildTransitions = useCallback(() => {
    const trans = [
      { fromState: STATES.INIT, read: TAPE_SYMBOLS.START, write: TAPE_SYMBOLS.START, move: 'R', toState: STATES.READ_SCRAMBLE },
      { fromState: STATES.READ_SCRAMBLE, read: TAPE_SYMBOLS.CUBE_F, write: TAPE_SYMBOLS.CUBE_F, move: 'R', toState: STATES.READ_SCRAMBLE },
      { fromState: STATES.READ_SCRAMBLE, read: TAPE_SYMBOLS.CUBE_R, write: TAPE_SYMBOLS.CUBE_R, move: 'R', toState: STATES.READ_SCRAMBLE },
      { fromState: STATES.READ_SCRAMBLE, read: TAPE_SYMBOLS.CUBE_U, write: TAPE_SYMBOLS.CUBE_U, move: 'R', toState: STATES.READ_SCRAMBLE },
      { fromState: STATES.READ_SCRAMBLE, read: TAPE_SYMBOLS.CUBE_D, write: TAPE_SYMBOLS.CUBE_D, move: 'R', toState: STATES.READ_SCRAMBLE },
      { fromState: STATES.READ_SCRAMBLE, read: TAPE_SYMBOLS.CUBE_L, write: TAPE_SYMBOLS.CUBE_L, move: 'R', toState: STATES.READ_SCRAMBLE },
      { fromState: STATES.READ_SCRAMBLE, read: TAPE_SYMBOLS.CUBE_B, write: TAPE_SYMBOLS.CUBE_B, move: 'R', toState: STATES.READ_SCRAMBLE },
      { fromState: STATES.READ_SCRAMBLE, read: TAPE_SYMBOLS.END, write: TAPE_SYMBOLS.END, move: 'R', toState: STATES.SOLVE_CROSS },
      { fromState: STATES.SOLVE_CROSS, read: TAPE_SYMBOLS.END, write: TAPE_SYMBOLS.END, move: 'R', toState: STATES.SOLVE_F2L },
      { fromState: STATES.SOLVE_F2L, read: TAPE_SYMBOLS.END, write: TAPE_SYMBOLS.END, move: 'R', toState: STATES.SOLVE_OLL },
      { fromState: STATES.SOLVE_OLL, read: TAPE_SYMBOLS.END, write: TAPE_SYMBOLS.END, move: 'R', toState: STATES.SOLVE_PLL },
      { fromState: STATES.SOLVE_PLL, read: TAPE_SYMBOLS.END, write: TAPE_SYMBOLS.END, move: 'R', toState: STATES.OUTPUT },
      { fromState: STATES.OUTPUT, read: TAPE_SYMBOLS.CUBE_F, write: TAPE_SYMBOLS.CUBE_F, move: 'R', toState: STATES.OUTPUT },
      { fromState: STATES.OUTPUT, read: TAPE_SYMBOLS.CUBE_R, write: TAPE_SYMBOLS.CUBE_R, move: 'R', toState: STATES.OUTPUT },
      { fromState: STATES.OUTPUT, read: TAPE_SYMBOLS.CUBE_U, write: TAPE_SYMBOLS.CUBE_U, move: 'R', toState: STATES.OUTPUT },
      { fromState: STATES.OUTPUT, read: TAPE_SYMBOLS.CUBE_D, write: TAPE_SYMBOLS.CUBE_D, move: 'R', toState: STATES.OUTPUT },
      { fromState: STATES.OUTPUT, read: TAPE_SYMBOLS.CUBE_L, write: TAPE_SYMBOLS.CUBE_L, move: 'R', toState: STATES.OUTPUT },
      { fromState: STATES.OUTPUT, read: TAPE_SYMBOLS.CUBE_B, write: TAPE_SYMBOLS.CUBE_B, move: 'R', toState: STATES.OUTPUT },
      { fromState: STATES.OUTPUT, read: TAPE_SYMBOLS.END, write: TAPE_SYMBOLS.END, move: 'R', toState: STATES.HALT },
    ];
    setTransitions(trans);
    setTotalSteps(trans.length + 5);
  }, []);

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

  const runAnimationRef = useRef(null);
  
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

  const visibleTapeStart = Math.max(0, headPosition - 10);
  const visibleTapeEnd = Math.min(tape.length, headPosition + 11);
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

      <StateIndicator 
        currentState={currentState} 
        states={STATE_LABELS}
        onStateClick={() => {}}
      />

      <div className="tape-container">
        <div className="tape-track">
          {visibleTape.map((symbol, i) => (
            <TapeCell
              key={visibleTapeStart + i}
              symbol={symbol}
              isHead={true}
              isActive={false}
              index={visibleTapeStart + i}
              headPosition={headPosition}
            />
          ))}
        </div>
        <div className="tape-legend">
          <span>▶ Start</span>
          <span>□ Blank</span>
          <span>F R U D L B</span>
          <span>◀ End</span>
          <span>▼ Head</span>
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