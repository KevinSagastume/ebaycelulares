import { defineStore } from 'pinia'

const CLAVE = 'tiendacellphone_carrito'

function leerLocalStorage() {
  if (typeof localStorage === 'undefined') return []
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) || '[]')
    return Array.isArray(datos) ? datos : []
  } catch {
    return []
  }
}

export const useCarritoStore = defineStore('carrito', {
  state: () => ({
    items: leerLocalStorage()
  }),

  getters: {
    cantidadTotal(state) {
      return state.items.reduce(
        (total, item) => total + (Number(item.cantidad) || 0),
        0
      )
    },
    total(state) {
      return state.items.reduce(
        (suma, item) =>
          suma + (Number(item.precio) || 0) * (Number(item.cantidad) || 0),
        0
      )
    }
  },

  actions: {
    agregar(producto) {
      const encontrado = this.items.find((item) => item.id === producto.id)
      if (encontrado) {
        encontrado.cantidad = (Number(encontrado.cantidad) || 0) + 1
      } else {
        this.items.push({
          id: producto.id,
          titulo: producto.titulo || 'Anuncio sin título',
          precio: Number(producto.precio) || 0,
          imagen: producto.imagen || '',
          cantidad: 1
        })
      }
      this.persistir()
    },
    quitar(id) {
      this.items = this.items.filter((item) => item.id !== id)
      this.persistir()
    },
    incrementar(id) {
      const item = this.items.find((item) => item.id === id)
      if (item) item.cantidad = (Number(item.cantidad) || 0) + 1
      this.persistir()
    },
    decrementar(id) {
      const item = this.items.find((item) => item.id === id)
      if (!item) return
      item.cantidad = (Number(item.cantidad) || 0) - 1
      if (item.cantidad <= 0) this.quitar(id)
      else this.persistir()
    },
    actualizarCantidad(id, cantidad) {
      const valor = Math.max(0, Number(cantidad) || 0)
      const item = this.items.find((item) => item.id === id)
      if (!item) return
      if (valor === 0) this.quitar(id)
      else {
        item.cantidad = valor
        this.persistir()
      }
    },
    vaciar() {
      this.items = []
      this.persistir()
    },
    persistir() {
      if (typeof localStorage === 'undefined') return
      try {
        localStorage.setItem(CLAVE, JSON.stringify(this.items))
      } catch {
        // almacenamiento lleno o deshabilitado: el carrito sigue en memoria
      }
    }
  }
})
