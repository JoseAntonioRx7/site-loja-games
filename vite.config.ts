import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
/** Rotas como /produto/teclado-mg-k1 funcionam em hospedagens estáticas sem regra de reescrita (GitHub Pages etc.). */
function spa404(): Plugin {
  return {
    name: 'spa-404',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const html = bundle['index.html']
      if (html && html.type === 'asset') this.emitFile({ type: 'asset', fileName: '404.html', source: html.source })
    },
  }
}

export default defineConfig({
  plugins: [react(), spa404()],
  server: { port: 5177, host: true },
  preview: { port: 4177 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        // Bibliotecas em chunks próprios: a cena 3D só baixa three quando necessário.
        codeSplitting: {
          groups: [
            // React primeiro e com prioridade: evita que o núcleo do React vá parar no chunk do three.
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'motion', test: /node_modules[\\/](gsap|lenis)[\\/]/, priority: 20 },
            { name: 'three', test: /node_modules[\\/](three|@react-three|three-stdlib|troika|maath|meshline|camera-controls|zustand|its-fine|suspend-react|react-reconciler|react-use-measure|use-sync-external-store)/, priority: 10 },
          ],
        },
      },
    },
  },
})
