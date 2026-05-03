# Implementation Plan - Capoeira Sequencia Beta MVP: Au Pose Strip (v5)

> Agent note: this is part of an agent-neutral spec pack. Read `00-agent-brief.md`, `requirements.md`, and `design.md` before using this checklist.

## Overview

Build the smallest useful beta: one hand-authored `au` movement JSON file rendered as five front-facing SVG stick-figure panels. Keep the core in TypeScript. Ignore Rust for this beta.

**Build order:** TypeScript domain schema -> hand-authored Au JSON -> front-view projection helpers -> SVG pose renderer -> loop over CPs to render a strip -> local server/page -> tests.

## Phase 0: Minimal Scaffold

- [ ] 1. Create beta project structure
  - [ ] 1.1 Add or confirm `content/movements/`
  - [ ] 1.2 Add TypeScript source folders for domain and rendering
  - [ ] 1.3 Add a minimal local server entrypoint
  - [ ] 1.4 Add a static browser page
  - [ ] 1.5 Add test runner if one is not already present
  - **Done when:** a local npm command can start the page shell.
  - **Do not:** add Rust, WASM, database, parser, MediaPipe, or Movement Studio.

## Phase 1: Domain Types and Validation

- [ ] 2. Define beta domain model
  - [ ] 2.1 Create TypeScript types for `Vec3`, `JointName`, `Pose`, `CanonicalPose`, `Transition`, `Movement`, and `Sequence`
  - [ ] 2.2 Define the 15-joint `JOINT_NAMES` constant
  - [ ] 2.3 Define bone connections for stick-figure rendering
  - [ ] 2.4 Add runtime validation for movement JSON
  - [ ] 2.5 Validate that `au` has exactly five canonical poses in order
  - **Done when:** malformed movement JSON fails before rendering.

- [ ] 3. Add beta metadata fields
  - [ ] 3.1 Add `body.ground_contacts`
  - [ ] 3.2 Add `body.airborne_parts`
  - [ ] 3.3 Add `angles.rotation_degrees`
  - [ ] 3.4 Add `phase.entrada`, `phase.exit`, `phase.momentum`, and `phase.rhythm`
  - [ ] 3.5 Ensure unknown future metadata can be ignored by the renderer
  - **Done when:** Au JSON can describe body contact, angle, and phase without renderer coupling.

## Phase 2: Hand-Authored Au JSON

- [ ] 4. Author `content/movements/au.json`
  - [ ] 4.1 Add movement metadata: `id: "au"`, `name: "Au"`
  - [ ] 4.2 Add `CP1` start/exit standing pose
  - [ ] 4.3 Add `CP2` tilted hand-reaching entry pose
  - [ ] 4.4 Add `CP3` inverted handstand/peak support pose
  - [ ] 4.5 Add `CP4` tilted exiting pose
  - [ ] 4.6 Add `CP1_STEP_EXIT` standing step-exit pose
  - [ ] 4.7 Add four transitions between adjacent poses
  - **Done when:** the file validates and contains five complete 15-joint poses.
  - **Do not:** build a pose editor before this file exists.

- [ ] 5. Review Au pose readability
  - [ ] 5.1 Confirm CP1 reads as standing start/exit
  - [ ] 5.2 Confirm CP2 reads as hand-to-ground entry
  - [ ] 5.3 Confirm CP3 reads as inverted support
  - [ ] 5.4 Confirm CP4 reads as exit tilt
  - [ ] 5.5 Confirm CP1_STEP_EXIT reads as a clean standing finish
  - **Done when:** the five panels teach the coarse Au shape without animation.

## Phase 3: Projection and SVG Renderer

- [ ] 6. Implement projection helpers
  - [ ] 6.1 Project 3D joints to 2D front view
  - [ ] 6.2 Compute one stable normalization box across all five Au poses
  - [ ] 6.3 Return normalized 2D coordinates for every joint
  - **Done when:** front projection produces 15 valid points for every canonical pose.

- [ ] 7. Implement SVG stick-figure renderer
  - [ ] 7.1 Render bone lines from the bone connection list
  - [ ] 7.2 Render joint markers
  - [ ] 7.3 Render labels for CP1, CP2, CP3, CP4, and CP1 step exit
  - [ ] 7.4 Optionally emphasize grounded hands/feet using contact metadata
  - **Done when:** `renderPoseSvg` returns one readable SVG panel.

- [ ] 8. Render movement strips
  - [ ] 8.1 Implement `renderMovementStripSvg(movement, "front")`
  - [ ] 8.2 Render five front-view panels in order
  - **Done when:** the front row shows five panels from one JSON file.

## Phase 4: Local Page and Server

- [ ] 9. Serve content locally
  - [ ] 9.1 Add a minimal Hono or equivalent local TypeScript server
  - [ ] 9.2 Serve the static page
  - [ ] 9.3 Serve `content/movements/au.json`
  - [ ] 9.4 Show load/validation errors visibly on the page
  - **Done when:** one command starts the app and the browser can fetch Au JSON.

- [ ] 10. Build the beta page
  - [ ] 10.1 Load Au JSON on page start
  - [ ] 10.2 Validate before rendering
  - [ ] 10.3 Render "Au - Front View"
  - [ ] 10.4 Keep the first screen as the usable renderer
  - **Done when:** a fresh local run displays the front-view pose strip.

## Phase 5: Verification

- [ ] 11. Add tests
  - [ ] 11.1 Test Au canonical pose order
  - [ ] 11.2 Test every pose has all 15 joints
  - [ ] 11.3 Test every transition points to existing canonical poses
  - [ ] 11.4 Test front projection for all poses
  - [ ] 11.5 Test renderer outputs five panels per strip
  - **Done when:** beta tests pass locally.

- [ ] 12. Manual beta check
  - [ ] 12.1 Start the local server
  - [ ] 12.2 Open the page in browser
  - [ ] 12.3 Confirm front strip renders five images
  - [ ] 12.4 Confirm no Rust, ML, parser, DB, back-view, or capture workflow is required
  - **Done when:** the Au beta is ready for the next product slice.

## Post-Beta Backlog

- Add a pose editor for canonical poses
- Add rendered transitions between canonical poses
- Add more movements after Au proves the data/render loop
- Add rhythm/time playback
- Add parser and glossary only after the render loop is trustworthy
- Revisit Rust/WASM only after the TypeScript contract is stable
