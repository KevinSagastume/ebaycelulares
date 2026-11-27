import axios from 'axios'

export const BASE = (import.meta.env.VITE_COUCHDB_URL || '/couchdb').replace(
  /\/$/,
  ''
)
export const DB = import.meta.env.VITE_COUCHDB_DB || 'fpi-imagenes'
export const USER = import.meta.env.VITE_COUCHDB_USER || ''
export const PASS = import.meta.env.VITE_COUCHDB_PASS || ''

export const api = axios.create({
  baseURL: `${BASE}/${DB}`,
  timeout: 20000
})

// En admin-party, PouchDB rechaza Basic Auth con 401. El primer 401 desactiva
// la autenticación para el resto de la sesión y reintenta la petición.
if (USER) {
  api.defaults.auth = { username: USER, password: PASS }
}

api.interceptors.response.use(
  (respuesta) => respuesta,
  async (error) => {
    const config = error.config
    if (
      error.response?.status === 401 &&
      config &&
      !config.__retriedNoAuth &&
      USER
    ) {
      config.__retriedNoAuth = true
      api.defaults.auth = null
      config.auth = null
      if (config.headers) {
        delete config.headers.Authorization
        delete config.headers.authorization
      }
      return api.request(config)
    }
    return Promise.reject(error)
  }
)

function idEncoding(id = '') {
  return encodeURIComponent(id)
}

export function buildImageUrls(doc) {
  const urls = []
  const agregar = (url) => {
    if (typeof url === 'string' && url.trim() && !urls.includes(url)) {
      urls.push(url)
    }
  }

  const adjuntos = doc?._attachments || {}
  for (const [nombre, meta] of Object.entries(adjuntos)) {
    // CouchDB/PouchDB marca los adjuntos como "stub" en _all_docs y en el GET
    // normal; aun así la metadata basta para construir su URL pública.
    if (!meta || typeof meta !== 'object') continue
    if (meta.content_type && !meta.content_type.startsWith('image/')) continue
    const rev = meta.rev || doc._rev || ''
    agregar(
      `${BASE}/${DB}/${idEncoding(doc._id)}/${idEncoding(nombre)}?rev=${encodeURIComponent(rev)}`
    )
  }

  const imagenes = Array.isArray(doc?.imagenes) ? doc.imagenes : []
  for (const imagen of imagenes) {
    if (!imagen) continue
    if (
      typeof imagen === 'string' &&
      (imagen.startsWith('data:') ||
        imagen.startsWith('http://') ||
        imagen.startsWith('https://') ||
        imagen.startsWith('/'))
    ) {
      agregar(imagen)
    } else if (typeof imagen === 'object' && imagen.url) {
      agregar(imagen.url)
    }
  }

  agregar(doc?.imagen)
  agregar(doc?.image)
  return urls
}

export function normalizarDoc(doc = {}) {
  const imagenes = buildImageUrls(doc)
  return {
    id: doc._id || '',
    _id: doc._id || '',
    _rev: doc._rev || '',
    titulo: doc.titulo || 'Anuncio sin título',
    marca: doc.marca || '',
    modelo: doc.modelo || '',
    sistema: doc.sistema || '',
    pantalla: doc.pantalla || '',
    precio: Number(doc.precio) || 0,
    estado: doc.estado || '',
    descripcion: doc.descripcion || '',
    vendedor: doc.vendedor || '',
    telefono: doc.telefono || '',
    fecha: doc.fecha || '',
    imagenes,
    imagen: imagenes[0] || '',
    raw: doc
  }
}

export async function obtenerAnuncios() {
  const { data } = await api.get('/_all_docs', {
    params: { include_docs: 'true', descending: 'true' }
  })
  const filas = Array.isArray(data?.rows) ? data.rows : []
  return filas
    .filter((fila) => fila.id && !fila.id.startsWith('_design/'))
    .map((fila) => fila.doc)
    .filter(
      (doc) =>
        doc && (doc.type === 'celular' || doc.titulo || doc.marca || doc.modelo)
    )
    .map(normalizarDoc)
}

export async function obtenerAnuncioPorId(id) {
  const { data } = await api.get(`/${idEncoding(id)}`)
  return normalizarDoc(data)
}

export async function subirFoto(docId, rev, archivo, index = 0) {
  const original = (archivo.name || `foto-${index + 1}`)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
  const nombre = `foto-${index + 1}-${original}`.slice(0, 120)
  const contenido = await archivo.arrayBuffer()
  const { data } = await api.put(
    `/${idEncoding(docId)}/${encodeURIComponent(nombre)}`,
    contenido,
    {
      params: { rev },
      headers: { 'Content-Type': archivo.type || 'application/octet-stream' }
    }
  )
  return data
}

function archivoADataUrl(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onload = () => resolve(lector.result)
    lector.onerror = () => reject(lector.error)
    lector.readAsDataURL(archivo)
  })
}

export async function crearAnuncio(datos, archivosFotos = []) {
  const doc = {
    type: 'celular',
    titulo: datos.titulo || '',
    marca: datos.marca || '',
    modelo: datos.modelo || '',
    sistema: datos.sistema || '',
    pantalla: datos.pantalla || '',
    precio: Number(datos.precio) || 0,
    estado: datos.estado || '',
    descripcion: datos.descripcion || '',
    vendedor: datos.vendedor || '',
    telefono: datos.telefono || '',
    fecha: datos.fecha || new Date().toISOString(),
    imagenes: []
  }

  const respuesta = await api.post('/', doc)
  const id = respuesta.data.id
  let rev = respuesta.data.rev
  let subidas = 0

  for (let i = 0; i < archivosFotos.length; i += 1) {
    try {
      const resultado = await subirFoto(id, rev, archivosFotos[i], i)
      rev = resultado.rev
      subidas += 1
    } catch (error) {
      console.error('No se pudo subir el adjunto; se usará fallback', error)
    }
  }

  let docFinal
  try {
    docFinal = (await api.get(`/${idEncoding(id)}`)).data
  } catch {
    docFinal = { ...doc, _id: id, _rev: rev }
  }

  // Último recurso: guardar las fotos como dataURL dentro del documento.
  if (archivosFotos.length && subidas < archivosFotos.length) {
    try {
      const dataUrls = await Promise.all(archivosFotos.map(archivoADataUrl))
      const respuestaFinal = await api.put(`/${idEncoding(id)}`, {
        ...docFinal,
        imagenes: dataUrls
      })
      docFinal = { ...docFinal, _rev: respuestaFinal.data.rev, imagenes: dataUrls }
    } catch (error) {
      console.error('Fallback con dataURLs tampoco disponible', error)
    }
  }

  return normalizarDoc(docFinal)
}

export default {
  obtenerAnuncios,
  obtenerAnuncioPorId,
  subirFoto,
  crearAnuncio,
  normalizarDoc,
  buildImageUrls
}
