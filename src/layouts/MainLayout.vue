<template>
  <q-layout view="lHh Lpr lFf">
    <q-header
      elevated
      class="tc-hero text-white"
    >
      <q-toolbar class="tc-header-toolbar">
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Menú"
          class="lt-md"
          @click="abrirMenu"
        />
        <q-btn
          flat
          dense
          round
          icon="filter_list"
          aria-label="Filtros"
          @click="alternarFiltros"
        />
        <q-toolbar-title class="tc-brand q-ml-sm">
          <span class="tc-brand-mark">
            <q-icon
              name="smartphone"
              size="22px"
            />
          </span>
          <span class="column items-center">
            <span class="tc-brand-name">TiendaCellPhone</span>
          </span>
        </q-toolbar-title>
        <q-btn
          flat
          dense
          round
          icon="shopping_cart"
          aria-label="Carrito"
          @click="cartDrawer = true"
        >
          <q-badge
            floating
            color="accent"
            text-color="white"
          >
            {{ carrito.cantidadTotal }}
          </q-badge>
        </q-btn>
      </q-toolbar>

      <div class="q-px-md q-pb-sm gt-sm">
        <div class="tc-search-wrap">
          <q-input
            v-model="filtros.busqueda"
            dark
            dense
            outlined
            clearable
            class="tc-search"
            placeholder="Buscar por marca, modelo o sistema..."
          >
            <template #prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>
      </div>
      <div class="q-px-sm q-pb-sm lt-md">
        <q-input
          v-model="filtros.busqueda"
          dark
          dense
          outlined
          clearable
          class="tc-search"
          placeholder="Buscar celulares..."
        >
          <template #prepend>
            <q-icon name="search" />
          </template>
        </q-input>
      </div>

      <q-tabs
        v-model="tab"
        dense
        align="left"
        class="tc-tabs text-white"
      >
        <q-tab
          name="inicio"
          icon="home"
          label="Inicio"
          to="/"
        />
        <q-tab
          name="nuevo"
          icon="add_circle"
          label="Nuevo anuncio"
          to="/nuevo"
        />
        <q-tab
          name="estadisticas"
          icon="bar_chart"
          label="Estadísticas"
          to="/estadisticas"
        />
      </q-tabs>
    </q-header>

    <q-drawer
      v-model="leftDrawer"
      side="left"
      bordered
      :width="300"
    >
      <template v-if="leftContenido === 'filtros'">
        <div class="tc-drawer-head">
          <div class="tc-eyebrow text-white">
            Catálogo
          </div>
          <div class="tc-drawer-title q-mt-xs">
            Filtros
          </div>
        </div>
        <div class="tc-drawer-body">
          <q-btn
            flat
            dense
            color="primary"
            icon="restart_alt"
            label="Limpiar filtros"
            class="full-width q-mb-md tc-back-btn"
            @click="filtros.limpiarFiltros()"
          />
          <q-select
            filled
            dense
            emit-value
            map-options
            label="Marca"
            :options="opcionesMarcas"
            :model-value="filtros.marca"
            clearable
            @update:model-value="filtros.setMarca"
          />
          <q-select
            filled
            dense
            emit-value
            map-options
            label="Sistema"
            :options="opcionesSistemas"
            :model-value="filtros.sistema"
            clearable
            class="q-mt-md"
            @update:model-value="filtros.setSistema"
          />
          <q-select
            filled
            dense
            emit-value
            map-options
            label="Pantalla (pulgadas)"
            :options="opcionesPantallas"
            :model-value="filtros.pantalla"
            clearable
            class="q-mt-md"
            @update:model-value="filtros.setPantalla"
          />
          <div class="tc-section-title q-mt-lg q-mb-sm">
            Precio ($)
          </div>
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <q-input
                filled
                dense
                type="number"
                min="0"
                label="Mínimo"
                :model-value="filtros.precioMin"
                @update:model-value="filtros.setPrecioMin"
              />
            </div>
            <div class="col-6">
              <q-input
                filled
                dense
                type="number"
                min="0"
                label="Máximo"
                :model-value="filtros.precioMax"
                @update:model-value="filtros.setPrecioMax"
              />
            </div>
          </div>
          <div class="text-caption tc-subtitle q-mt-lg">
            {{ filtros.filtrosActivos ? 'Hay filtros activos' : 'Sin filtros activos' }}
          </div>
        </div>
      </template>

      <template v-else>
        <div class="tc-drawer-head">
          <div class="tc-eyebrow text-white">
            Navegación
          </div>
          <div class="tc-drawer-title q-mt-xs">
            Menú
          </div>
        </div>
        <q-list
          padding
          class="tc-drawer-body"
        >
          <q-item
            clickable
            to="/"
          >
            <q-item-section avatar>
              <q-icon name="home" />
            </q-item-section>
            <q-item-section>Inicio</q-item-section>
          </q-item>
          <q-item
            clickable
            to="/nuevo"
          >
            <q-item-section avatar>
              <q-icon name="add_circle" />
            </q-item-section>
            <q-item-section>Nuevo anuncio</q-item-section>
          </q-item>
          <q-item
            clickable
            to="/estadisticas"
          >
            <q-item-section avatar>
              <q-icon name="bar_chart" />
            </q-item-section>
            <q-item-section>Estadísticas</q-item-section>
          </q-item>
          <q-separator />
          <q-item
            clickable
            @click="abrirFiltros"
          >
            <q-item-section avatar>
              <q-icon name="filter_list" />
            </q-item-section>
            <q-item-section>Filtros de búsqueda</q-item-section>
          </q-item>
        </q-list>
      </template>
    </q-drawer>

    <q-drawer
      v-model="cartDrawer"
      side="right"
      bordered
      :width="360"
    >
      <div class="column full-height">
        <div class="tc-drawer-head row items-center justify-between">
          <div>
            <div class="tc-eyebrow text-white">
              Tu selección
            </div>
            <div class="tc-drawer-title q-mt-xs">
              Carrito
            </div>
          </div>
          <q-btn
            flat
            dense
            round
            icon="close"
            color="white"
            @click="cartDrawer = false"
          />
        </div>
        <div class="col scroll">
          <q-banner
            v-if="!carrito.items.length"
            rounded
            class="tc-empty-state q-ma-md"
          >
            Tu carrito está vacío.
          </q-banner>
          <q-item
            v-for="item in carrito.items"
            :key="item.id"
            class="tc-cart-item"
          >
            <q-item-section thumbnail>
              <q-img
                :src="fotoPrincipal(item) || placeholder"
                :ratio="1"
                fit="contain"
                class="tc-cart-thumb"
              />
            </q-item-section>
            <q-item-section>
              <q-item-label lines="2">
                {{ item.titulo }}
              </q-item-label>
              <q-item-label caption>
                {{ formatoPrecio(item.precio) }}
              </q-item-label>
              <div class="row items-center q-gutter-xs q-mt-xs">
                <q-btn
                  dense
                  round
                  outline
                  size="sm"
                  color="primary"
                  icon="remove"
                  @click="carrito.decrementar(item.id)"
                />
                <span class="tc-qty">{{ item.cantidad }}</span>
                <q-btn
                  dense
                  round
                  outline
                  size="sm"
                  color="primary"
                  icon="add"
                  @click="carrito.incrementar(item.id)"
                />
              </div>
            </q-item-section>
            <q-item-section side>
              <q-btn
                flat
                dense
                round
                color="negative"
                icon="delete"
                @click="carrito.quitar(item.id)"
              />
            </q-item-section>
          </q-item>
        </div>
        <div class="tc-checkout">
          <div class="row justify-between items-end q-mb-md">
            <span class="tc-section-title">Total</span>
            <span class="tc-precio">{{ formatoPrecio(carrito.total) }}</span>
          </div>
          <q-btn
            color="primary"
            icon="shopping_bag"
            label="Comprar"
            class="full-width tc-back-btn"
            :disable="!carrito.items.length"
            @click="comprar"
          />
          <q-btn
            flat
            color="negative"
            label="Vaciar carrito"
            class="full-width q-mt-sm"
            :disable="!carrito.items.length"
            @click="carrito.vaciar()"
          />
        </div>
      </div>
    </q-drawer>

    <q-page-container>
      <router-view @abrir-carrito="cartDrawer = true" />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue'
import { Notify } from 'quasar'
import { useFiltrosStore } from 'stores/filtros'
import { useCarritoStore } from 'stores/carrito'
import { fotoPrincipal } from 'composables/useFotosProducto'

const filtros = useFiltrosStore()
const carrito = useCarritoStore()
const leftDrawer = ref(false)
const leftContenido = ref('filtros')
const cartDrawer = ref(false)
const tab = ref('inicio')

const placeholder =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="#f4eefb"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#6a1b9a" font-family="sans-serif">Sin imagen</text></svg>'
  )

const opcionesMarcas = [
  'Apple',
  'Samsung',
  'Xiaomi',
  'Motorola',
  'Google',
  'OnePlus',
  'Huawei'
].map((valor) => ({ label: valor, value: valor }))
const opcionesSistemas = ['iOS', 'Android'].map((valor) => ({
  label: valor,
  value: valor
}))
const opcionesPantallas = ['5.8', '6.1', '6.5', '6.7', '6.8'].map((valor) => ({
  label: valor,
  value: valor
}))

function abrirFiltros() {
  leftContenido.value = 'filtros'
  leftDrawer.value = true
}

function alternarFiltros() {
  if (leftDrawer.value && leftContenido.value === 'filtros') {
    leftDrawer.value = false
    return
  }
  abrirFiltros()
}

function abrirMenu() {
  leftContenido.value = 'menu'
  leftDrawer.value = true
}

function formatoPrecio(valor) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(Number(valor) || 0)
}

function comprar() {
  if (!carrito.items.length) {
    Notify.create({ type: 'warning', message: 'Tu carrito está vacío' })
    return
  }
  const total = carrito.total
  carrito.vaciar()
  cartDrawer.value = false
  Notify.create({
    type: 'positive',
    message: `Compra simulada por ${formatoPrecio(total)}`
  })
}
</script>
