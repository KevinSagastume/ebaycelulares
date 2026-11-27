import { defineStore } from 'pinia'

function coincide(valor, busqueda) {
  return String(valor || '')
    .toLowerCase()
    .includes(String(busqueda || '').toLowerCase())
}

export const useFiltrosStore = defineStore('filtros', {
  state: () => ({
    busqueda: '',
    marca: '',
    sistema: '',
    pantalla: '',
    precioMin: null,
    precioMax: null,
    orden: 'recientes'
  }),

  getters: {
    filtrosActivos(state) {
      return (
        Boolean(state.busqueda) ||
        Boolean(state.marca) ||
        Boolean(state.sistema) ||
        Boolean(state.pantalla) ||
        state.precioMin !== null ||
        state.precioMax !== null ||
        state.orden !== 'recientes'
      )
    },

    filtrarAnuncios(state) {
      return (anuncios = []) => {
        const resultado = (anuncios || []).filter((anuncio) => {
          const texto = [
            anuncio.titulo,
            anuncio.marca,
            anuncio.modelo,
            anuncio.sistema,
            anuncio.descripcion
          ].join(' ')

          if (state.busqueda && !coincide(texto, state.busqueda)) return false
          if (state.marca && !coincide(anuncio.marca, state.marca)) return false
          if (state.sistema && !coincide(anuncio.sistema, state.sistema)) {
            return false
          }
          if (state.pantalla && !coincide(anuncio.pantalla, state.pantalla)) {
            return false
          }

          const precio = Number(anuncio.precio) || 0
          if (state.precioMin !== null && precio < Number(state.precioMin)) {
            return false
          }
          if (state.precioMax !== null && precio > Number(state.precioMax)) {
            return false
          }
          return true
        })

        const copia = [...resultado]
        switch (state.orden) {
          case 'precio-asc':
            return copia.sort((a, b) => Number(a.precio) - Number(b.precio))
          case 'precio-desc':
            return copia.sort((a, b) => Number(b.precio) - Number(a.precio))
          case 'marca':
            return copia.sort((a, b) =>
              String(a.marca).localeCompare(String(b.marca))
            )
          case 'recientes':
          default:
            return copia.sort((a, b) =>
              String(b.fecha || '').localeCompare(String(a.fecha || ''))
            )
        }
      }
    }
  },

  actions: {
    setBusqueda(valor) {
      this.busqueda = valor || ''
    },
    setMarca(valor) {
      this.marca = valor || ''
    },
    setSistema(valor) {
      this.sistema = valor || ''
    },
    setPantalla(valor) {
      this.pantalla = valor || ''
    },
    setPrecioMin(valor) {
      this.precioMin = valor === '' || valor === null ? null : Number(valor)
    },
    setPrecioMax(valor) {
      this.precioMax = valor === '' || valor === null ? null : Number(valor)
    },
    setOrden(valor) {
      this.orden = valor || 'recientes'
    },
    limpiarFiltros() {
      this.busqueda = ''
      this.marca = ''
      this.sistema = ''
      this.pantalla = ''
      this.precioMin = null
      this.precioMax = null
      this.orden = 'recientes'
    }
  }
})
