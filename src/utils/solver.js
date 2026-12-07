import { Solver } from 'rubiks-cube-solver';

export function solveCube(scramble) {
  const solver = new Solver(scramble);
  solver.solve();
  return {
    moves: solver.getMoves(),
    partitions: solver.getPartitions(),
    moveArray: solver.getMoves().split(' ').filter(m => m)
  };
}

export function parseScramble(scramble) {
  return scramble.trim().split(/\s+/).filter(m => m.length > 0);
}

export function validateScramble(scramble) {
  const moves = parseScramble(scramble);
  return moves.every(move => /^[RULFBDMES][2']?$/i.test(move));
}

export function getInverseScramble(scramble) {
  const moves = parseScramble(scramble);
  return moves
    .slice()
    .reverse()
    .map(move => {
      if (move.endsWith("'")) return move.slice(0, -1);
      if (move.endsWith('2')) return move;
      return move + "'";
    })
    .join(' ');
}