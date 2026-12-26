---
version: 1
slug: "playground-src-pages-playgroundpage-tsx"
primary_target: "playground/src/pages/PlaygroundPage.tsx"
related_targets: ["playground/src/playground.css"]
---

# Playground

## Scope and visitor mode
Operate. Interactive lab at `/playground`. Home and Getting Started stay as destinations.

## Audience, job, action, proof, constraints
React engineers tuning `@omriattiya/react-cursor`. Job: pick a cursor, see it live, copy the snippet. Actions: type/preset/render, appearance, motion, click effect, copy code. Proof: page-wide live cursor (the whole page is the preview; touch devices get a finger-drag shape preview) plus one runnable generated file (tabs: whole app, one area). Touch-only: warn via `useHasCursor`. Keep Ember on Stone; no extra accents.

## Direction and memorable moment
Config column + floating output. From 960px up: left scrolls (hero + editor), right snippets stick vertically centered in `app-main`. Below 960px: original stack — configs first, output last, joined as one editor card.

## Unresolved
None.
