import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const REPO_NAME = 'rubiks-turing'

export default defineConfig({
  base: `/${REPO_NAME}/`,
  plugins: [react()],
  optimizeDeps: {
    include: ['three', '@react-three/fiber', '@react-three/drei', 'rubiks-cube-solver'],
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    outDir: 'dist',
  },
})