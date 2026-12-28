<script setup lang="ts">
import { computed, provide, ref, useId, useTemplateRef, watch } from 'vue';
import Button from '../Button.vue';
import { presentationKey } from '../presentation';
import TextField from './TextField.vue';
import type { AccountFormLabels } from './types';

const props = defineProps<{
  labels: AccountFormLabels;
  authenticate: (email: string, password: string, registering: boolean) => Promise<void>;
  validateRegistrationPassword?: (password: string) => boolean;
  error?: string;
  busy?: boolean;
  compact?: boolean;
  fieldPrefix?: string;
  headingId?: string;
  passwordHintId?: string;
}>();
const registering = defineModel<boolean>('registering', { default: false });

// Field models must never be passed to a presentation inspector.
provide(presentationKey, props => props);
const instance = useId();
const prefix = computed(() => props.fieldPrefix ?? instance);
const hintId = computed(() => props.passwordHintId ?? prefix.value + '-hint');
const form = useTemplateRef('form');
const email = ref('');
const password = ref('');
const invalid = ref(false);
const submitting = ref(false);
const busy = computed(() => props.busy || submitting.value);
const passwordKey = ref(0);
const message = computed(() => invalid.value ? props.labels.passwordRule : props.error);

function clearPassword() {
  password.value = '';
  invalid.value = false;
  // A revealed password field should never stay revealed for the next attempt.
  passwordKey.value++;
}
watch(registering, clearPassword);

function focusField(name: 'email' | 'password') {
  const field = form.value?.elements.namedItem(name);
  if (field instanceof HTMLInputElement) field.focus();
}

function switchMode() {
  if (busy.value) return;
  registering.value = !registering.value;
  focusField('email');
}

async function submit() {
  if (busy.value || !email.value.trim() || !password.value) return;
  if (registering.value && props.validateRegistrationPassword && !props.validateRegistrationPassword(password.value)) {
    invalid.value = true;
    focusField('password');
    return;
  }
  submitting.value = true;
  try {
    await props.authenticate(email.value.trim(), password.value, registering.value);
  } finally {
    clearPassword();
    submitting.value = false;
  }
}
</script>

<template>
  <form
    ref="form" class="rm-account-form" :class="{ 'rm-account-form--compact': compact }"
    :aria-busy="busy" :aria-labelledby="headingId ?? prefix + '-title'" @submit.prevent="submit"
  >
    <div>
      <h2 :id="headingId ?? prefix + '-title'">{{ registering ? labels.register : labels.signIn }}</h2>
      <p v-if="$slots.description"><slot name="description" :registering="registering" /></p>
    </div>
    <div class="rm-account-form__field">
      <label :for="prefix + '-email'">{{ labels.email }}</label>
      <TextField
        :id="prefix + '-email'" v-model="email" type="email" name="email" required
        autocomplete="username" autocapitalize="none" spellcheck="false" :readonly="busy"
      >
        <template v-if="$slots.emailPrefix" #prefix><slot name="emailPrefix" /></template>
      </TextField>
    </div>
    <div class="rm-account-form__field">
      <label :for="prefix + '-password'">{{ labels.password }}</label>
      <TextField
        :id="prefix + '-password'" :key="passwordKey" v-model="password"
        type="password" name="password" required revealable :readonly="busy" :invalid="invalid"
        :show-label="labels.showPassword" :hide-label="labels.hidePassword"
        :autocomplete="registering ? 'new-password' : 'current-password'"
        :aria-describedby="registering ? hintId : undefined" @update:model-value="invalid = false"
      >
        <template v-if="$slots.passwordPrefix" #prefix><slot name="passwordPrefix" /></template>
      </TextField>
      <p v-if="registering && !invalid" :id="hintId">
        <slot name="passwordHint">{{ labels.passwordRule }}</slot>
      </p>
    </div>
    <div
      :id="invalid ? hintId : undefined" class="rm-account-form__status"
      role="status" :aria-label="labels.title" aria-atomic="true"
    >
      <slot v-if="message" name="feedback" :message="message">{{ message }}</slot>
    </div>
    <Button block variant="primary" type="submit" :disabled="busy">
      {{ registering ? (submitting ? labels.registering : labels.register) : (submitting ? labels.signingIn : labels.signIn) }}
    </Button>
    <p class="rm-account-form__switch">
      {{ registering ? labels.hasAccount : labels.newAccount }}
      <Button variant="ghost" type="button" :disabled="busy" @click="switchMode">
        {{ registering ? labels.signIn : labels.register }}
      </Button>
    </p>
  </form>
</template>
