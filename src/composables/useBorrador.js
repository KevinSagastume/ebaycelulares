import { reactive, ref } from 'vue'

export function useBorrador(clave, valoresIniciales = {}, espera = 400) {
  const datos = reactive({ ...valoresIniciales })
  const restaurado = ref(false)
  let temporizador = null

  function guardar() {
    if (temporizador) clearTimeout(temporizador)
    temporizador = setTimeout(() => {
      try {
        localStorage.setItem(clave, JSON.stringify(datos))
        restaurado.value = true
      } catch {
        // ignorar errores de cuota / almacenamiento deshabilitado
      }
    }, espera)
  }

  function cargar() {
    try {
      const guardado = localStorage.getItem(clave)
      if (!guardado) return false
      const objeto = JSON.parse(guardado)
      if (!objeto || typeof objeto !== 'object') return false
      for (const [campo, valor] of Object.entries(objeto)) {
        datos[campo] = valor
      }
      restaurado.value = true
      return true
    } catch {
      return false
    }
  }

  function limpiar() {
    if (temporizador) clearTimeout(temporizador)
    try {
      localStorage.removeItem(clave)
    } catch {
      // ignorar
    }
    for (const [campo, valor] of Object.entries(valoresIniciales)) {
      datos[campo] = valor
    }
    restaurado.value = false
  }

  return { datos, restaurado, guardar, cargar, limpiar }
}

export default useBorrador
