<template>
  <div>
    <!-- No route announcer: every screen moves focus to its own heading, which screen readers read. -->
    <NuxtPage />
    <SiteFooter />
  </div>
</template>

<style>
/* 40rem is a reading width, not a Figma token yet. */
.shell {
  max-width: 40rem;
  margin: var(--lfs-space-16) auto;
  padding: 0 var(--lfs-space-6);
}
</style>
