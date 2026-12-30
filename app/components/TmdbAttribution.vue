<script setup lang="ts">
import { TMDB_LOGO_PATH, TMDB_NOTICE, TMDB_URL } from '#shared/utils/credits'

// TMDB's terms (section 3) ask for its logo plus the notice, with the logo
// smaller and less prominent than ours. Keep the height small.
</script>

<template>
  <div class="tmdb">
    <a :href="TMDB_URL" class="tmdb__logo-link" target="_blank" rel="noopener noreferrer">
      <img :src="publicFile(TMDB_LOGO_PATH)" alt="TMDB" class="tmdb__logo" height="24" />
    </a>
    <p class="tmdb__notice">{{ TMDB_NOTICE }}</p>
  </div>
</template>

<style>
.tmdb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--lfs-space-2) var(--lfs-space-3);
}

.tmdb__logo-link {
  display: inline-flex;
}

.tmdb__logo {
  /* Kept small on purpose for TMDB's terms (smaller than our title), not a design token. */
  height: 1.5rem;
  width: auto;
}

.tmdb__notice {
  margin: 0;
  font-size: var(--lfs-text-caption-font-size);
  line-height: var(--lfs-text-caption-line-height);
}
</style>
