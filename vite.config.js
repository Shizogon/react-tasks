import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

const copyAsTaskFile = () => ({
  name: 'copy-as-task-file',
  closeBundle() {
    const src = resolve(__dirname, 'dist/index.html')
    const dest = resolve(__dirname, 'tasks')
    copyFileSync(src, dest)
    console.log('✓ dist/index.html скопирован в ./tasks')
  }
})

export default defineConfig({
  plugins: [react(), viteSingleFile(), copyAsTaskFile()],
  build: {
    target: 'es2018'
  },
  esbuild: {
    target: 'es2018'
  }
})