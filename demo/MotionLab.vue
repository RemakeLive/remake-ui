<script setup lang="ts">
import AutomationLab from './AutomationLab.vue';
import ControlsLab from './ControlsLab.vue';
import NavigationLab from './NavigationLab.vue';
import { ref } from 'vue';
import { Button, Drawer, Dropdown, Popover, Switch, ToastProvider, provideComponentMotion } from '../src';
import { Dialog, Menu } from '../src/advanced';
const enabled = ref(true);
provideComponentMotion(enabled);
const dialog = ref(false);
const menuAnchor = ref<HTMLButtonElement | null>(null);
const menuOpen = ref(false);
const drawer = ref(false);
const items = [{ id: 'edit', label: 'Edit alert' }, { id: 'duplicate', label: 'Duplicate' }];
</script>

<template>
  <section class="motion-lab" aria-labelledby="motion-lab-title">
    <h1 id="motion-lab-title">Component motion</h1>
    <p>Compare the same components with and without motion. Your system's reduced-motion preference still applies.</p>
    <div class="motion-lab__toggle"><Switch v-model="enabled">Enable motion</Switch></div>
    <AutomationLab />
    <ToastProvider :duration="2600" v-slot="{ notify }">
      <div class="motion-lab__controls">
        <Button @click="dialog = true">Open dialog</Button>
        <Button @click="drawer = true">Open drawer</Button>
        <Dropdown label="Alert actions" :items="items" @select="notify('Action selected')" />
        <Popover label="Preview alert">
          <p>Gift alerts use your saved message.</p>
          <Dropdown label="Preview options" :items="items" />
          <button ref="menuAnchor" type="button" @click="menuOpen = true">More options</button>
          <Menu v-model:open="menuOpen" :anchor="menuAnchor" :items="items" focus-first />
        </Popover>
        <Button @click="notify('Alert saved')">Show confirmation</Button>
      </div>
    </ToastProvider>
    <ControlsLab />
    <NavigationLab />
    <Dialog class="motion-dialog" v-model:open="dialog" title="Edit gift alert">
      <p>Set up the message shown when a viewer sends a gift.</p>
      <template #footer><Button @click="dialog = false">Done</Button></template>
    </Dialog>
    <Drawer v-model="drawer" title="Alert details"><p>Choose where alerts appear in your workspace.</p></Drawer>
  </section>
</template>

<style scoped>
.motion-lab { padding: var(--space-6); }
.motion-lab__toggle { display: inline-flex; align-items: center; gap: var(--space-3); margin: var(--space-5) 0; }
.motion-lab__controls { display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: center; }
</style>
