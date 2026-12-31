<script setup lang="ts">
import { posterSources } from '#shared/utils/posters'
import type { Film } from '#shared/utils/run'
import { roleNames, rolesAcross, type SharedPerson } from '#shared/utils/shared-people'

// The people who worked on more than one kept film, each with those films. A film opens its card.
const props = defineProps<{ people: SharedPerson[]; films: Film[] }>()
const emit = defineEmits<{ open: [film: Film, button: HTMLElement] }>()

const cards = computed(() =>
  props.people.map((person) => {
    const { roles, differ } = rolesAcross(person)
    const parts = new Map(person.films.map((film) => [film.id, film.roles]))
    return {
      id: person.id,
      name: person.name,
      role: roleNames(roles),
      // In the order they were kept, oldest first.
      films: props.films
        .filter((film) => parts.has(film.id))
        .map((film) => ({
          film,
          poster: film.posterPath && posterSources(film.posterPath),
          role: differ ? roleNames(parts.get(film.id)!) : undefined,
        })),
    }
  }),
)

const NUMBERS = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const intro = computed(() => {
  const [only, another] = cards.value
  if (!only || another) return 'The people behind two or more of your films.'
  return `The person behind ${NUMBERS[only.films.length] ?? only.films.length} of your films.`
})
</script>

<template>
  <section class="shared">
    <header>
      <h2 class="shared__heading lfs-text-heading-h3">What your films share</h2>
      <p class="shared__note lfs-text-body-s">{{ intro }}</p>
    </header>
    <ol class="shared__people" role="list">
      <li v-for="person in cards" :key="person.id" class="shared__person">
        <div class="shared__who">
          <h3 class="shared__name lfs-text-heading-h3">{{ person.name }}</h3>
          <p class="shared__note lfs-text-body-s">
            {{ person.role }} ·
            <span class="shared__count">{{ person.films.length }} of your films</span>
          </p>
        </div>
        <ul class="shared__films" role="list">
          <li v-for="{ film, poster, role } in person.films" :key="film.id">
            <button
              type="button"
              class="shared__film"
              aria-haspopup="dialog"
              @click="emit('open', film, $event.currentTarget as HTMLElement)"
            >
              <span class="shared__poster">
                <img v-if="poster" :src="poster.src" :srcset="poster.srcset" sizes="34px" alt="" />
              </span>
              <span class="shared__words">
                <span class="shared__title">{{ film.title }}</span>
                <span class="shared__part lfs-text-caption">
                  {{ role ? `${film.year} · ${role}` : film.year }}
                </span>
              </span>
            </button>
          </li>
        </ul>
      </li>
    </ol>
  </section>
</template>

<style>
.shared {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-4);
  animation: shared-in 420ms cubic-bezier(0.2, 0, 0.2, 1);
}

.shared__heading,
.shared__name,
.shared__note {
  margin: 0;
}

.shared__heading {
  margin-bottom: var(--lfs-space-1);
}

.shared__note,
.shared__part {
  color: var(--lfs-color-text-secondary);
}

.shared__people,
.shared__films {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Side by side where there's room for each, otherwise one above the other. */
.shared__people {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
  align-items: start;
  gap: var(--lfs-space-3);
}

.shared__person {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-3);
  min-width: 0;
  padding: var(--lfs-space-4) var(--lfs-space-3) var(--lfs-space-3);
  border: var(--lfs-border-thin) solid var(--lfs-color-border-subtle);
  border-top: var(--lfs-border-heavy) solid var(--lfs-color-border-brass);
  border-radius: var(--lfs-radius-md);
  background: var(--lfs-color-bg-surface);
}

.shared__who {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-1);
  padding-inline: var(--lfs-space-1);
}

.shared__name {
  overflow-wrap: break-word;
}

.shared__count {
  white-space: nowrap;
}

.shared__films {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 140px), 1fr));
  gap: var(--lfs-space-1) var(--lfs-space-2);
}

.shared__films li {
  display: flex;
  min-width: 0;
}

.shared__film {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--lfs-space-3);
  min-width: 0;
  min-height: 56px;
  padding: var(--lfs-space-1);
  border: 0;
  border-radius: var(--lfs-radius-md);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.shared__film:hover {
  background: var(--lfs-color-bg-raised);
}

.shared__film:focus-visible {
  border-radius: var(--lfs-radius-md);
}

/* The placeholder art shows until the poster loads, or if there's none. */
.shared__poster {
  flex: none;
  width: 34px;
  height: 51px;
  overflow: hidden;
  border-radius: var(--lfs-radius-sm);
  background: url('/poster-placeholder.svg') center / 100% 100%;
}

.shared__poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.shared__words {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  overflow-wrap: break-word;
}

.shared__title {
  font-size: var(--lfs-text-body-s-font-size);
  font-weight: var(--lfs-text-title-card-font-weight);
  line-height: 1.25;
}

@keyframes shared-in {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .shared {
    animation: none;
  }
}
</style>
