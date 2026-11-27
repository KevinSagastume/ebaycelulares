<template>
  <q-page class="q-pa-md">
    <div class="row q-gutter-sm q-mb-md">
      <q-btn
        color="primary"
        outline
        icon="home"
        label="Inicio"
        to="/"
      />
      <q-btn
        color="primary"
        outline
        icon="shopping_cart"
        label="Carrito"
        @click="emit('abrir-carrito')"
      />
    </div>

    <div
      v-if="cargando"
      class="row q-col-gutter-lg"
    >
      <div class="col-xs-12 col-md-7">
        <q-skeleton height="480px" />
      </div>
      <div class="col-xs-12 col-md-5">
        <q-skeleton
          type="text"
          size="2rem"
        />
        <q-skeleton
          type="text"
          width="70%"
        />
        <q-skeleton
          height="120px"
          class="q-mt-md"
        />
      </div>
    </div>

    <q-banner
      v-else-if="error"
      rounded
      inline-actions
      class="bg-negative text-white"
    >
      No se pudo cargar el anuncio: {{ error }}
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
      v-else-if="producto"
      class="row q-col-gutter-lg"
    >
      <div class="col-xs-12 col-md-7">
        <q-carousel
          v-model="slide"
          animated
          swipeable
          navigation
          infinite
          height="480px"
          class="rounded-borders bg-grey-2"
        >
          <q-carousel-slide
            v-for="(imagen, indice) in slides"
            :key="imagen"
            :name="'foto-' + indice"
            :img-src="imagen"
          >
            <template #error>
              <div class="absolute-full column flex-center">
                <q-icon
                  name="image_not_supported"
                  size="64px"
                  color="grey-6"
                />
                <div class="text-caption text-grey-7">
                  Sin imagen
                </div>
              </div>
            </template>
          </q-carousel-slide>
        </q-carousel>
        <div
          v-if="slides.length > 1"
          class="text-caption text-grey-7 q-mt-sm"
        >
          {{ slides.length }} fotos · desliza para ver más
        </div>
      </div>

      <div class="col-xs-12 col-md-5">
        <div class="text-caption text-primary text-weight-medium">
          {{ producto.marca || 'Sin marca' }}
        </div>
        <h1 class="text-h4 q-my-sm">
          {{ producto.titulo }}
        </h1>
        <div class="text-h4 tc-precio q-mb-md">
          {{ formatoPrecio(producto.precio) }}
        </div>
        <q-badge
          v-if="producto.estado"
          color="primary"
          class="q-mb-md"
        >
          {{ producto.estado }}
        </q-badge>

        <q-list
          separator
          bordered
          class="rounded-borders q-mb-lg"
        >
          <q-item>
            <q-item-section>
              <q-item-label caption>
                Marca
              </q-item-label>
              <q-item-label>{{ producto.marca || '—' }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label caption>
                Modelo
              </q-item-label>
              <q-item-label>{{ producto.modelo || '—' }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label caption>
                Sistema operativo
              </q-item-label>
              <q-item-label>{{ producto.sistema || '—' }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label caption>
                Pantalla
              </q-item-label>
              <q-item-label>{{ producto.pantalla || '—' }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label caption>
                Vendedor
              </q-item-label>
              <q-item-label>{{ producto.vendedor || '—' }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item v-if="producto.telefono">
            <q-item-section>
              <q-item-label caption>
                Teléfono
              </q-item-label>
              <q-item-label>{{ producto.telefono }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>

        <div class="text-subtitle1 text-weight-medium q-mb-xs">
          Descripción
        </div>
        <div class="text-grey-8 q-mb-lg">
          {{ producto.descripcion || 'Sin descripción' }}
        </div>

        <div class="row q-gutter-sm">
          <q-btn
            color="primary"
            icon="shopping_cart"
            label="Comprar"
            @click="comprar"
          />
          <q-btn
            color="primary"
            outline
            icon="home"
            label="Inicio"
            to="/"
          />
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Notify } from 'quasar'
import { useCarritoStore } from 'stores/carrito'
import { obtenerAnuncioPorId } from 'services/celularesService'

const emit = defineEmits(['abrir-carrito'])
const route = useRoute()
const carrito = useCarritoStore()

const producto = ref(null)
const cargando = ref(true)
const error = ref('')
const slide = ref('foto-0')

const placeholder =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="100%" height="100%" fill="#efeaf5"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#6a1b9a" font-family="sans-serif">Sin imagen</text></svg>'
  )
const slides = computed(() =>
  producto.value?.imagenes?.length ? producto.value.imagenes : [placeholder]
)

async function cargar() {
  cargando.value = true
  error.value = ''
  slide.value = 'foto-0'
  try {
    producto.value = await obtenerAnuncioPorId(route.params.id)
  } catch (e) {
    error.value = e?.message || String(e)
    producto.value = null
  } finally {
    cargando.value = false
  }
}

function comprar() {
  if (!producto.value) return
  carrito.agregar(producto.value)
  Notify.create({
    type: 'positive',
    message: `${producto.value.titulo} se añadió al carrito`
  })
  emit('abrir-carrito')
}

function formatoPrecio(valor) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR'
  }).format(Number(valor) || 0)
}

watch(() => route.params.id, cargar)
onMounted(cargar)
</script>
