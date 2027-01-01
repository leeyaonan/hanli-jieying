import {readFile} from 'node:fs/promises'
import {basename, posix} from 'node:path'
import {packModel} from './pack-model.mjs'

// Pack before Rollup computes content hashes. A change to either the model
// or the encoder gets a new URL, even under a one-year immutable cache.
export function delivery() {
  return {
    name: 'scene-delivery',
    apply: 'build',
    enforce: 'pre',
    async load(id) {
      const [file, query] = id.split('?')
      if (!file.endsWith('.glb') || !new URLSearchParams(query).has('url')) return
      this.addWatchFile(file)
      // Both runtime exports already contain meshopt-compressed views.
      const bytes = await readFile(file)
      const source = ['mu_v004.glb','faxiang_v034.glb'].includes(basename(file)) ? bytes : await packModel(bytes)
      const ref = this.emitFile({type:'asset', name:basename(file), source})
      return 'export default import.meta.ROLLUP_FILE_URL_' + ref
    },
    // The browser can start transfers during JS parsing, terrain creation
    // and shader setup. Match Three.js request modes so it reuses the bytes.
    transformIndexHtml: {
      order: 'post',
      handler(html, {path, bundle}) {
        const lab = path.endsWith('/faxiang.html')
        // Hint only shared models in static HTML. preloadModels starts the
        // selected flask and apparition before entry.
        const models = Object.values(bundle).filter(asset =>
          !asset.names?.includes('feng_v005.glb') &&
          asset.type === 'asset' && asset.fileName.endsWith('.glb') &&
          (lab ? asset.names.includes('faxiang.glb') : !asset.names.some(name=>
            ['jade_flask.glb','faxiang.glb','faxiang_v034.glb'].includes(name))))
        // Deterministic hints, starting with the largest transfer.
        models.sort((a,b) => b.source.length - a.source.length)
        return models.map(asset => ({
          tag: 'link', injectTo: 'head',
          attrs: {
            rel: 'preload', as: 'fetch', crossorigin: 'anonymous',
            href: posix.relative(posix.dirname(path), '/' + asset.fileName),
          },
        }))
      },
    },
  }
}
