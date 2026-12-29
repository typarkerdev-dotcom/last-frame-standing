<template>
  <footer class="site-footer">
    <TmdbAttribution />
    <p class="site-footer__links">
      <NuxtLink to="/credits">Credits</NuxtLink>
    </p>
  </footer>
</template>

<style>
.site-footer {
  max-width: 40rem;
  margin: 4rem auto 2rem;
  padding: 1rem 1.5rem 0;
  border-top: 1px solid currentColor;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
  opacity: 0.85;
}

.site-footer__links {
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
}
</style>
