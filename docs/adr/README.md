# Architecture decision records

An architecture decision record (ADR) documents a decision that a future maintainer or agent may want to revisit without the original context.

ADRs live in this directory and use sequential numbering: `0001-slug.md`, `0002-slug.md`, and so on. Keep each ADR small. A title and a short paragraph that gives the context, the decision, and the reason is usually enough.

Add sections such as status, considered options, or consequences only when they help. The point is to record that a decision was made and why, not to fill a template.

Write an ADR when a decision is hard to reverse, surprising without context, and the result of a real trade-off. Good candidates are the architecture's shape, integration patterns, platform choices, scope boundaries, deliberate departures from the obvious path, hidden constraints, and rejected alternatives that are not obvious. When a decision changes, delete its ADR and write one for the new decision.

The format follows [ADR-FORMAT.md](https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/ADR-FORMAT.md) from Matt Pocock's skills repository.
