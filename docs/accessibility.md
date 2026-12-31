# Accessibility

What was checked on the v1 game on Dec 30, 2026 (SCRUM-41), what was wrong, and what changed. The target is WCAG 2.2 AA.

## How it was checked

- axe, an automatic checker, on all eleven screens at a desktop and a phone size.
- A full run by keyboard alone, logging where focus went and what each live message said, with times.
- Every text color against every background it's used on.
- Reduced motion, by watching for anything that moves during a run.
- Browser zoom at 200% and 400%.

**Not checked:** a real screen reader. The checks read the names, descriptions and messages the browser hands to one, not how VoiceOver or NVDA speaks them. See [Try it with VoiceOver](#try-it-with-voiceover).

## Found and fixed

| Problem                                                                                                                                                                                         | Who it affected                          | Fix                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| After a pick, "You kept…" with the director and budget had 1.9 seconds before focus moved to the next year, and a focus move usually cuts speech off. The reveal is the only place they appear. | Screen reader players                    | The live message is only "You kept [film]." The director and budget are read with the next year's heading. |
| The crowning said nothing.                                                                                                                                                                      | Screen reader players                    | It says "[film] is your last frame standing."                                                              |
| Skip, Undo and finals picks didn't say what they had done.                                                                                                                                      | Screen reader players                    | The next screen's heading passes it on, such as "2001 skipped."                                            |
| Focus was lost after Play again, a run with nothing kept, Show rounds, and a film list that loads on a second try.                                                                              | Keyboard and screen reader players       | Focus moves to the new screen's heading, or the first round shown.                                         |
| At 200% zoom on a laptop, the gauntlet's posters shrank to nothing and their labels overlapped. The buttons stuck to the bottom hid most of a zoomed screen, posters included.                  | Low-vision players, phones held sideways | Posters have a smallest size, and the buttons scroll with the page in a short window.                      |
| At 400% zoom, and on 320px phones, words in the top bar and "Start the gauntlet" ran off the edge.                                                                                              | Low-vision players, small phones         | They wrap.                                                                                                 |
| The focus ring was close to the brass of the buttons and poster frames it sat against.                                                                                                          | Keyboard players                         | A dark gap, then a full-strength ring (Figma's Glow/Focus).                                                |
| Hovering one poster in the finals dimmed the others until their Pick label was 3.6:1.                                                                                                           | Low-vision players                       | They dim to 75%, not 60%, which is 5:1.                                                                    |
| The page didn't name its language.                                                                                                                                                              | Screen reader players                    | `lang="en"`.                                                                                               |
| Safari can stop calling something a list once its bullets are off.                                                                                                                              | VoiceOver players                        | The winners, bracket and keepers lists say they're lists.                                                  |
| In Windows high contrast mode, buttons lost their edges, and the genre and mode choices their focus ring.                                                                                       | High contrast users                      | Both have an outline there.                                                                                |

## Already right

- **Text contrast:** no color changed. The closest is muted text on a card, at 4.55:1 (4.5:1 is the minimum). Muted text would fail on `bg/raised` (4.0:1) and on velvet, so don't put it there.
- **Reduced motion:** nothing moves. The reveal and screens only fade.
- **Color is never the only sign:** winners have a check or a star.

## Choices

- **Poster images have empty alt text.** The film's title is always written beside its poster, inside the same button, so a screen reader hears "Pick Heat". Alt text would say the title twice.
- **The reveal still moves on by itself after about 2 seconds.** That is the game's pace. Someone who needs longer to read the budget has no way to hold it.
- **The tutorial waits for the player.** Each step's animation ends within 5 seconds and nothing moves on by itself, so it needs no pause button. With reduced motion each step is a still picture. Screen readers skip the pictures and get the heading and one line of text, which say the same thing.
- **The title screen's lights can be paused.** They never stop by themselves, so there's a Pause lights button. Each bulb changes less than twice a second, under the limit of three flashes. With reduced motion the lights hold still, all lit, and the button goes. Screen readers skip the drawing and get the game's name as the heading.
- **No route announcer.** Each screen moves focus to its own heading, so Nuxt's announcer only repeated it.

## Try it with VoiceOver

On a Mac, in Safari, press Cmd+F5 to start and stop VoiceOver.

1. Start a run and press Tab to reach a poster. It should say "Pick", then the title.
2. Press Space to keep it. You should hear "You kept" and the title, then the next year with the film's director and budget.
3. Skip a year, then Undo it. Each should be named on the next screen.
4. Play to the end. The crowning should name the winner.

If step 2 is cut off or says too much, that is the first thing to tune.
