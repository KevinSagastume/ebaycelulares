import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

// Quasar carga .env, pero leemos las variables que aún no estén en process.env
// para no sobrescribir las que exporta scripts/deploy-temporal.sh en el build.
try {
  const contenido = fs.readFileSync(new URL('./.env', import.meta.url), 'utf8')
  for (const linea of contenido.split(/\r?\n/)) {
    const match = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!match) continue
    const clave = match[1]
    if (process.env[clave] !== undefined) continue
    let valor = match[2].trim()
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1)
    }
    process.env[clave] = valor
  }
} catch {
  // .env es opcional en CI
}

export default function (/* ctx */) {
  return {
    boot: ['pinia'],
    css: ['app.scss'],
    extras: ['roboto-font', 'material-icons'],
    framework: {
      plugins: ['Notify'],
      config: {
        notify: {
          position: 'top',
          timeout: 2200
        }
      }
    },
    build: {
      vueRouterMode: 'hash',
      alias: {
        services: fileURLToPath(new URL('./src/services', import.meta.url)),
        stores: fileURLToPath(new URL('./src/stores', import.meta.url)),
        composables: fileURLToPath(new URL('./src/composables', import.meta.url))
      },
      env: {
        VITE_COUCHDB_URL: process.env.VITE_COUCHDB_URL || '/couchdb',
        VITE_COUCHDB_DB: process.env.VITE_COUCHDB_DB || 'fpi-imagenes',
        VITE_COUCHDB_USER: process.env.VITE_COUCHDB_USER || '',
        VITE_COUCHDB_PASS: process.env.VITE_COUCHDB_PASS || ''
      }
    },
    devServer: {
      proxy: {
        '/couchdb': {
          target:
            process.env.VITE_COUCHDB_PROXY_TARGET || 'http://127.0.0.1:5984',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/couchdb/, '')
        }
      }
    }
  }
}
