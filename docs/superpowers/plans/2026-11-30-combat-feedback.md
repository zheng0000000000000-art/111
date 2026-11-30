# Trickcal Combat Feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Make 24-character battle feedback readable without reproducing original character animation.

**Architecture:** Keep the combat engine authoritative. Each frame exports typed combat effects (damage, SP gain, buffs) alongside existing HP/SP snapshots; the independent visual adapter renders short-lived UI effects. Skill accuracy gaps remain explicitly labeled.

**Tech Stack:** Vanilla JavaScript UMD, HTML/CSS, Node-style validation.

**Spec:** User-approved discussion in current chat: 24 characters, fixed-growth prototype, visible damage/boost/SP feedback, no movement/knockback, aside/artifact/spell combat excluded.

## Global Constraints
- 24 apostles only; retain 3-star Lv100, grade 6, skill Lv10 reference baseline.
- Damage effect only when engine has applied real damage.
- Avoid visual claims of official skill equivalence.
- Keep replay, speed toggle and skip functional.

## Review Focus
- Shield-only absorbed hits must not display false HP damage.
- Damage boost must depend on an actual active multiplier.
- SP gain must not flash on every passive 0.1s regen tick.
- Multiple effects per frame must not break replay or fast forward.
- Existing 24-apostle and battle tests must remain green.

### Task 1: Typed combat feedback
**Files:** game.js; data/verify-feedback.cjs
- [ ] Add failing tests for damage, boost and SP/buff events.
- [ ] Emit typed per-frame events from applied combat results.
- [ ] Pass event tests and existing combat tests.

### Task 2: Minimal visual feedback
**Files:** battle-visuals.js; index.html; data/verify-feedback.cjs
- [ ] Add failing render assertions for boosted damage, buffs and SP.
- [ ] Render short-lived numeric and glow effects from typed events; preserve snapshot fallback.
- [ ] Verify replay rendering, syntax and mobile layout behaviors.

### Task 3: Playable handoff
**Files:** index.html, data/verify-feedback.cjs
- [ ] Run battle A/B simulations and existing suite.
- [ ] Record unverified individual skill behavior and create a PR, without merging.
