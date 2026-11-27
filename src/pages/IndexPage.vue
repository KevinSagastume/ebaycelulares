<template>
  <q-page class="q-pa-md">
    <div class="tc-wrap">
      <div class="row items-end justify-between q-mt-sm q-mb-lg">
        <div>
          <div class="tc-eyebrow">
            Catálogo
          </div>
          <h1 class="tc-page-title q-my-xs">
            Celulares disponibles
          </h1>
          <div class="row items-center q-gutter-sm">
            <span class="tc-count-chip">
              <q-icon
                name="smartphone"
                size="14px"
              />
              {{ anuncios.length }} anuncios publicados
            </span>
            <span class="tc-subtitle">Encuentra tu próximo dispositivo</span>
          </div>
        </div>
        <q-select
          v-model="orden"
          dense
          outlined
          :options="opcionesOrden"
          emit-value
          map-options
          label="Ordenar por"
          class="tc-sort"
          style="min-width: 210px"
        />
      </div>

      <q-banner
        v-if="error"
        rounded
        inline-actions
        class="bg-negative text-white q-mb-lg"
      >
        No se pudo conectar con la base de datos: {{ error }}
        <template #action>
          <q-btn
            flat
            color="white"
            label="Reintentar"
            @click="cargar"
          />
        </template>
      </q-banner>

      <div
        v-if="cargando"
        class="row q-col-gutter-lg"
      >
        <div
          v-for="n in 8"
          :key="`skeleton-${n}`"
          class="col-xs-12 col-sm-6 col-md-4 col-lg-3"
        >
          <q-card
            flat
            class="tc-skeleton-card"
          >
            <q-skeleton
              height="200px"
              square
            />
            <q-card-section>
              <q-skeleton type="text" />
              <q-skeleton
                type="text"
                width="65%"
              />
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div
        v-else-if="!anunciosFiltrados.length"
        class="tc-empty-state column flex-center text-center"
      >
        <q-icon
          name="search_off"
          size="56px"
          color="primary"
        />
        <div class="tc-section-title q-mt-md">
          No hay anuncios que coincidan
        </div>
        <div class="tc-subtitle q-mt-xs">
          Prueba a ajustar los filtros o el buscador.
        </div>
        <q-btn
          flat
          color="primary"
          label="Limpiar filtros"
          class="q-mt-md tc-back-btn"
          @click="filtros.limpiarFiltros()"
        />
      </div>

      <template v-else>
        <div class="row q-col-gutter-lg">
          <div
            v-for="item in anunciosPaginados"
            :key="item.id"
            class="col-xs-12 col-sm-6 col-md-4 col-lg-3"
          >
            <q-card
              flat
              class="tc-card full-height column"
              @click="irAlAnuncio(item.id)"
            >
              <q-img
                :src="fotoPrincipal(item) || placeholder"
                :ratio="4 / 3"
                fit="contain"
                class="tc-foto tc-card-media"
                :alt="item.titulo"
              >
                <template #error>
                  <div
                    class="absolute-full column flex-center text-grey-7"
                  >
                    <q-icon
                      name="image_not_supported"
                      size="40px"
                    />
                    <div class="text-caption">
                      Sin imagen
                    </div>
                  </div>
                </template>
                <q-badge
                  v-if="item.estado"
                  floating
                  color="primary"
                  class="tc-estado q-ma-sm"
                >
                  {{ item.estado }}
                </q-badge>
              </q-img>

              <q-card-section class="tc-card-body q-pb-xs">
                <div class="tc-eyebrow">
                  {{ item.marca || 'Sin marca' }}
                </div>
                <div class="text-subtitle1 text-weight-bold tc-ellipsis q-mt-xs">
                  {{ item.titulo }}
                </div>
                <div class="tc-spec-line tc-ellipsis q-mt-xs">
                  {{ [item.modelo, item.sistema, item.pantalla].filter(Boolean).join(' · ') }}
                </div>
              </q-card-section>

              <q-card-section class="tc-card-foot q-pt-none q-mt-auto">
                <div class="tc-precio-chip row items-center justify-between">
                  <span class="tc-precio">{{ formatoPrecio(item.precio) }}</span>
                  <q-icon
                    name="arrow_forward"
                    color="primary"
                    size="18px"
                  />
                </div>
              </q-card-section>
            </q-card>
          </div>
        </div>

        <div class="row justify-center q-mt-xl">
          <q-pagination
            v-model="paginaActual"
            :max="totalPaginas"
            :max-pages="7"
            direction-links
            color="primary"
            class="tc-pagination"
          />
        </div>
      </template>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useFiltrosStore } from 'stores/filtros'
import { obtenerAnuncios } from 'services/celularesService'
import { fotoPrincipal } from 'composables/useFotosProducto'

const router = useRouter()
const filtros = useFiltrosStore()
const anuncios = ref([])
const cargando = ref(true)
const error = ref('')
const paginaActual = ref(1)
const porPagina = 8

const placeholder =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="#f4eefb"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#6a1b9a" font-family="sans-serif">Sin imagen</text></svg>'
  )

const opcionesOrden = [
  { label: 'Más recientes', value: 'recientes' },
  { label: 'Precio: menor a mayor', value: 'precio-asc' },
  { label: 'Precio: mayor a menor', value: 'precio-desc' },
  { label: 'Marca (A-Z)', value: 'marca' }
]

const orden = computed({
  get: () => filtros.orden,
  set: (valor) => filtros.setOrden(valor)
})

const anunciosFiltrados = computed(() => filtros.filtrarAnuncios(anuncios.value))
const totalPaginas = computed(() =>
  Math.max(1, Math.ceil(anunciosFiltrados.value.length / porPagina))
)
const anunciosPaginados = computed(() => {
  const inicio = (paginaActual.value - 1) * porPagina
  return anunciosFiltrados.value.slice(inicio, inicio + porPagina)
})

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    anuncios.value = await obtenerAnuncios()
  } catch (e) {
    error.value = e?.message || String(e)
    anuncios.value = []
  } finally {
    cargando.value = false
  }
}

function irAlAnuncio(id) {
  router.push(`/anuncio/${encodeURIComponent(id)}`)
}

function formatoPrecio(valor) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(Number(valor) || 0)
}

watch(
  () => JSON.stringify(filtros.$state),
  () => {
    paginaActual.value = 1
  }
)

watch(totalPaginas, (maximo) => {
  if (paginaActual.value > maximo) paginaActual.value = maximo
})

onMounted(cargar)
</script>
