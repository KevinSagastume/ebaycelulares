<template>
  <q-page class="q-pa-md">
    <div class="tc-wrap">
      <div class="tc-eyebrow">
        Vender
      </div>
      <h1 class="tc-page-title q-my-xs">
        Publicar nuevo anuncio
      </h1>
      <div class="tc-subtitle q-mb-lg">
        Completa los datos del celular y añade hasta varias fotos.
      </div>

      <q-banner
        v-if="restaurado"
        rounded
        class="bg-purple-1 text-primary q-mb-md"
      >
        <template #avatar>
          <q-icon
            name="description"
            color="primary"
          />
        </template>
        Hemos restaurado tu borrador guardado en este navegador.
      </q-banner>

      <div class="row justify-center">
        <q-form
          class="col-xs-12 col-md-8 col-lg-7 tc-form-card"
          @submit="publicar"
        >
          <div class="row q-col-gutter-md">
            <div class="col-xs-12 col-sm-8">
              <q-input
                v-model="formulario.titulo"
                filled
                label="Título del anuncio *"
                :rules="[(v) => !!v || 'El título es obligatorio']"
              />
            </div>
            <div class="col-xs-12 col-sm-4">
              <q-input
                v-model.number="formulario.precio"
                filled
                type="number"
                min="0"
                step="0.01"
                label="Precio ($) *"
                :rules="[(v) => Number(v) > 0 || 'Introduce un precio válido']"
              />
            </div>
            <div class="col-xs-12 col-sm-6">
              <q-select
                v-model="formulario.marca"
                filled
                label="Marca *"
                :options="marcas"
                :rules="[(v) => !!v || 'La marca es obligatoria']"
              />
            </div>
            <div class="col-xs-12 col-sm-6">
              <q-input
                v-model="formulario.modelo"
                filled
                label="Modelo *"
                :rules="[(v) => !!v || 'El modelo es obligatorio']"
              />
            </div>
            <div class="col-xs-12 col-sm-6">
              <q-select
                v-model="formulario.sistema"
                filled
                label="Sistema operativo *"
                :options="['iOS', 'Android', 'Otro']"
                :rules="[(v) => !!v || 'El sistema es obligatorio']"
              />
            </div>
            <div class="col-xs-12 col-sm-6">
              <q-input
                v-model="formulario.pantalla"
                filled
                label="Pantalla (ej. 6.1&quot; OLED)"
              />
            </div>
            <div class="col-xs-12 col-sm-6">
              <q-select
                v-model="formulario.estado"
                filled
                label="Estado *"
                :options="['Nuevo', 'Como nuevo', 'Buen estado', 'Reacondicionado']"
                :rules="[(v) => !!v || 'El estado es obligatorio']"
              />
            </div>
            <div class="col-xs-12 col-sm-6">
              <q-input
                v-model="formulario.vendedor"
                filled
                label="Vendedor *"
                :rules="[(v) => !!v || 'El vendedor es obligatorio']"
              />
            </div>
            <div class="col-xs-12">
              <q-input
                v-model="formulario.telefono"
                filled
                label="Teléfono de contacto"
              />
            </div>
            <div class="col-xs-12">
              <q-input
                v-model="formulario.descripcion"
                filled
                autogrow
                label="Descripción"
                type="textarea"
              />
            </div>
            <div class="col-xs-12">
              <q-file
                v-model="fotos"
                filled
                multiple
                accept="image/*"
                label="Fotos del celular"
                counter
                @update:model-value="actualizarPreviews"
              >
                <template #prepend>
                  <q-icon name="attach_file" />
                </template>
              </q-file>
              <div class="row q-col-gutter-sm q-mt-sm">
                <div
                  v-for="(preview, indice) in previews"
                  :key="preview.url"
                  class="col-4 col-sm-3"
                >
                  <q-img
                    :src="preview.url"
                    :ratio="1"
                    fit="contain"
                    class="tc-preview-frame"
                  >
                    <q-btn
                      floating
                      dense
                      round
                      color="negative"
                      icon="close"
                      size="sm"
                      @click="quitarFoto(indice)"
                    />
                  </q-img>
                </div>
              </div>
            </div>
          </div>

          <q-separator class="q-my-md" />
          <div class="row q-gutter-sm">
            <q-btn
              color="primary"
              type="submit"
              icon="publish"
              label="Publicar anuncio"
              class="tc-back-btn"
              :loading="publicando"
            />
            <q-btn
              color="primary"
              outline
              icon="cleaning_services"
              label="Limpiar formulario"
              class="tc-back-btn"
              @click="limpiarFormulario"
            />
            <q-btn
              flat
              color="negative"
              icon="delete_forever"
              label="Descartar borrador"
              @click="descartarBorrador"
            />
          </div>
        </q-form>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Notify } from 'quasar'
import { useBorrador } from 'composables/useBorrador'
import { crearAnuncio } from 'services/celularesService'

const CLAVE = 'tiendacellphone_borrador'
const valoresIniciales = {
  titulo: '',
  marca: '',
  modelo: '',
  sistema: '',
  pantalla: '',
  precio: null,
  estado: '',
  vendedor: '',
  telefono: '',
  descripcion: ''
}

const router = useRouter()
const { datos: formulario, restaurado, guardar, cargar, limpiar } = useBorrador(
  CLAVE,
  valoresIniciales
)
const fotos = ref([])
const previews = ref([])
const publicando = ref(false)
const marcas = ['Apple', 'Samsung', 'Xiaomi', 'Motorola', 'Google', 'OnePlus']
let ignorarGuardado = false

watch(
  formulario,
  () => {
    if (!ignorarGuardado) guardar()
  },
  { deep: true }
)

function actualizarPreviews(nuevas) {
  previews.value.forEach((preview) => URL.revokeObjectURL(preview.url))
  previews.value = (nuevas || []).map((archivo) => ({
    nombre: archivo.name,
    url: URL.createObjectURL(archivo)
  }))
}

function quitarFoto(indice) {
  const nuevas = [...fotos.value]
  nuevas.splice(indice, 1)
  fotos.value = nuevas
  actualizarPreviews(nuevas)
}

async function reiniciar() {
  ignorarGuardado = true
  limpiar()
  fotos.value = []
  actualizarPreviews([])
  await nextTick()
  ignorarGuardado = false
}

function limpiarFormulario() {
  reiniciar()
  Notify.create({ type: 'info', message: 'Formulario limpiado' })
}

function descartarBorrador() {
  reiniciar()
  Notify.create({ type: 'positive', message: 'Borrador descartado' })
}

async function publicar() {
  publicando.value = true
  try {
    const anuncio = await crearAnuncio(
      { ...formulario, fecha: new Date().toISOString() },
      fotos.value
    )
    await reiniciar()
    Notify.create({ type: 'positive', message: 'Anuncio publicado correctamente' })
    router.push(`/anuncio/${encodeURIComponent(anuncio.id)}`)
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: `No se pudo publicar: ${error?.message || error}`
    })
  } finally {
    publicando.value = false
  }
}

onMounted(cargar)
</script>
