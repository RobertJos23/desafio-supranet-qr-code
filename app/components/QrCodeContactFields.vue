<script setup lang="ts">
import type { ContactFields, TemplateFieldErrors } from '~/utils/qrcode-templates'

const contact = defineModel<ContactFields>({ required: true })

defineProps<{
  errors: TemplateFieldErrors
}>()

const name = useModelField(contact, 'name')
const phone = useModelField(contact, 'phone')
const email = useModelField(contact, 'email')
const organization = useModelField(contact, 'organization')
</script>

<template>
  <div class="template-fields">
    <div class="field template-fields__full">
      <label for="qr-contact-name" class="field__label">Nome</label>
      <input
        id="qr-contact-name"
        v-model="name"
        type="text"
        class="field__control"
        autocomplete="off"
        placeholder="Ex.: Maria Souza"
        :aria-invalid="errors['qr-contact-name'] ? 'true' : undefined"
        :aria-describedby="errors['qr-contact-name'] ? 'qr-contact-name-error' : undefined"
      >
      <p v-if="errors['qr-contact-name']" id="qr-contact-name-error" class="field__error">
        {{ errors['qr-contact-name'] }}
      </p>
    </div>

    <div class="field">
      <label for="qr-contact-phone" class="field__label">Telefone</label>
      <input
        id="qr-contact-phone"
        v-model="phone"
        type="tel"
        class="field__control"
        autocomplete="off"
        placeholder="Ex.: +55 11 91234-5678"
        :aria-invalid="errors['qr-contact-phone'] ? 'true' : undefined"
        :aria-describedby="errors['qr-contact-phone'] ? 'qr-contact-phone-error' : undefined"
      >
      <p v-if="errors['qr-contact-phone']" id="qr-contact-phone-error" class="field__error">
        {{ errors['qr-contact-phone'] }}
      </p>
    </div>

    <div class="field">
      <label for="qr-contact-email" class="field__label">E-mail</label>
      <input
        id="qr-contact-email"
        v-model="email"
        type="email"
        class="field__control"
        autocomplete="off"
        placeholder="Ex.: maria@empresa.com.br"
        :aria-invalid="errors['qr-contact-email'] ? 'true' : undefined"
        :aria-describedby="errors['qr-contact-email'] ? 'qr-contact-email-error' : undefined"
      >
      <p v-if="errors['qr-contact-email']" id="qr-contact-email-error" class="field__error">
        {{ errors['qr-contact-email'] }}
      </p>
    </div>

    <div class="field template-fields__full">
      <label for="qr-contact-organization" class="field__label">Empresa (opcional)</label>
      <input
        id="qr-contact-organization"
        v-model="organization"
        type="text"
        class="field__control"
        autocomplete="off"
      >
    </div>
  </div>
</template>
