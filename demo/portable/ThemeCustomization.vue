<script setup lang="ts">
import { ref } from 'vue';
import { Alert, Badge, Button, Card, Checkbox, Slider, Switch, TextField } from '@remakelive/ui';

const name = ref('Proyecto Aurora');
const active = ref(true);
const notify = ref(true);
const level = ref(64);
</script>

<template>
  <div class="theme-demo">
    <section class="theme-sample theme-sample--default" aria-label="Apariencia actual">
      <strong>Apariencia actual</strong>
      <div class="theme-demo__actions">
        <Button variant="primary">Crear proyecto</Button>
        <Button variant="ghost">Cancelar</Button>
        <Button variant="danger">Eliminar</Button>
        <Button pressed>Fijado</Button>
        <Button disabled>Deshabilitado</Button>
      </div>
      <Card>
        <template #header>Tarjeta de ejemplo</template>
        <div class="theme-demo__stack">
          <TextField v-model="name" aria-label="Nombre" />
          <Switch v-model="active">Activo</Switch>
          <Checkbox v-model="notify">Notificaciones</Checkbox>
          <Slider v-model="level" aria-label="Nivel" />
          <div class="theme-demo__badges"><Badge>Nuevo</Badge><Badge tone="ok">Guardado</Badge><Badge tone="error">Error</Badge></div>
          <Alert tone="warning" title="Estado preservado">Los estados de aviso, error y éxito no dependen del acento.</Alert>
        </div>
      </Card>
    </section>
    <section class="theme-sample theme-sample--custom rm-theme" data-theme="light" aria-label="Personalización con tokens">
      <strong>Personalizado con tokens CSS</strong>
      <p class="theme-demo__note">El mismo componente cambia solo con variables CSS en el contenedor; no se edita el componente.</p>
      <div class="theme-demo__actions">
        <Button variant="primary">Crear proyecto</Button>
        <Button variant="ghost">Cancelar</Button>
        <Button variant="danger">Eliminar</Button>
        <Button pressed>Fijado</Button>
        <Button disabled>Deshabilitado</Button>
      </div>
      <Card>
        <template #header>Tarjeta personalizada</template>
        <div class="theme-demo__stack">
          <TextField v-model="name" aria-label="Nombre" />
          <Switch v-model="active">Activo</Switch>
          <Checkbox v-model="notify">Notificaciones</Checkbox>
          <Slider v-model="level" aria-label="Nivel" />
          <div class="theme-demo__badges"><Badge>Nuevo</Badge><Badge tone="ok">Guardado</Badge><Badge tone="error">Error</Badge></div>
          <Alert tone="warning" title="Estado preservado">Los estados de aviso, error y éxito no dependen del acento.</Alert>
        </div>
      </Card>
    </section>
  </div>
</template>

<style scoped>
.theme-demo { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--space-6); width: 100%; min-width: 0; color: var(--color-text); font-family: var(--font-family); }
.theme-sample { display: grid; align-content: start; gap: var(--space-5); min-width: 0; padding: var(--space-6); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg-panel); color: var(--color-text); font-family: var(--font-family); }
.theme-sample--custom.rm-theme[data-theme='light'] {
  --color-accent: #0f766e;
  --color-accent-hover: #0d9488;
  --color-accent-active: #115e59;
  --color-bg-selected: #0f766e;
  --color-bg-selected-hover: #0d9488;
  --color-border-selected: #0f766e;
  --color-border-focus: #0f766e;
  --color-text-accent: #0f766e;
  --color-text-on-accent: #ffffff;
  --color-text-on-selection: #ffffff;
  --color-bg-panel: #fff8f0;
  --color-bg-field: #fffdf9;
  --color-bg-control: #fffdf9;
  --color-border: #d7c8b4;
  --radius-sm: 8px;
  --radius-md: 12px;
  --control-height-md: 38px;
  --font-family: Georgia, serif;
}
.theme-demo__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
.theme-demo__stack { display: grid; gap: var(--space-4); justify-items: start; }
.theme-demo__badges { display: flex; flex-wrap: wrap; gap: var(--space-3); }
.theme-demo__note { margin: 0; color: var(--color-text-muted); font-size: var(--font-size-sm); line-height: 1.5; }
</style>
