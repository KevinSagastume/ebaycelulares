import MainLayout from 'layouts/MainLayout.vue'

const routes = [
  {
    path: '/',
    component: MainLayout,
    children: [
      {
        path: '',
        component: () => import('pages/IndexPage.vue'),
        name: 'inicio'
      },
      {
        path: 'anuncio/:id',
        component: () => import('pages/ProductoDetalle.vue'),
        name: 'anuncio'
      },
      {
        path: 'nuevo',
        component: () => import('pages/NuevoAnuncioPage.vue'),
        name: 'nuevo'
      },
      {
        path: 'estadisticas',
        component: () => import('pages/EstadisticasPage.vue'),
        name: 'estadisticas'
      }
    ]
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue')
  }
]

export default routes
