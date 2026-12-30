<script setup lang="ts">
import { Collapsible } from '@ark-ui/vue/collapsible'

const { data: health } = await useFetch('/api/health')
</script>

<template>
  <main class="shell">
    <h1>Last Frame Standing</h1>
    <p>Keep one film per year. The game screens arrive in later pull requests.</p>

    <Collapsible.Root class="status">
      <Collapsible.Trigger class="status__trigger">Show API status</Collapsible.Trigger>
      <Collapsible.Content class="status__content">
        <pre>{{ health }}</pre>
      </Collapsible.Content>
    </Collapsible.Root>
  </main>
</template>

<style>
.status__trigger {
  padding: var(--lfs-space-2) var(--lfs-space-4);
  border: var(--lfs-border-thin) solid var(--lfs-color-border-default);
  border-radius: var(--lfs-radius-md);
  background: var(--lfs-color-bg-surface);
  color: var(--lfs-color-text-primary);
  font-family: var(--lfs-text-label-button-font-family);
  font-size: var(--lfs-text-label-button-font-size);
  font-weight: var(--lfs-text-label-button-font-weight);
  line-height: var(--lfs-text-label-button-line-height);
  letter-spacing: var(--lfs-text-label-button-letter-spacing);
  cursor: pointer;
}

.status__trigger:hover {
  border-color: var(--lfs-color-border-strong);
  background: var(--lfs-color-bg-raised);
}

.status__content {
  margin-top: var(--lfs-space-3);
}
</style>
