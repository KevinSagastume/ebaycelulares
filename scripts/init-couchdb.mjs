#!/usr/bin/env node
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SERVIDOR = process.env.COUCHDB_ORIGIN || 'http://127.0.0.1:5984'

async function leerEnv() {
  const resultado = {}
  try {
    const texto = await fs.readFile(path.join(ROOT, '.env'), 'utf8')
    for (const linea of texto.split(/\r?\n/)) {
      const match = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!match) continue
      let valor = match[2].trim()
      if (
        (valor.startsWith('"') && valor.endsWith('"')) ||
        (valor.startsWith("'") && valor.endsWith("'"))
      ) {
        valor = valor.slice(1, -1)
      }
      resultado[match[1]] = valor
    }
  } catch {
    // sin .env: valores por defecto
  }
  return resultado
}

const env = await leerEnv()
const DB = env.VITE_COUCHDB_DB || 'fpi-imagenes'
const USER = env.VITE_COUCHDB_USER || ''
const PASS = env.VITE_COUCHDB_PASS || ''
const USER_ID = Buffer.from(`${USER}:${PASS}`).toString('base64')

async function peticion(metodo, ruta, { cuerpo, auth = true, headers = {} } = {}) {
  const cabeceras = { ...headers }
  if (auth && USER) cabeceras.Authorization = `Basic ${USER_ID}`
  const esBinario = Buffer.isBuffer(cuerpo)
  if (cuerpo !== undefined && !esBinario) {
    cabeceras['Content-Type'] = 'application/json'
  }
  const respuesta = await fetch(`${SERVIDOR}${ruta}`, {
    method: metodo,
    headers: cabeceras,
    body:
      cuerpo === undefined
        ? undefined
        : esBinario
          ? cuerpo
          : JSON.stringify(cuerpo)
  })
  // En admin-party PouchDB rechaza Basic Auth: reintentar sin credenciales.
  if (respuesta.status === 401 && auth && USER) {
    return peticion(metodo, ruta, { cuerpo, auth: false, headers })
  }
  return respuesta
}

async function crearBases() {
  const bases = ['_users', '_replicator', '_global_changes', DB]
  for (const base of bases) {
    const respuesta = await peticion('PUT', `/${encodeURIComponent(base)}`)
    if ([201, 202, 200, 412].includes(respuesta.status)) {
      console.log(`Base ${base}: ${respuesta.status}`)
    } else {
      console.warn(
        `Base ${base}: status ${respuesta.status} ${await respuesta.text()}`
      )
    }
  }
}

async function configurarCors() {
  const opciones = [
    ['httpd', 'enable_cors', true],
    ['chttpd', 'enable_cors', true],
    ['cors', 'origins', '*'],
    ['cors', 'credentials', true],
    ['cors', 'methods', 'GET, PUT, POST, HEAD, DELETE'],
    ['cors', 'headers', 'accept, authorization, content-type, origin, referer']
  ]
  let fallos = 0
  for (const [seccion, clave, valor] of opciones) {
    try {
      const respuesta = await peticion('PUT', `/_config/${seccion}/${clave}`, {
        cuerpo: valor
      })
      if (respuesta.ok) {
        console.log(`CORS ${seccion}.${clave}: ${respuesta.status}`)
      } else {
        fallos += 1
        console.warn(`CORS ${seccion}.${clave}: status ${respuesta.status}`)
      }
    } catch (error) {
      fallos += 1
      console.warn(`CORS ${seccion}.${clave}: ${error.message}`)
    }
  }

  if (fallos > 0) {
    // Fallback: escribir la configuración en el archivo que usa pouchdb-server.
    const rutaConfig = path.join(ROOT, '.data', 'pouchdb-config.json')
    let configuracion = {}
    try {
      configuracion = JSON.parse(await fs.readFile(rutaConfig, 'utf8'))
    } catch {
      configuracion = {}
    }
    for (const [seccion, clave, valor] of opciones) {
      configuracion[seccion] = { ...(configuracion[seccion] || {}), [clave]: valor }
    }
    await fs.mkdir(path.dirname(rutaConfig), { recursive: true })
    await fs.writeFile(rutaConfig, JSON.stringify(configuracion, null, 2), 'utf8')
    console.warn(
      `CORS: ${fallos} ajustes vía API fallaron; se escribió ${rutaConfig} como fallback`
    )
  }
}

function mime(nombre) {
  const ext = path.extname(nombre).toLowerCase()
  return (
    {
      '.webp': 'image/webp',
      '.jpeg': 'image/jpeg',
      '.jpg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.avif': 'image/avif'
    }[ext] || 'application/octet-stream'
  )
}

async function hayDocumentos() {
  const respuesta = await peticion('GET', `/${DB}/_all_docs?limit=1`)
  if (!respuesta.ok) return false
  const datos = await respuesta.json()
  return Array.isArray(datos.rows) && datos.rows.length > 0
}

const anuncios = [
  {
    _id: 'celular-001',
    titulo: 'iPhone 13 Pro 128 GB — como nuevo',
    marca: 'Apple',
    modelo: 'iPhone 13 Pro',
    sistema: 'iOS',
    pantalla: '6.1" OLED',
    precio: 699,
    estado: 'Como nuevo',
    descripcion:
      'Terminal en excelente estado, sin rayones, batería al 92 %. Incluye caja y cable original.',
    vendedor: 'María Rodríguez',
    telefono: '+34 600 111 222',
    fotos: ['6691266-800-auto.webp', '6691267-800-auto.webp']
  },
  {
    _id: 'celular-002',
    titulo: 'Samsung Galaxy S23 Ultra 256 GB',
    marca: 'Samsung',
    modelo: 'Galaxy S23 Ultra',
    sistema: 'Android',
    pantalla: '6.8" AMOLED',
    precio: 849,
    estado: 'Buen estado',
    descripcion:
      'Cámara de 200 MP, S-Pen incluido. Funciona perfectamente, con funda y protector desde el primer día.',
    vendedor: 'Carlos Méndez',
    telefono: '+34 600 333 444',
    fotos: ['6691268-800-auto.webp', '6691269-800-auto.webp']
  },
  {
    _id: 'celular-003',
    titulo: 'Xiaomi Redmi Note 12 128 GB',
    marca: 'Xiaomi',
    modelo: 'Redmi Note 12',
    sistema: 'Android',
    pantalla: '6.67" AMOLED',
    precio: 219,
    estado: 'Reacondicionado',
    descripcion:
      'Revisado y probado, sin defectos. Ideal como segundo móvil o regalo. Envío en 24 h.',
    vendedor: 'Lucía Fernández',
    telefono: '+34 600 555 666',
    fotos: ['6691270-800-auto.webp', '6691271-800-auto.webp']
  }
]

async function sembrarAnuncios() {
  if (await hayDocumentos()) {
    console.log(`La base ${DB} ya tiene documentos; no se resembra`)
    return
  }

  const documents = anuncios.map((anuncio) => {
    const doc = { ...anuncio }
    delete doc.fotos
    return {
      ...doc,
      type: 'celular',
      fecha: new Date().toISOString(),
      imagenes: [] // las fotos se guardan como attachments
    }
  })

  const respuesta = await peticion('POST', `/${DB}/_bulk_docs`, {
    cuerpo: { docs: documents }
  })
  if (!respuesta.ok) {
    throw new Error(`_bulk_docs falló: ${respuesta.status} ${await respuesta.text()}`)
  }
  const resultado = await respuesta.json()
  const revs = new Map()
  for (const fila of resultado) {
    if (fila.ok) revs.set(fila.id, fila.rev)
  }
  console.log(`Sembrados ${revs.size} anuncios en ${DB}`)

  const carpetaFotos = path.join(ROOT, 'fotos-propias')
  for (const anuncio of anuncios) {
    let rev = revs.get(anuncio._id)
    if (!rev) continue
    for (const nombreArchivo of anuncio.fotos) {
      const ruta = path.join(carpetaFotos, nombreArchivo)
      let bytes
      try {
        bytes = await fs.readFile(ruta)
      } catch {
        console.warn(`No encontré la foto ${ruta}; se omite`)
        continue
      }
      const nombreAdjunto = encodeURIComponent(nombreArchivo)
      const subida = await peticion(
        'PUT',
        `/${DB}/${encodeURIComponent(anuncio._id)}/${nombreAdjunto}?rev=${encodeURIComponent(rev)}`,
        {
          cuerpo: bytes,
          headers: { 'Content-Type': mime(nombreArchivo) }
        }
      )
      if (subida.ok) {
        const datos = await subida.json()
        rev = datos.rev
        console.log(`Adjunto ${nombreArchivo} -> ${anuncio._id} (${subida.status})`)
      } else {
        console.warn(
          `No se pudo adjuntar ${nombreArchivo}: ${subida.status} ${await subida.text()}`
        )
      }
    }
  }
}

console.log(`Inicializando CouchDB-compatible en ${SERVIDOR}`)
await crearBases()
await configurarCors()
await sembrarAnuncios()
console.log('Inicialización terminada')
