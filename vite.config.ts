import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { loadContent } from './src/content/load.ts'
import type { LangId } from './src/data/types.ts'

const CONTENT = resolve(import.meta.dirname, 'content')
const PREFIX = 'virtual:content/'

/** Turns content/<lang>/*.yaml into a checked data module, so no YAML parser is shipped to the browser. */
function courseContent(): Plugin {
  return {
    name: 'course-content',
    resolveId: (id) => (id.startsWith(PREFIX) ? `\0${id}` : undefined),
    load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return
      const lang = id.slice(PREFIX.length + 1) as LangId
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(loadContent(CONTENT, lang)))})`
    },
    configureServer(server) {
      server.watcher.add(CONTENT)
      server.watcher.on('all', (_event, file) => {
        if (!file.startsWith(CONTENT)) return
        for (const [id, mod] of server.moduleGraph.idToModuleMap) if (id.startsWith(`\0${PREFIX}`)) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), courseContent()],
})
