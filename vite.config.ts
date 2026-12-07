import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  plugins: [tailwindcss()],
  build: {
    minify: true,
    rolldownOptions: { output: { banner: '/* TaskHarbor. Bundled dependency notices: LICENSES.txt */' } },
    outDir: 'panel/build',
    emptyOutDir: true,
    lib: { entry: 'src/ui/main.ts', formats: ['es'], fileName: () => 'app.js', cssFileName: 'controls' },
  },
})
