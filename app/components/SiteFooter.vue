<script setup lang="ts">
import { PORTFOLIO_URL } from '#shared/utils/portfolio'
</script>

<template>
  <footer class="site-footer">
    <TmdbAttribution />
    <p class="site-footer__links">
      <NuxtLink to="/credits">Credits</NuxtLink>
      <a :href="PORTFOLIO_URL">Tyler Parker’s portfolio</a>
    </p>
  </footer>
</template>

<style>
.site-footer {
  max-width: 40rem;
  margin: var(--lfs-space-16) auto var(--lfs-space-8);
  padding: var(--lfs-space-4) var(--lfs-space-6) 0;
  border-top: var(--lfs-border-thin) solid var(--lfs-color-border-subtle);
  color: var(--lfs-color-text-secondary);
  font-size: var(--lfs-text-caption-font-size);
  line-height: var(--lfs-text-caption-line-height);
}

.site-footer__links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--lfs-space-2) var(--lfs-space-5);
  margin: var(--lfs-space-2) 0 0;
}
</style>
