<script setup lang="ts">
import { Collapsible } from '@ark-ui/vue/collapsible'

const { data: health } = await useFetch('/api/health')
</script>

<template>
  <main class="shell">
    <NuxtRouteAnnouncer />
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
.shell {
  max-width: 40rem;
  margin: 4rem auto;
  padding: 0 1.5rem;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

.status__trigger {
  padding: 0.5rem 1rem;
  border: 1px solid currentColor;
  border-radius: 0.5rem;
  background: none;
  cursor: pointer;
}

.status__content pre {
  padding: 1rem;
  overflow-x: auto;
}
</style>
