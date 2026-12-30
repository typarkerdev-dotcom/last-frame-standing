<!-- "Click" with a mouse, "Tap" on a touch screen: the word that fits what the player is holding. -->
<template>
  <span class="tap-or-click">
    <span class="tap-or-click__tap">Tap</span><span class="tap-or-click__click">Click</span>
  </span>
</template>

<style>
.tap-or-click__click {
  display: none;
}

@media (hover: hover) and (pointer: fine) {
  .tap-or-click__tap {
    display: none;
  }

  .tap-or-click__click {
    display: inline;
  }
}
</style>
