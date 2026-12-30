<script setup lang="ts">
import { CC_BY_SA_4_URL, TMDB_URL, WIKIPEDIA_CREDIT, WIKIPEDIA_URL } from '#shared/utils/credits'

useHead({ title: 'Credits · Last Frame Standing' })

// The footer's link outlives the screen it was on, so move from it to this one.
const arrived = import.meta.client && !useNuxtApp().isHydrating
useScreenFocus(useTemplateRef<HTMLElement>('page'), () => arrived)
</script>

<template>
  <main ref="page" class="shell">
    <h1 tabindex="-1">Credits</h1>

    <section>
      <h2>Movie data</h2>
      <p>
        Movie titles, posters, release years, genres and budgets come from
        <a :href="TMDB_URL" target="_blank" rel="noopener noreferrer">The Movie Database (TMDB)</a>.
      </p>
      <TmdbAttribution />
    </section>

    <section>
      <h2>Movie facts</h2>
      <p>
        {{ WIKIPEDIA_CREDIT }}
      </p>
      <p>
        Sources:
        <a :href="WIKIPEDIA_URL" target="_blank" rel="noopener noreferrer">Wikipedia</a>
        ·
        <a :href="CC_BY_SA_4_URL" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0 license</a>
      </p>
    </section>

    <p><NuxtLink to="/">Back to the game</NuxtLink></p>
  </main>
</template>
