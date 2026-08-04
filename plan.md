# Frontend Technical Assessment (VectorShift)

## Overview

Build a polished node-based pipeline editor using the supplied React, React Flow, and Zustand frontend and FastAPI backend. The implementation will replace duplicated node markup with a scalable abstraction, demonstrate that abstraction with five new node types, apply a unified and accessible visual system, add dynamic Text-node sizing and variable handles, and connect pipeline submission to backend graph analysis.

Quality is part of the deliverable rather than a follow-up activity. Each slice is complete only when its behavior has strong unit coverage, integration-sensitive behavior has been verified, relevant automated checks pass, and the completed workflow has been manually exercised. Work must also remain easy to review and package as a clean local Git repository.

## Existing System and Constraints

- The frontend is a Create React App project using React 18, React Flow 11, and Zustand.
- `frontend/src/ui.js` owns the React Flow canvas, drag/drop creation, and the hard-coded node-type registry.
- `frontend/src/store.js` owns nodes, edges, ID generation, React Flow change handlers, connections, and a node-data update action.
- `frontend/src/nodes` contains Input, Output, LLM, and Text implementations. They repeat container, title, content, and Handle markup while differing in fields and connection definitions.
- Input, Output, and Text fields currently live in component-local state. Consequently, edited values are not guaranteed to be represented in Zustand or in a submitted pipeline.
- Styling is mostly inline, `index.css` contains only Create React App defaults, and `ui.js` contains a likely `100wv` width typo.
- `frontend/src/submit.js` renders an inert button and does not read pipeline state.
- `backend/main.py` currently defines a `GET /pipelines/parse` endpoint that expects form data and returns a placeholder response. It has no request schema, graph analysis, or browser CORS configuration.
- The repository has no existing project-specific automated tests or documented backend dependency/test setup.
- Git is initialized at the workspace root on branch `main`, allowing the root documentation, frontend, and backend to be tracked together. The former unhealthy nested `frontend/.git` metadata was removed from the working tree and retained temporarily outside the project as a recovery backup.

## Requirements Summary

### Part 1 — Node Abstraction

Create a reusable node abstraction that centralizes shared structure, styling, fields, and Handle rendering while allowing node-specific content and behavior. Refactor the four supplied nodes to use it and add five distinct nodes that demonstrate concise configuration and extensibility.

### Part 2 — Styling

Create a cohesive, appealing, responsive, and accessible interface across the application shell, toolbar, draggable node cards, canvas, React Flow controls, nodes, form elements, Handles, and submit experience.

### Part 3 — Text Node Logic

Make the Text node grow in width and height as content grows, within usable bounds. Detect valid JavaScript identifiers inside double curly braces and create a corresponding target Handle on the node's left side for each unique variable.

### Part 4 — Backend Integration

Submit the current nodes and edges to FastAPI, return node count, edge count, and DAG status, and show those values in a user-friendly browser alert. Invalid requests and network/server failures must also produce useful feedback.

## Assumptions

- The recommended choices proposed during clarification are accepted because the user is flexible and prioritizes a production-quality, thoroughly tested result.
- The frontend runs at `http://localhost:3000` and FastAPI at `http://localhost:8000` during local development.
- The API base URL will be read from a Create React App environment variable with `http://localhost:8000` as the development fallback.
- Pipeline submission uses `POST /pipelines/parse` with JSON shaped as `{ "nodes": [...], "edges": [...] }`.
- Submitted nodes retain React Flow's useful representation, including `id`, `type`, `position`, and `data`; submitted edges retain identifiers and endpoints plus relevant connection metadata.
- Backend responses for successful requests remain exactly `{ "num_nodes": int, "num_edges": int, "is_dag": bool }`.
- FastAPI/Pydantic request models provide structural validation. The endpoint additionally rejects duplicate node IDs and edges whose endpoints do not reference submitted nodes, with clear client-error responses.
- An empty graph and a graph containing isolated nodes are DAGs.
- Self-loops and any directed cycle make `is_dag` false. Parallel edges do not by themselves make a graph cyclic.
- Variable syntax accepts a trimmed standard JavaScript identifier matching `[A-Za-z_$][A-Za-z0-9_$]*` inside `{{` and `}}`.
- Dotted paths, expressions, destructuring, and nested template syntax are outside scope. Repeated occurrences create one Handle, ordered by first appearance.
- Variable Handles are left-side target Handles; the existing right-side Text output remains. Variables do not create additional outputs.
- The Text input becomes a multiline textarea. It grows between defined minimum and maximum dimensions and scrolls after reaching its maximum height.
- Form values are persisted into Zustand node `data`, making the canvas state the submission source of truth.
- Five demonstration nodes will be API, Filter, Merge, Note, and Database nodes. Exact labels and fields may be adjusted during implementation while preserving variety in fields, Handle layouts, and custom content.
- Existing React Flow and Zustand dependencies will be retained. DAG analysis will use a small in-project algorithm rather than a new graph package.
- Styling will use plain CSS, reusable semantic classes, and CSS custom properties. No UI framework is necessary unless an implementation blocker is documented.
- Native `window.alert` satisfies the assessment's explicit alert requirement. It will be wrapped behind a small presentation/helper boundary where practical so response handling remains unit-testable.
- Accessibility targets include keyboard-operable form controls, visible focus states, sufficient contrast, associated labels, and non-color-only status communication.

## Decisions

### Node Abstraction

**Chosen approach:** use a reusable functional `BaseNode` component driven by declarative node definitions, with focused custom components/hooks for specialized behavior.

The base component will own the visual shell, header/metadata region, common field rendering, Handle rendering, and standardized state-update plumbing. A definition can declare title, description/icon metadata, fields, dimensions or variants, and Handles. Optional custom body rendering and hooks cover behavior that cannot be expressed cleanly as configuration, particularly the Text node.

A central registry will associate React Flow type names with definitions/components and toolbar metadata. Simple nodes can be added by extending that registry; specialized nodes can keep a dedicated file without duplicating the shell. Handle definitions will support type, side, stable ID suffix, label, and calculated position. This makes the five demonstrations useful evidence of extensibility rather than five copies of similar JSX.

**Trade-offs:** a purely configuration-only system becomes awkward for dynamic content, while one component file per node preserves unnecessary boilerplate. OOP inheritance does not fit idiomatic functional React state and composition. The hybrid configuration/composition model keeps the common path concise without limiting custom behavior.

**Influence of user input:** flexibility permits the recommended React-native design, while the request for strong tests favors pure definitions, small helpers, and component boundaries that can be tested independently.

### Styling

**Chosen approach:** implement an original but VectorShift-inspired polished interface with plain CSS, CSS custom properties, and reusable semantic classes.

The design will establish tokens for color, typography, spacing, radius, elevation, interaction states, and node-category accents. It will style the full application rather than only nodes, including responsive toolbar behavior, canvas framing, controls, MiniMap, inputs, Handles, submit states, empty/loading/error cues where applicable, and focus/hover states.

**Trade-offs:** plain CSS avoids dependency and configuration overhead in a small assessment while still supporting a coherent design system. CSS Modules would provide stronger file scoping but require broader file conventions; Tailwind, CSS-in-JS, or a component library would add setup and obscure how much of the design is purpose-built.

**Influence of user input:** the request for an up-to-the-mark deliverable makes visual consistency, responsive behavior, and accessibility acceptance criteria rather than optional polish.

### Text Node Logic

**Chosen approach:** isolate variable extraction in a pure utility and keep dimension calculation deterministic, then let the Text node compose those results through the shared abstraction.

The parser will recognize trimmed valid JavaScript identifiers inside double braces, remove duplicates, and retain first-use order. Dynamic target Handles will use stable IDs derived from the node ID and safely encoded variable name, with evenly distributed left-side positions. Text changes will update Zustand immediately. A textarea will derive its width from the longest visual line and its height from line count/content wrapping, clamped to usable bounds; DOM measurement may refine textarea height while deterministic helpers provide reliable unit coverage.

**Trade-offs:** deliberately supporting identifiers rather than arbitrary JavaScript expressions meets the stated requirement and avoids ambiguous Handle semantics. Clamping protects the canvas from unbounded nodes, while scrolling beyond the cap slightly limits full simultaneous visibility.

**Influence of user input:** the emphasis on unit tests leads to pure parsing and sizing functions with explicit boundary cases rather than behavior embedded entirely in rendering code.

### Backend Integration

**Chosen approach:** use a typed JSON `POST` endpoint, a small deterministic DAG algorithm, configurable frontend API access, and explicit success/failure handling.

The Submit component will select current nodes and edges from Zustand at click time, prevent duplicate submissions while a request is active, serialize the payload, and parse/validate the response before displaying the required friendly alert. FastAPI will configure development CORS, validate the payload, count list entries, build adjacency/indegree data, and determine acyclicity using Kahn's topological-sort algorithm. Algorithm logic will be kept separate from HTTP concerns for direct unit testing.

**Trade-offs:** JSON POST is conventional for a structured pipeline and more maintainable than the supplied GET/form placeholder. Kahn's algorithm is linear in nodes plus edges and avoids a new runtime dependency. Strict reference validation catches corrupted pipelines early, although it creates an additional failure case the frontend must present clearly.

**Influence of user input:** strong testing requirements motivate separate graph and transport tests, while ZIP/local execution needs favor minimal dependencies and explicit environment assumptions.

## Quality, Testing, and Delivery Protocols

### Test Strategy

- Use focused unit tests as the primary safety net. Tests must cover pure logic, component behavior, state synchronization, payload construction, response/error handling, request validation, and graph analysis.
- Frontend tests will use the existing Jest/Create React App environment plus React Testing Library and `user-event`. React Flow/browser APIs will be mocked only at external boundaries; tests should assert user-visible behavior and state outcomes rather than internal implementation details.
- Backend tests will use `pytest` and FastAPI's test client (or the compatible HTTPX test interface), with graph logic tested independently from endpoint behavior.
- Important cases include ID generation, node definition rendering, field persistence, dynamic Handles, identifier edge cases, duplicate variables, sizing bounds, empty pipelines, disconnected graphs, chains, diamonds, self-loops, multi-node cycles, malformed JSON, duplicate IDs, dangling edges, success alerts, non-2xx responses, invalid responses, and network failures.
- Coverage is a diagnostic, not the sole target. New decision-heavy logic should have direct branch and edge-case coverage; exclusions must be limited to framework/bootstrap code and documented.
- Tests must be deterministic, isolated, free of real network calls, and runnable from documented commands.

### Manual Verification Protocol

- Run the frontend and backend together using the documented local commands.
- Exercise creation and connection of every original and demonstration node.
- Edit every supported field and confirm values persist after unrelated canvas interactions and appear in the submitted payload.
- Verify Text-node growth, repeated/invalid/removed variables, Handle positioning, edge connection, and node resizing at minimum and maximum bounds.
- Submit at least an empty graph, a valid DAG, a disconnected DAG, and a cycle; confirm alert wording and backend results.
- Stop the backend and submit once to confirm useful failure feedback and button recovery.
- Check keyboard focus, label activation, visible focus rings, contrast, common viewport sizes, console errors, and obvious canvas/drag regressions.
- Record a concise manual test matrix and results in the eventual implementation/slice documentation.

### Local Git and ZIP Protocol

- Use the existing workspace-level repository for all implementation work so frontend, backend, root documentation, and test/support files share one coherent history.
- Before the baseline commit, add a root `.gitignore` that excludes `.DS_Store`, dependencies, generated output, caches, coverage, secrets, virtual environments, and local-only files.
- Work in small, coherent commits aligned with deliverable slices; keep tests in the same commit as the behavior they verify.
- Do not commit `node_modules`, build output, caches, coverage artifacts, Python bytecode/virtual environments, secrets, local environment overrides, editor metadata, or OS-generated files. Maintain an appropriate root `.gitignore`.
- Never rewrite or discard unrelated local changes. Check `git status` before and after each slice, inspect diffs, and avoid destructive Git commands.
- Keep secrets out of tracked files; provide an example environment file if configuration is introduced.
- Before packaging, run all automated checks from a clean working tree, perform the manual verification matrix, confirm setup documentation, and inspect the archive file list.
- Create the submission ZIP from tracked project content while excluding `.git`, dependency folders, generated output, caches, coverage, secrets, and the ZIP itself. Re-extract it into a temporary directory and verify documented install/test/build commands there.

### Definition of Done

A slice is done only when all of the following are true:

- Its acceptance criteria are implemented with no known in-scope defects.
- New and changed behavior has meaningful unit tests, including failure and boundary cases.
- Relevant frontend and backend test suites pass with no unexpected warnings.
- Frontend lint/build checks and Python syntax/static checks selected during setup pass.
- The affected behavior has been manually tested and the result recorded.
- Accessibility and error states relevant to the slice have been checked.
- Documentation and assumptions are updated when behavior or commands change.
- The diff is scoped, reviewed, free of debug output and secrets, and committed coherently in the local Git history.

## Deliverable Slices

### Slice 1 — Reusable Node Architecture and Five Demonstration Nodes

**Objective:** replace repeated node code with a scalable abstraction, refactor all four supplied nodes without losing behavior, and prove extensibility with five new node types.

**Scope:**

- Refactor `frontend/src/nodes/inputNode.js`, `outputNode.js`, `llmNode.js`, and `textNode.js` around the shared architecture.
- Add shared node shell, definition/field/Handle utilities, and any focused custom-node modules under `frontend/src/nodes`.
- Add a centralized node and toolbar registry, then update `frontend/src/ui.js`, `toolbar.js`, and `draggableNode.js` to consume it.
- Update `frontend/src/store.js` so editable fields consistently persist in node data.
- Add API, Filter, Merge, Note, and Database definitions/components.
- Add frontend unit/component/store tests for the abstraction and all important variants.

**Acceptance Criteria:**

- Input, Output, LLM, and Text remain draggable, render their intended content, and expose correctly typed/positioned Handles with stable unique IDs.
- Five new node types appear in the toolbar, can be dropped onto the canvas, and demonstrate multiple field types, Handle layouts, and at least one custom rendering extension.
- A simple configuration-driven node requires no copied shell JSX and minimal registry wiring.
- Editing a node field updates the corresponding Zustand node `data` without mutating unrelated nodes.
- Shared structure and common styles exist in one reusable implementation rather than nine near-duplicate components.
- Unit tests verify definition rendering, fields, Handles, registry coverage, store updates, and representative custom behavior.
- All Slice 1 checks meet the global Definition of Done.

**Dependencies:** none; this is the architectural foundation for Text behavior and final styling.

**Estimated effort:** 1–1.5 developer days, including tests and manual regression checks.

### Slice 2 — Unified Visual Design and Interaction Polish

**Objective:** deliver a cohesive, responsive, accessible visual system across the editor and all node types.

**Scope:**

- Expand `frontend/src/index.css` or split focused global/component styles where that improves maintainability.
- Update `frontend/src/App.js`, `toolbar.js`, `draggableNode.js`, `ui.js`, shared node components, and `submit.js` to use semantic classes and accessible structure.
- Style React Flow background, controls, MiniMap, selection, connection lines, Handles, and node category accents.
- Correct layout defects such as the canvas width unit and cover relevant responsive states.
- Add interaction/accessibility tests where styling corresponds to behavior or semantics; use manual visual checks for appearance.

**Acceptance Criteria:**

- The application presents a consistent design system for typography, spacing, color, radius, elevation, and interactive states.
- Original and new nodes share a recognizable shell while retaining clear category/role distinctions.
- Toolbar and canvas remain usable at common desktop and narrower viewport widths without unintended page overflow.
- Form elements have programmatic labels, keyboard access, visible focus treatment, adequate contrast, and readable disabled/loading states.
- React Flow selection, Handles, and connection affordances remain visually clear and functional.
- No avoidable inline presentation styles remain outside values that are intrinsically dynamic, such as calculated dimensions or Handle positions.
- All Slice 2 checks meet the global Definition of Done.

**Dependencies:** Slice 1, because styling targets the shared node shell and centralized toolbar model.

**Estimated effort:** 0.75–1 developer day, including responsive/accessibility checks.

### Slice 3 — Dynamic Text Node and Variable Handles

**Objective:** make Text content readable as it grows and turn valid template variables into connectable inputs.

**Scope:**

- Add pure variable parsing and sizing utilities under the frontend source tree.
- Update the Text node's custom logic and shared-node integration.
- Persist text and derived variable metadata as appropriate in Zustand while avoiding stale or duplicate Handles.
- Notify React Flow of dynamic internal layout changes when required so Handle geometry remains correct.
- Add exhaustive utility and component tests for text changes, sizing, and Handle lifecycle.

**Acceptance Criteria:**

- Text uses a multiline input and the node grows in both dimensions as content increases, respecting documented minimum and maximum bounds.
- Content beyond maximum height remains editable through scrolling and does not break the canvas layout.
- `{{ input }}`, `{{_value}}`, and `{{ $value }}` create target Handles; invalid identifiers and expressions do not.
- Repeated occurrences create one Handle, Handles follow first-appearance order, and removing/renaming variables updates them immediately.
- Every dynamic Handle has a stable collision-safe ID and a readable association with its variable.
- Existing edges/Handle geometry behave correctly through ordinary text and layout changes to the extent React Flow supports removal of connected Handles.
- Unit tests cover parsing boundaries, multiline sizing/clamping, dynamic rendering, deduplication, ordering, removal, and Zustand persistence.
- All Slice 3 checks meet the global Definition of Done.

**Dependencies:** Slice 1 is required; Slice 2 should precede final visual tuning but can overlap logic work.

**Estimated effort:** 0.75–1 developer day, including edge-case tests and canvas verification.

### Slice 4 — Pipeline Submission, Validation, and DAG Analysis

**Objective:** complete and test the end-to-end frontend/backend workflow for pipeline analysis.

**Scope:**

- Update `frontend/src/submit.js` to select current store state, construct the JSON request, manage submission state, and present success/error alerts.
- Add a small frontend API/helper module if needed to separate transport and presentation logic.
- Update `backend/main.py` with Pydantic request models, CORS, input checks, counting, and DAG analysis.
- Add/document backend test dependencies and local commands without introducing unnecessary runtime packages.
- Add frontend unit tests, backend graph unit tests, endpoint tests, and an integration-oriented mocked frontend submission test.
- Update project documentation with setup, environment, test, build, and manual verification instructions.

**Acceptance Criteria:**

- Clicking Submit sends the latest Zustand nodes and edges as JSON to the configured `/pipelines/parse` endpoint.
- Repeated clicks cannot create accidental concurrent requests, and the button clearly reflects submission state.
- A valid response contains exactly integer `num_nodes`, integer `num_edges`, and boolean `is_dag` values.
- The alert communicates all three values in user-friendly language; request and response failures produce clear feedback and restore the UI state.
- Backend counts nodes and edges accurately and returns correct DAG results for empty, disconnected, acyclic, cyclic, and self-loop graphs.
- Malformed payloads, duplicate node IDs, and dangling edge endpoints receive intentional client-error responses rather than crashes.
- Browser requests from the documented frontend development origin succeed under the configured CORS policy.
- Frontend submission tests use mocked HTTP; backend endpoint tests exercise real request validation and graph logic without launching an external server.
- The complete pipeline workflow passes the automated suites and documented manual matrix.
- All Slice 4 checks meet the global Definition of Done.

**Dependencies:** Slice 1 for reliable store data. It can begin after Slice 1 while Slices 2–3 proceed, but final end-to-end validation depends on all prior slices.

**Estimated effort:** 1–1.25 developer days, including frontend/backend tests and end-to-end manual verification.

## Final Validation Checklist

### Functional Coverage

- [ ] All four supplied nodes use the shared abstraction and preserve their intended fields and Handles.
- [ ] Five additional node types demonstrate concise definitions and meaningful extension points.
- [ ] All nine node types can be dragged, dropped, selected, moved, connected, and deleted without console errors.
- [ ] Editable node values persist in Zustand and submission data.
- [ ] The editor has a cohesive, responsive, and accessible visual design.
- [ ] Text nodes resize within defined bounds for short, long, and multiline content.
- [ ] Valid unique template variables create stable left target Handles in first-use order.
- [ ] Invalid, duplicate, renamed, and removed variables behave as specified.
- [ ] Submit posts the current pipeline to the configurable backend URL.
- [ ] Backend responses match the required three-field schema.
- [ ] Node/edge counts and DAG classification are correct across the complete graph test matrix.
- [ ] Success and failure alerts are understandable, and submission state always recovers.

### Automated Quality

- [ ] Frontend unit/component/store tests pass in a non-watch mode.
- [ ] Backend graph and endpoint tests pass.
- [ ] Failure paths and boundary cases have direct tests, not only happy-path coverage.
- [ ] Frontend production build succeeds without relevant warnings.
- [ ] Selected lint/static/syntax checks pass.
- [ ] Tests make no real external network calls and are deterministic on a fresh install.

### Manual and Accessibility Review

- [ ] The documented manual matrix has been run against frontend and backend together.
- [ ] Drag/drop, connections, dynamic Handles, submission, alerts, and backend-down recovery have been manually verified.
- [ ] Keyboard navigation, focus visibility, labels, contrast, and common viewport widths have been checked.
- [ ] Browser console and backend logs contain no unexplained errors or warnings during the verified workflow.

### Repository and Handoff

- [ ] A clean, coherent local Git history exists, with tests committed beside behavior.
- [ ] `git status` is clean at the intended submission revision.
- [ ] `.gitignore` excludes dependencies, generated artifacts, caches, secrets, coverage, and local-only files.
- [ ] Documentation contains exact install, run, test, build, environment, and verification commands.
- [ ] No credentials, machine-specific paths, debug code, or accidental generated files are included.
- [ ] The final ZIP excludes `.git` and generated/dependency content, has been inspected, and passes setup/tests/build after extraction into a temporary directory.

## Final Sanity Review

This plan covers all four assessment parts and orders them around the dependency that matters most: reliable shared nodes and centralized state. The recommended choices are internally consistent—configuration plus composition supports both simple and dynamic nodes; design tokens style that shared structure; pure Text and graph utilities enable strong unit testing; and JSON submission uses Zustand as the current source of truth. Each slice defines objective, scope, acceptance criteria, dependencies, effort, and a shared evidence-based Definition of Done. A developer can execute the project from this document without requiring additional product decisions; slice-level implementation documents may further divide the work without changing these agreed architecture and quality protocols.
