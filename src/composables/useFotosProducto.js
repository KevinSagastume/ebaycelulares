// Corrección puramente visual: los archivos ya renombrados por marca/modelo
// se sirven como recursos estáticos del frontend. La base de datos, sus
// documentos y sus adjuntos NO se modifican.
const FOTOS_POR_ID = {
  'celular-001': [
    'fotos/iphone1.webp',
    'fotos/iphone2.webp',
    'fotos/iphone3.webp',
    'fotos/iphone4.webp',
    'fotos/iphone5.webp',
    'fotos/iphone6.webp'
  ],
  'celular-002': [
    'fotos/samsung1.png',
    'fotos/samsung2.png',
    'fotos/samsung3.png'
  ],
  'celular-003': [
    'fotos/XiaomiRedmi.jpeg',
    'fotos/XiaomiRedmi2.jpeg',
    'fotos/XiaomiRedmi3.jpeg',
    'fotos/XiaomiRedmi4.jpeg',
    'fotos/XiaomiRedmi5.jpeg'
  ]
}

export function fotosParaProducto(producto) {
  const id = producto?.id || producto?._id
  return FOTOS_POR_ID[id] || producto?.imagenes || []
}

export function fotoPrincipal(producto) {
  return fotosParaProducto(producto)[0] || producto?.imagen || ''
}

export default { fotosParaProducto, fotoPrincipal }
