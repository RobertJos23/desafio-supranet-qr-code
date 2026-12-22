<script setup lang="ts">
import type {
  QrCodeErrorCorrection,
  QrCodeFormat,
  QrCodeOptions,
  QrCodePreferences,
  QrCodeValidationError
} from '#shared/types/qrcode'
import { QR_CODE_LIMITS, QR_CODE_SIZE_PRESETS, validateQrCodeOptions } from '#shared/utils/qrcode'
import type { QrCodeTemplateId, TemplateFieldErrors, TemplateFieldId } from '~/utils/qrcode-templates'

const options = defineModel<QrCodeOptions>({ required: true })

defineProps<{
  loading?: boolean
  /** Se a pessoa já salvou configurações próprias, aparece a opção de voltar às de fábrica. */
  hasCustomDefaults?: boolean
}>()

const emit = defineEmits<{
  'submit': [options: QrCodeOptions]
  'save-defaults': [preferences: QrCodePreferences]
  'reset-defaults': []
}>()

const FIELD_IDS: Record<keyof QrCodeOptions, string> = {
  data: 'qr-data',
  size: 'qr-size',
  color: 'qr-color',
  bgColor: 'qr-bg-color',
  format: 'qr-format',
  ecc: 'qr-ecc'
}

/** Primeiro campo de cada template, que recebe o foco quando o erro é no conteúdo como um todo. */
const CONTENT_FIELD_IDS: Record<QrCodeTemplateId, string> = {
  text: 'qr-data',
  url: 'qr-url',
  wifi: 'qr-wifi-ssid',
  contact: 'qr-contact-name'
}

const TEMPLATE_HINTS: Record<QrCodeTemplateId, string> = {
  text: 'URL, texto, telefone, e-mail... o que você quiser codificar.',
  url: 'Se faltar o http:// ou https://, o https:// entra sozinho.',
  wifi: 'Quem ler com a câmera do celular entra na rede sem digitar a senha.',
  contact: 'Quem ler com a câmera do celular pode salvar o contato na agenda.'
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
const templateErrors = ref<TemplateFieldErrors>({})

/**
 * Erro que também deixa de valer quando outro campo muda: o de cores iguais fica na cor do QR Code
 * e o de conteúdo grande demais depende do nível de correção.
 */
const RELATED_ERRORS: Partial<Record<keyof QrCodeOptions, keyof QrCodeOptions>> = {
  bgColor: 'color',
  ecc: 'data'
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

const size = useModelField(options, 'size')
const color = useModelField(options, 'color')
const bgColor = useModelField(options, 'bgColor')
const format = useModelField(options, 'format')
const ecc = useModelField(options, 'ecc')

const charactersLeft = computed(() => QR_CODE_LIMITS.maxDataLength - options.value.data.length)

/*
 * Templates: o conteúdo do QR Code (options.data) é sempre montado a partir do template escolhido.
 * Se o conteúdo mudar por fora (item do histórico ou link compartilhado), ele não bate com o
 * template, então o formulário volta para "Texto" mostrando o conteúdo como ele é.
 */
const template = ref<QrCodeTemplateId>('text')
const templateValues = ref(createTemplateValues(options.value.data))
const templatePayload = computed(() => buildTemplatePayload(template.value, templateValues.value))

watch(templatePayload, (payload) => {
  if (payload !== options.value.data) options.value = { ...options.value, data: payload }
})

watch(() => options.value.data, (data) => {
  if (data === templatePayload.value) return
  template.value = 'text'
  templateValues.value.text = data
})

watch(template, () => {
  templateErrors.value = {}
})

// O erro de um campo do template some assim que ele fica certo, sem mostrar erros novos enquanto a pessoa digita
watch(templateValues, (values) => {
  const shown = Object.keys(templateErrors.value) as TemplateFieldId[]
  if (!shown.length) return

  const current = validateTemplateFields(template.value, values)
  const next: TemplateFieldErrors = {}
  for (const field of shown) {
    if (current[field]) next[field] = current[field]
  }
  templateErrors.value = next
}, { deep: true })

/** Valida os campos e, se estiver tudo certo, emite as opções já normalizadas. */
function handleSubmit() {
  const fieldErrors = validateTemplateFields(template.value, templateValues.value)
  const firstTemplateField = Object.keys(fieldErrors)[0] as TemplateFieldId | undefined
  const result = validateQrCodeOptions(options.value)

  // Com erro num campo do template, o aviso de conteúdo vazio repetiria a mesma coisa
  const optionErrors = result.valid
    ? []
    : result.errors.filter(error => !(firstTemplateField && error.field === 'data'))

  templateErrors.value = fieldErrors
  if (firstTemplateField || !result.valid) {
    showOptionErrors(optionErrors)
    const firstOptionField = optionErrors[0]?.field
    focusElement(firstTemplateField ?? (firstOptionField && fieldElementId(firstOptionField)))
    return
  }

  errors.value = {}
  emit('submit', result.options)
}

/** Salva tamanho, formato, cores e correção como padrão. O conteúdo não entra, então ele não é validado aqui. */
function handleSaveDefaults() {
  const result = validateQrCodeOptions(options.value)
  const settingErrors = result.valid ? [] : result.errors.filter(error => error.field !== 'data')

  const firstError = settingErrors[0]
  if (firstError) {
    showOptionErrors(settingErrors)
    focusElement(fieldElementId(firstError.field))
    return
  }

  emit('save-defaults', pickPreferences(options.value))
}

/** Mostra os erros ao lado de cada campo (só o primeiro de cada um). */
function showOptionErrors(list: QrCodeValidationError[]) {
  const errorsByField: Partial<Record<keyof QrCodeOptions, string>> = {}
  for (const error of list) {
    errorsByField[error.field] ??= error.message
  }
  errors.value = errorsByField
}

/** Id do input de um campo. O do conteúdo depende do template aberto. */
function fieldElementId(field: keyof QrCodeOptions): string {
  return field === 'data' ? CONTENT_FIELD_IDS[template.value] : FIELD_IDS[field]
}

/** Dá foco no campo com erro, para a pessoa já poder corrigir. */
function focusElement(id: string | undefined) {
  if (id) document.getElementById(id)?.focus()
}
</script>

<template>
  <form class="qr-form" novalidate @submit.prevent="handleSubmit">
    <fieldset class="templates">
      <legend class="field__label templates__legend">
        Tipo de conteúdo
      </legend>
      <div class="templates__options">
        <label v-for="item in QR_CODE_TEMPLATES" :key="item.id" class="templates__option">
          <input
            v-model="template"
            type="radio"
            name="qr-template"
            :value="item.id"
            class="templates__input"
          >
          <span class="templates__label">{{ item.label }}</span>
        </label>
      </div>
    </fieldset>

    <div class="qr-form__content">
      <div v-if="template === 'text'" class="field">
        <label :for="FIELD_IDS.data" class="field__label">Conteúdo</label>
        <textarea
          :id="FIELD_IDS.data"
          v-model="templateValues.text"
          class="field__control field__control--textarea"
          rows="4"
          :maxlength="QR_CODE_LIMITS.maxDataLength"
          placeholder="Cole uma URL ou digite um texto. Ex.: https://www.exemplo.com.br"
          :aria-invalid="errors.data ? 'true' : undefined"
          aria-describedby="qr-data-help"
        />
      </div>

      <div v-else-if="template === 'url'" class="field">
        <label for="qr-url" class="field__label">Endereço do site</label>
        <input
          id="qr-url"
          v-model="templateValues.url"
          type="url"
          class="field__control"
          inputmode="url"
          autocomplete="off"
          spellcheck="false"
          placeholder="Ex.: www.supranet.com.br"
          :aria-invalid="templateErrors['qr-url'] || errors.data ? 'true' : undefined"
          aria-describedby="qr-data-help"
        >
      </div>

      <QrCodeWifiFields v-else-if="template === 'wifi'" v-model="templateValues.wifi" :errors="templateErrors" />

      <QrCodeContactFields v-else v-model="templateValues.contact" :errors="templateErrors" />

      <div id="qr-data-help" class="qr-form__help">
        <p v-if="templateErrors['qr-url']" class="field__error">
          {{ templateErrors['qr-url'] }}
        </p>
        <p v-else-if="errors.data" class="field__error">
          {{ errors.data }}
        </p>
        <p v-else class="field__hint">
          {{ TEMPLATE_HINTS[template] }}
        </p>
        <span class="qr-form__counter" :class="{ 'qr-form__counter--low': charactersLeft <= 50 }">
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

    <div class="qr-form__defaults">
      <button type="button" class="qr-form__link" @click="handleSaveDefaults">
        Salvar estas configurações como padrão
      </button>
      <!-- As preferências vêm do localStorage, então este botão só existe no navegador -->
      <ClientOnly>
        <button
          v-if="hasCustomDefaults"
          type="button"
          class="qr-form__link"
          @click="emit('reset-defaults')"
        >
          Voltar ao padrão original
        </button>
      </ClientOnly>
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

.qr-form__content {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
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

.qr-form__defaults {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  margin-top: -0.25rem;
}

.qr-form__link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-primary);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 3px;
  cursor: pointer;
  transition: text-decoration-color 0.15s;
}

.qr-form__link:hover {
  text-decoration-color: currentcolor;
}

.qr-form__help {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.qr-form__counter {
  flex-shrink: 0;
  margin-left: auto;
  color: var(--color-text-muted);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.qr-form__counter--low {
  color: var(--color-danger);
}

/* Escolha do tipo de conteúdo: radios com cara de abas */
.templates {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.templates__legend {
  padding: 0;
  margin-bottom: 0.375rem;
}

.templates__options {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
}

.templates__option {
  position: relative;
}

.templates__input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.templates__label {
  display: block;
  padding: 0.4rem 0.25rem;
  border-radius: var(--radius-sm);
  color: var(--color-text-muted);
  font-size: 0.875rem;
  font-weight: 600;
  text-align: center;
  transition: background-color 0.15s, color 0.15s;
}

.templates__input:checked + .templates__label {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 1px 3px rgb(15 23 42 / 15%);
}

.templates__input:focus-visible + .templates__label {
  outline: 3px solid color-mix(in srgb, var(--color-primary) 45%, transparent);
  outline-offset: 1px;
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
