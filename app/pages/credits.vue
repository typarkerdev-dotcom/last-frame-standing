<script setup lang="ts">
import { TMDB_URL } from '#shared/utils/credits'

useHead({ title: 'Credits · Last Frame Standing' })
</script>

<template>
  <main class="shell">
    <h1>Credits</h1>

    <section>
      <h2>Movie data</h2>
      <p>
        Movie titles, directors, posters, release years, genres and budgets come from
        <a :href="TMDB_URL" target="_blank" rel="noopener noreferrer">The Movie Database (TMDB)</a>.
      </p>
      <TmdbAttribution />
    </section>

    <p><NuxtLink to="/">Back to the game</NuxtLink></p>
  </main>
</template>
