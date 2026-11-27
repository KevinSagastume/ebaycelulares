<template>
  <q-page class="q-pa-md">
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-h4 text-primary">
          Celulares disponibles
        </div>
        <div class="text-caption text-grey-7">
          {{ anuncios.length }} anuncios publicados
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
        style="min-width: 190px"
      />
    </div>

    <q-banner
      v-if="error"
      rounded
      inline-actions
      class="bg-negative text-white q-mb-md"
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
      class="row q-col-gutter-md"
    >
      <div
        v-for="n in 8"
        :key="`skeleton-${n}`"
        class="col-xs-12 col-sm-6 col-md-4 col-lg-3"
      >
        <q-card
          flat
          bordered
        >
          <q-skeleton
            height="180px"
            square
          />
          <q-card-section>
            <q-skeleton type="text" />
            <q-skeleton
              type="text"
              width="60%"
            />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div
      v-else-if="!anunciosFiltrados.length"
      class="text-center q-pa-xl"
    >
      <q-icon
        name="search_off"
        size="64px"
        color="grey-5"
      />
      <div class="text-h6 q-mt-md">
        No hay anuncios que coincidan
      </div>
      <q-btn
        flat
        color="primary"
        label="Limpiar filtros"
        class="q-mt-sm"
        @click="filtros.limpiarFiltros()"
      />
    </div>

    <template v-else>
      <div class="row q-col-gutter-md">
        <div
          v-for="item in anunciosPaginados"
          :key="item.id"
          class="col-xs-12 col-sm-6 col-md-4 col-lg-3"
        >
          <q-card
            flat
            bordered
            class="tc-card full-height column"
            @click="irAlAnuncio(item.id)"
          >
            <q-img
              :src="item.imagenes?.[0] || item.imagen || placeholder"
              :ratio="4 / 3"
              class="bg-grey-2"
              :alt="item.titulo"
            >
              <template #error>
                <div
                  class="absolute-full column flex-center bg-grey-2 text-grey-7"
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
                class="q-ma-xs"
              >
                {{ item.estado }}
              </q-badge>
            </q-img>

            <q-card-section class="q-pb-xs">
              <div class="text-caption text-primary text-weight-medium">
                {{ item.marca || 'Sin marca' }}
              </div>
              <div class="text-subtitle1 text-weight-bold tc-ellipsis">
                {{ item.titulo }}
              </div>
              <div class="text-caption text-grey-7 tc-ellipsis">
                {{ [item.modelo, item.sistema, item.pantalla].filter(Boolean).join(' · ') }}
              </div>
            </q-card-section>

            <q-card-section class="q-pt-none q-mt-auto">
              <div class="tc-precio text-h6">
                {{ formatoPrecio(item.precio) }}
              </div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div class="row justify-center q-mt-lg">
        <q-pagination
          v-model="paginaActual"
          :max="totalPaginas"
          :max-pages="7"
          direction-links
          color="primary"
        />
      </div>
    </template>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useFiltrosStore } from 'stores/filtros'
import { obtenerAnuncios } from 'services/celularesService'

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
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="#efeaf5"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#6a1b9a" font-family="sans-serif">Sin imagen</text></svg>'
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
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR'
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
