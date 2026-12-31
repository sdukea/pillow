# ADR 0028: The feel: soft, solid, springy

**Status:** accepted, 2026-12-31. Extends home's look (ADR 0024) to the app.

## Context

The product owner liked how home's pillows felt to press and asked for that
everywhere: 3D clicks and smooth microinteractions, "greatly Duolingo but
still Pillow". They also found home's text links poor to use, and search too
prominent.

## Decisions

1. **One layer decides how pressing feels:** `src/feel.css`, loaded after
   `styles.css`. A control sets its face, ink, rim and under-edge; shared
   rules do the rest. New buttons join by being added to its list.
2. **Everything pressable is a key.** It has a solid face and an edge
   beneath, sinks on press and springs back. Text links became small keys,
   except a concept's name inside a sentence.
3. **Motion answers the student.** A right answer plumps up, a wrong one
   shakes, Next pops when it unlocks, the progress bar fills, and a finished
   lesson's pillow lands. Nothing loops, and reduced motion turns it off.
4. **Indigo by night, periwinkle by day, on every screen.** Green, amber and
   red still only mean right, changed and wrong.
5. **Nunito for headings and buttons.** Reading text and code are unchanged.
6. **Home is one column.** The main button and the two other ways in share
   their outer edges. A returning student sees "Welcome back" and what's
   next; finished lessons are counted on the Your Pillow button, because
   loose pillows between the text and the button looked stranded. Search is
   a small button in the window's corner.
7. **The tactile idea is common; the look is Pillow's.** No Duolingo colours,
   characters, artwork or font.

8. **Home's workflow (same day):**
   - **One way in for people who aren't beginners.** "I already know some"
     opens two choices in place: a quick check, or their LeetCode.
   - **Reviews never hide new lessons.** When a session is due, the next
     lesson sits beside Your Pillow.
   - **The level shows,** as "Week 4: stacks", from the check or progress.
   - **The warm-up isn't repeated.** After the pillows, Two Sum opens with
     its own tap already done, and asks how they did it.

## Consequences

- Keys need at least 10px between rows, so an edge never touches the next.
- Lessons still fit one screen without scrolling; tests check every slide.
