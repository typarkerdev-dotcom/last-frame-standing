<script setup lang="ts">
// The top bar's "How to play". It opens the tutorial over the screen, in a dialog, so
// what's underneath stays as it was: the same run, with its films in the same order.
const emit = defineEmits<{
  /** The tutorial is about to go, and the screen under it will be back in reach. */
  closing: []
}>()

const { markSeen } = useTutorial()
const open = ref(false)
const dialog = useTemplateRef<HTMLDialogElement>('dialog')

async function show() {
  open.value = true
  await nextTick()
  dialog.value?.showModal()
  // Opening a dialog moves the keyboard to its first control.
  dialog.value?.querySelector('h1')?.focus({ preventScroll: true })
}

/** Says so first: the dialog's own close event comes too late to stop a double tap. */
async function close() {
  emit('closing')
  await nextTick()
  dialog.value?.close()
}

/** Also reached with the Escape key. The browser puts the keyboard back on the button. */
function closed() {
  open.value = false
  markSeen()
}
</script>

<template>
  <button type="button" class="how-to-play lfs-text-label-small" @click="show">
    <GameIcon name="help" /><span class="how-to-play__words">How to play</span>
  </button>
  <!-- Out of the shell, whose screens restyle the bar inside it. -->
  <Teleport to="body">
    <dialog
      v-if="open"
      ref="dialog"
      class="how-to-play__dialog"
      aria-label="How to play"
      @close="closed"
    >
      <GameTutorial over-game @done="close" />
    </dialog>
  </Teleport>
</template>

<style>
.how-to-play {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: var(--lfs-space-2);
  height: 36px;
  padding: 0 var(--lfs-space-3);
  border: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
  border-radius: var(--lfs-radius-full);
  background: none;
  color: var(--lfs-color-text-primary);
  white-space: nowrap;
  cursor: pointer;
}

.how-to-play:hover {
  background: var(--lfs-color-bg-raised);
}

.how-to-play:focus-visible {
  border-radius: var(--lfs-radius-full);
}

.how-to-play .game-icon {
  color: var(--lfs-color-text-brass);
}

/* Just the question mark on a phone. The words are still there for screen readers. */
@media (max-width: 899px) {
  .how-to-play {
    width: 40px;
    height: 40px;
    padding: 0;
  }

  .how-to-play .game-icon {
    width: 22px;
    height: 22px;
  }

  .how-to-play__words {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

.how-to-play__dialog {
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  padding: 0;
  border: 0;
  background: var(--lfs-color-bg-canvas);
  color: inherit;
}

/* The page underneath doesn't scroll along. */
html:has(.how-to-play__dialog[open]) {
  overflow: hidden;
}
</style>
