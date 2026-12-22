<script setup lang="ts">
import type { QrCodeErrorCorrection, QrCodeFormat, QrCodeOptions } from '#shared/types/qrcode'
import { QR_CODE_LIMITS, QR_CODE_SIZE_PRESETS, validateQrCodeOptions } from '#shared/utils/qrcode'

const options = defineModel<QrCodeOptions>({ required: true })

defineProps<{
  loading?: boolean
}>()

const emit = defineEmits<{
  submit: [options: QrCodeOptions]
}>()

const FIELD_IDS: Record<keyof QrCodeOptions, string> = {
  data: 'qr-data',
  size: 'qr-size',
  color: 'qr-color',
  bgColor: 'qr-bg-color',
  format: 'qr-format',
  ecc: 'qr-ecc'
}

const formatOptions: { value: QrCodeFormat, label: string }[] = [
  { value: 'png', label: 'PNG' },
  { value: 'svg', label: 'SVG (vetorial)' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'gif', label: 'GIF' }
]

const eccOptions: { value: QrCodeErrorCorrection, label: string }[] = [
  { value: 'L', label: 'Baixa (~7%)' },
  { value: 'M', label: 'Média (~15%)' },
  { value: 'Q', label: 'Alta (~25%)' },
  { value: 'H', label: 'Máxima (~30%)' }
]

const errors = ref<Partial<Record<keyof QrCodeOptions, string>>>({})

/**
 * Erro que também deixa de valer quando outro campo muda: o de cores iguais fica na cor do QR Code
 * e o de conteúdo grande demais depende do nível de correção.
 */
const RELATED_ERRORS: Partial<Record<keyof QrCodeOptions, keyof QrCodeOptions>> = {
  bgColor: 'color',
  ecc: 'data'
}

/** Cria um computed de leitura e escrita para um campo das opções, usado no v-model dos inputs. */
function modelField<K extends keyof QrCodeOptions>(field: K) {
  return computed<QrCodeOptions[K]>({
    get: () => options.value[field],
    set: (value) => {
      options.value = { ...options.value, [field]: value }
    }
  })
}

// Quando um campo muda, seja digitado ou preenchido de fora (ex.: item do histórico), o erro dele sai da tela
watch(options, (current, previous) => {
  const cleared = new Set<keyof QrCodeOptions>()
  for (const field of Object.keys(current) as (keyof QrCodeOptions)[]) {
    if (current[field] === previous[field]) continue
    cleared.add(field)
    const related = RELATED_ERRORS[field]
    if (related) cleared.add(related)
  }

  if (![...cleared].some(field => errors.value[field])) return
  const remaining = { ...errors.value }
  for (const field of cleared) remaining[field] = undefined
  errors.value = remaining
})

const data = modelField('data')
const size = modelField('size')
const color = modelField('color')
const bgColor = modelField('bgColor')
const format = modelField('format')
const ecc = modelField('ecc')

const charactersLeft = computed(() => QR_CODE_LIMITS.maxDataLength - options.value.data.length)

/** Valida os campos e, se estiver tudo certo, emite as opções já normalizadas. */
function handleSubmit() {
  const result = validateQrCodeOptions(options.value)

  if (!result.valid) {
    const fieldErrors: Partial<Record<keyof QrCodeOptions, string>> = {}
    for (const error of result.errors) {
      fieldErrors[error.field] ??= error.message
    }
    errors.value = fieldErrors

    const firstField = result.errors[0]?.field
    if (firstField) document.getElementById(FIELD_IDS[firstField])?.focus()
    return
  }

  errors.value = {}
  emit('submit', result.options)
}
</script>

<template>
  <form class="qr-form" novalidate @submit.prevent="handleSubmit">
    <div class="field">
      <label :for="FIELD_IDS.data" class="field__label">Conteúdo</label>
      <textarea
        :id="FIELD_IDS.data"
        v-model="data"
        class="field__control field__control--textarea"
        rows="4"
        :maxlength="QR_CODE_LIMITS.maxDataLength"
        placeholder="Cole uma URL ou digite um texto. Ex.: https://www.exemplo.com.br"
        :aria-invalid="errors.data ? 'true' : undefined"
        aria-describedby="qr-data-help"
      />
      <div id="qr-data-help" class="field__help">
        <p v-if="errors.data" class="field__error">
          {{ errors.data }}
        </p>
        <p v-else class="field__hint">
          URL, texto, telefone, e-mail... o que você quiser codificar.
        </p>
        <span class="field__counter" :class="{ 'field__counter--low': charactersLeft <= 50 }">
          {{ options.data.length }}/{{ QR_CODE_LIMITS.maxDataLength }}
        </span>
      </div>
    </div>

    <div class="qr-form__grid">
      <div class="field">
        <label :for="FIELD_IDS.size" class="field__label">Tamanho</label>
        <select :id="FIELD_IDS.size" v-model="size" class="field__control">
          <option v-for="preset in QR_CODE_SIZE_PRESETS" :key="preset" :value="preset">
            {{ preset }} × {{ preset }} px
          </option>
        </select>
      </div>

      <div class="field">
        <label :for="FIELD_IDS.format" class="field__label">Formato</label>
        <select :id="FIELD_IDS.format" v-model="format" class="field__control">
          <option v-for="item in formatOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </option>
        </select>
      </div>

      <div class="field">
        <label :for="FIELD_IDS.color" class="field__label">Cor do QR Code</label>
        <div class="color-field" :class="{ 'color-field--invalid': errors.color }">
          <input
            :id="FIELD_IDS.color"
            v-model="color"
            type="color"
            class="color-field__input"
            :aria-invalid="errors.color ? 'true' : undefined"
            :aria-describedby="errors.color ? 'qr-color-error' : undefined"
          >
          <span class="color-field__value">{{ color }}</span>
        </div>
      </div>

      <div class="field">
        <label :for="FIELD_IDS.bgColor" class="field__label">Cor de fundo</label>
        <div class="color-field" :class="{ 'color-field--invalid': errors.bgColor }">
          <input
            :id="FIELD_IDS.bgColor"
            v-model="bgColor"
            type="color"
            class="color-field__input"
            :aria-invalid="errors.bgColor ? 'true' : undefined"
            :aria-describedby="errors.bgColor ? 'qr-color-error' : undefined"
          >
          <span class="color-field__value">{{ bgColor }}</span>
        </div>
      </div>

      <p v-if="errors.color || errors.bgColor" id="qr-color-error" class="field__error qr-form__full">
        {{ errors.color ?? errors.bgColor }}
      </p>

      <div class="field qr-form__full">
        <label :for="FIELD_IDS.ecc" class="field__label">Correção de erro</label>
        <select
          :id="FIELD_IDS.ecc"
          v-model="ecc"
          class="field__control"
          aria-describedby="qr-ecc-hint"
        >
          <option v-for="item in eccOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </option>
        </select>
        <p id="qr-ecc-hint" class="field__hint">
          Quanto maior, mais o QR Code aguenta ficar parcialmente coberto ou danificado, mas fica mais denso.
        </p>
      </div>
    </div>

    <button
      type="submit"
      class="button button--primary qr-form__submit"
      :disabled="loading"
    >
      <span v-if="loading" class="spinner" aria-hidden="true" />
      {{ loading ? 'Gerando...' : 'Gerar QR Code' }}
    </button>
  </form>
</template>

<style scoped>
.qr-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.qr-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.qr-form__full {
  grid-column: 1 / -1;
}

.qr-form__submit {
  min-height: 2.875rem;
  font-size: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.field__label {
  font-size: 0.875rem;
  font-weight: 600;
}

.field__control {
  width: 100%;
  min-height: 2.5rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.field__control:focus-visible {
  border-color: var(--color-primary);
}

.field__control--textarea {
  min-height: 6.5rem;
  resize: vertical;
}

.field__control[aria-invalid='true'] {
  border-color: var(--color-danger);
}

.field__help {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.field__hint {
  color: var(--color-text-muted);
  font-size: 0.8125rem;
}

.field__error {
  color: var(--color-danger);
  font-size: 0.8125rem;
  font-weight: 500;
}

.field__counter {
  flex-shrink: 0;
  color: var(--color-text-muted);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.field__counter--low {
  color: var(--color-danger);
}

.color-field {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 2.5rem;
  padding: 0.25rem 0.75rem 0.25rem 0.25rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.color-field:focus-within {
  border-color: var(--color-primary);
}

.color-field--invalid {
  border-color: var(--color-danger);
}

.color-field__input {
  width: 2.75rem;
  height: 2rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  cursor: pointer;
}

.color-field__value {
  font-family: var(--font-mono);
  font-size: 0.875rem;
  text-transform: uppercase;
}

@media (max-width: 480px) {
  .qr-form__grid {
    grid-template-columns: 1fr;
  }
}
</style>
