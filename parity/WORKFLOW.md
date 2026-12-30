# How we hand off work

There is one entry point, [INDEX.md](INDEX.md). It holds the registry of results and the full chain of events. Other pages expand on decisions and evidence. No external tracker is required. Separate tasks are assigned by function, one participant can take on several roles.

| Role in the ledger | Decisions and boundaries | What it hands off |
|---|---|---|
| Product | Checks versions and the artist's real actions, distinguishes the core from extensions | A task with an observable result and negative scenarios |
| Lead | Coordinates, resolves dependencies, assigns the owner of files, integrates | The assignment and the built version for QA |
| Architect | Responsible for module dependencies, memory, a single model, command reversibility and API design | A contract for the developer and a review conclusion |
| UX | Designs the gesture from hover to undo, the keyboard equivalent, panel state, target visibility | Specification, interface implementation, check at different sizes |
| ArtDirector | Checks composition and visual hierarchy, working distances, font, contrast and panel placement | Comparison of variants on one scene, snapshots of the working version and rules in [DESIGN.md](DESIGN.md) |
| PrincipalDesigner | After an independent analysis of clutter, responsible for the grid, panel placement and spacing between elements | [Comparison of variants](DESIGN-02.md), [composition stability](DESIGN-04.md), browser measurements and snapshots |
| Core, Editor, Model, Graphics, Render, Scene, IO, Commands | Performer of an individual task. Changes the agreed module and its tests | Path to the code, check commands, limitations and a review request |
| QA | Reproduces scenarios, checks at the boundaries, records measurements and files returns | Scenario, result, evidence, acceptance decision |

The coordinator combines product, integration and part of the checks. GPT-6.3 Astra is allocated for architecture, UX and render. The core developer combines this role with architecture, the designer implements the panels. For one's own changes, the evidence is rechecked separately by the accepting party. A handoff by message is accompanied by an event in the ledger. The "Verified" status confirms the scenario of that row. It does not mean conformance to the other functions of the reference.

## Lifecycle

1. Product, Architect or Lead creates an entry with a permanent code. The title states the result to be verified. If needed, a link to an acceptance section is added.
2. Lead assigns the task. The recipient writes `take` themselves. Before changes to a shared API, they agree on a contract and write `design`. The contract must explicitly define the data owner, undo behavior and boundaries.
3. The developer checks locally and hands off the result via `pass` or `review` with file and test names. The architect checks dependencies, the cost of the hot path and format stability. UX checks the target gesture, feedback and undo.
4. QA accepts via `test`. A bug is `fail` with steps and the actual result, after the fix `pass` and `test` again. A partial implementation gets `partial` with the specific remainder. A dependency that cannot be resolved yet gets `block`. A solved task gets `done`. If a regression appears, `reopen` keeps the previous acceptance in the history.
5. For every document change we check that there is no false step on undo, failure and a no-effect operation. For file actions we check that the previous work is preserved. For the hot path we measure the cost of hover, change and rotation separately. A render check includes the visual result and stopping accumulation.
6. In a shared working directory, the performer first adds modules and only then connects them to the entry point. One author is responsible for a file being changed. A new API and joint changes are agreed before connecting. Independent QA checks the chain on a clean model and on a project with linked objects. Acceptance of the whole release includes reopening the standalone HTML without a network.

## Commands

Run from the root. An example of a new code is used here, the commands were not executed.

```sh
node scripts/flow.mjs EX-01 create Product Lead "Result to verify"
node scripts/flow.mjs EX-01 assign Lead Architect "Review the boundaries"
node scripts/flow.mjs EX-01 take Architect Architect "Studying the contract"
node scripts/flow.mjs EX-01 design Architect Editor "Contract and files"
node scripts/flow.mjs EX-01 take Editor Editor "Taking the implementation"
node scripts/flow.mjs EX-01 review Editor Architect "Paths to code and checks"
node scripts/flow.mjs EX-01 pass Architect QA "Comments resolved"
node scripts/flow.mjs EX-01 test QA QA "Scenario and environment"
node scripts/flow.mjs EX-01 done QA Lead "Result and evidence"
```

A `note` event adds context and leaves the state and performer unchanged. Lines should not be inserted by hand into the middle of the history. Corrections add to the history. `node scripts/flow.mjs --check` verifies the chains and the summary. `node scripts/flow.mjs` restores the summary. `node scripts/flow.mjs --json` outputs an array for visualization with the columns `id, utc, task, type, from, to, prev, text`. There is one source file. A lock during the change and atomic replacement protect it from concurrent writes.

## Reproduction

Open the [team history](http://127.0.0.1:4187/parity/) with `npm run dev` running. In a task card, the labels on top are event numbers. An arrow goes from the initiator to the recipient. A click on a node opens the entry, a numbered link in the right column returns to the previous event of this task. Filters let you view returns or handoffs separately. The slider restores the summary as of any entry. The JSON export contains all events up to that moment. Refresh reads the current index from disk.

Without a server you can open the [standalone snapshot](../out/History.html), which is updated by the `npm run build` command. For the console, `node scripts/flow.mjs --at 100` is available. The shared [replay](ledger.js) function serves the CLI and the browser. Time sorting does not change the order of lines. In case of concurrent writes, a lock is used only for the time of the check and the atomic replacement.

The "This task only" button moves the slider to the first event of the open task. The next step skips other performers' events on other tasks. Numbers on the graph and time remain common for the whole project. Playback speed can be changed from ½× to 8×. "Entire log" returns the original position. The JSON export always contains the full prefix of the history, so links to previous events are not lost.

### Performers of this cycle

- The coordinator led integration, the gesture core, animation, grid, cameras and build.
- Dedicated GPT-6.3 Astra performers were responsible for architecture and core, UX, path tracing and exchange, WebGL optimization, world tools, the project catalog, component exchange and separate independent acceptance cycles.
- A separate Codex CLI process on GPT-6.2 Sol carried out PAL-03. It recorded the take and handoff through the same interface. The coordinator checked both browser scenarios of the new panel.
- Cards record the working role. Lead may perform developer and tester actions. A different role in an entry does not by itself prove that the check was independent. Independent checks are explicitly marked in the [report](AUDIT.md), the [behavior comparison](PRODUCT.md) and the [multi-browser run](BROWSERS.md).
- Later, an independent UX checked the second action after choosing a tool. DESIGN-04 and UX-09 came out of [UX-08](UX-08.md). An independent architect in [ARCH-05](ARCH-05.md) reproduced the loss of redo and a failure to open large files. Tests check the fixes in CLI-05 and IO-10. [QA-11](QA-11.md) showed a divergence between keys and buttons with a real loss of cells, fixed in UX-10.
- During the port to TypeScript, one performer handled model, scene and exchange in sequence. A second was responsible for transactions, working gestures and F1. A third for rasterization, path tracing, palette and timeline. The coordinator brought together the interfaces, compiler and build. A separate architect checked the assembled system and left [reproductions](TS-REVIEW.md). Module names in earlier events are historical. Current links in the documentation point to TS.
