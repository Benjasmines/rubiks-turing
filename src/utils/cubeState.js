import { RubiksCube } from 'rubiks-cube-solver';

const SOLVED_STATE = 'fffffffffrrrrrrrrruuuuuuuuudddddddddlllllllllbbbbbbbbb';

const FACE_COLORS = {
  f: '#00FF00', // Green (Front)
  r: '#FF0000', // Red (Right)
  u: '#FFFFFF', // White (Up)
  d: '#FFFF00', // Yellow (Down)
  l: '#FFA500', // Orange (Left)
  b: '#0000FF', // Blue (Back)
};

const FACE_NAMES = {
  f: 'front',
  r: 'right',
  u: 'up',
  d: 'down',
  l: 'left',
  b: 'back',
};

export function getCubeStateFromScramble(scramble) {
  const cube = RubiksCube.Solved();
  if (scramble.trim()) {
    cube.move(scramble);
  }
  return cube.toString();
}

export function getSolvedCubeState() {
  return SOLVED_STATE;
}

export function getFaceColors(cubeState) {
  const faces = {
    front: [],
    right: [],
    up: [],
    down: [],
    left: [],
    back: [],
  };

  let currentFace = '';
  for (let i = 0; i < cubeState.length; i++) {
    const color = cubeState[i];
    if (i < 9) currentFace = 'front';
    else if (i < 18) currentFace = 'right';
    else if (i < 27) currentFace = 'up';
    else if (i < 36) currentFace = 'down';
    else if (i < 45) currentFace = 'left';
    else currentFace = 'back';
    faces[currentFace].push(FACE_COLORS[color] || '#CCCCCC');
  }
  return faces;
}

export function getCubieData(cubeState) {
  const cube = new RubiksCube(cubeState);
  const cubies = [];
  
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue;
        
        const faces = [];
        if (z === 1) faces.push('front');
        if (z === -1) faces.push('back');
        if (x === 1) faces.push('right');
        if (x === -1) faces.push('left');
        if (y === 1) faces.push('up');
        if (y === -1) faces.push('down');
        
        const cubie = cube.getCubie(faces);
        if (cubie) {
          const colors = {};
          faces.forEach(face => {
            colors[face] = FACE_COLORS[cubie.getColorOfFace(face)] || '#CCCCCC';
          });
          cubies.push({
            position: [x, y, z],
            colors,
            faces,
          });
        }
      }
    }
  }
  return cubies;
}

export function applyMoveToState(cubeState, move) {
  const cube = new RubiksCube(cubeState);
  cube.move(move);
  return cube.toString();
}

export function applyMovesToState(cubeState, moves) {
  const cube = new RubiksCube(cubeState);
  cube.move(moves);
  return cube.toString();
}

export { FACE_COLORS, FACE_NAMES, SOLVED_STATE };