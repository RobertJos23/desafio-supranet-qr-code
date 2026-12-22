<script setup lang="ts">
import type { TemplateFieldErrors, WifiFields, WifiSecurity } from '~/utils/qrcode-templates'

const wifi = defineModel<WifiFields>({ required: true })

defineProps<{
  errors: TemplateFieldErrors
}>()

const securityOptions: { value: WifiSecurity, label: string }[] = [
  { value: 'WPA', label: 'WPA/WPA2/WPA3' },
  { value: 'WEP', label: 'WEP (redes antigas)' },
  { value: 'nopass', label: 'Sem senha' }
]

const ssid = useModelField(wifi, 'ssid')
const password = useModelField(wifi, 'password')
const security = useModelField(wifi, 'security')
const hidden = useModelField(wifi, 'hidden')
</script>

<template>
  <div class="template-fields">
    <div class="field template-fields__full">
      <label for="qr-wifi-ssid" class="field__label">Nome da rede</label>
      <input
        id="qr-wifi-ssid"
        v-model="ssid"
        type="text"
        class="field__control"
        autocomplete="off"
        spellcheck="false"
        placeholder="Ex.: Escritório 5G"
        :aria-invalid="errors['qr-wifi-ssid'] ? 'true' : undefined"
        :aria-describedby="errors['qr-wifi-ssid'] ? 'qr-wifi-ssid-error' : undefined"
      >
      <p v-if="errors['qr-wifi-ssid']" id="qr-wifi-ssid-error" class="field__error">
        {{ errors['qr-wifi-ssid'] }}
      </p>
    </div>

    <div class="field">
      <label for="qr-wifi-security" class="field__label">Segurança</label>
      <select id="qr-wifi-security" v-model="security" class="field__control">
        <option v-for="item in securityOptions" :key="item.value" :value="item.value">
          {{ item.label }}
        </option>
      </select>
    </div>

    <div class="field">
      <label for="qr-wifi-password" class="field__label">Senha</label>
      <input
        id="qr-wifi-password"
        v-model="password"
        type="text"
        class="field__control"
        autocomplete="off"
        spellcheck="false"
        :disabled="security === 'nopass'"
        :placeholder="security === 'nopass' ? 'Rede sem senha' : ''"
        :aria-invalid="errors['qr-wifi-password'] ? 'true' : undefined"
        :aria-describedby="errors['qr-wifi-password'] ? 'qr-wifi-password-error' : undefined"
      >
      <p v-if="errors['qr-wifi-password']" id="qr-wifi-password-error" class="field__error">
        {{ errors['qr-wifi-password'] }}
      </p>
    </div>

    <label class="template-fields__check template-fields__full">
      <input v-model="hidden" type="checkbox">
      Rede oculta (não aparece na lista de redes do celular)
    </label>
  </div>
</template>

<style scoped>
.template-fields__check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  cursor: pointer;
}

.template-fields__check input {
  width: 1rem;
  height: 1rem;
  margin: 0;
  accent-color: var(--color-primary);
}
</style>
