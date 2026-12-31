<script setup lang="ts">
import { TMDB_URL } from '#shared/utils/credits'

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
        Movie titles, cast and crew, posters, release years, genres and budgets come from
        <a :href="TMDB_URL" target="_blank" rel="noopener noreferrer">The Movie Database (TMDB)</a>.
      </p>
      <TmdbAttribution />
    </section>

    <p><NuxtLink to="/">Back to the game</NuxtLink></p>
  </main>
</template>
