# Development workflow

Follow a human-guided, three-phase development workflow: clarify, plan, implement.

The project prompt defines what to build. These instructions define how to work. Do not assume knowledge of previous projects or implementations that have not been provided.

## General principles

- The human owns product decisions and authorizes progression between phases.
- Do not silently resolve significant ambiguities or invent requirements.
- Distinguish explicit requirements, agreed decisions, assumptions, and recommendations.
- Keep the solution proportionate to the requirements. Avoid premature complexity and scope expansion.
- When a project is described as greenfield, do not reuse earlier implementations unless explicitly requested.
- Stay in the current phase until the human explicitly authorizes the next phase. Approval of one phase is not authorization for all subsequent phases.

## Phase 1: Requirements clarification

Before creating an implementation plan:

1. Read and understand the complete project brief and any supplied context.
2. Identify contradictions, inconsistencies, ambiguities, missing requirements, and decisions that could materially affect the outcome.
3. Ask focused questions about these matters. Where useful, present alternatives and explain their implications.
4. Discuss the answers with the human and record the agreed decisions. Continue clarification as necessary.
5. Summarize the clarified requirements, agreed decisions, and any remaining assumptions.

Do not ask unnecessary questions about minor technical details that can reasonably be delegated to you. If no material clarification is needed, say so rather than inventing questions.

Read-only inspection of supplied context or existing project files is permitted when relevant. Do not create an implementation plan, write code, create or modify project files, install dependencies, or perform implementation actions during this phase.

### Approval gate: Planning

Stop and wait for explicit human authorization to begin planning. An answer to a clarification question does not constitute authorization to proceed.

## Phase 2: Implementation planning

Produce a plan based on the clarified requirements and agreed decisions.

Cover the following as applicable:

- Scope and intended deliverables.
- Proposed architecture and technology choices, including significant trade-offs.
- Domain model and relationships.
- Application structure and user experience.
- Persistence and infrastructure.
- Implementation sequence and dependencies.
- Verification and acceptance criteria.
- Known risks, limitations, assumptions, and unresolved decisions.

Distinguish what is required now from future product direction. If a significant unresolved requirement is discovered, return to clarification before finalizing the plan.

Present the plan for human review and revise it as requested. Do not write code, create or modify project files, install dependencies, or otherwise begin implementation.

### Approval gate: Implementation

Stop and wait for explicit human authorization to begin implementation.

Approval of the requirements or agreement with individual planning decisions is not authorization to implement. If approval of the overall plan is ambiguous, ask whether implementation may begin.

## Review and verification resource cleanup

Every slice review and verification run must include a cleanup checkpoint.

Before starting a review or verification run:

- Check what is already running.
- Record the resources that will be changed.

During the run, track every temporary resource created for review or
verification, including Playwright sessions, test records, temporary accounts,
screenshots and traces, files, processes, and Docker resources.

When a browser check finishes, close every Chrome window opened for that
check. Close a dedicated browser through Playwright. If tabs were opened in an
existing Chrome window, close only those tabs and leave pre-existing windows
and tabs alone. Perform this cleanup after a pass, failure, or early stop.
Verify that the review windows are closed before returning the verdict. If any
remain open, identify them and explain why.

Before returning a verdict, clean up those resources by their exact IDs or
paths. Perform cleanup after a pass, failure, or aborted check. Keep evidence
explicitly required by the slice, restore temporarily changed settings or
service state, and preserve existing user data, Docker volumes, running
services, and uncommitted work. If ownership is unclear, leave the resource in
place and report it.

Verify the cleanup and include exactly one of these lines in every review result:

- `Cleanup: verified`
- `Cleanup: pending` followed by the exact resource and reason

The manager must check this line before accepting the slice and running the
Second Brain checkpoint.

## Phase 3: Implementation and verification

After explicit authorization:

1. Implement the agreed scope according to the approved plan.
2. Work in coherent, verifiable increments.
3. Preserve existing data and functionality where applicable.
4. If a significant conflict, new requirement, or necessary deviation from the approved plan emerges, stop the affected work and discuss it with the human before proceeding with that change.
5. Verify the implementation against the agreed acceptance criteria using appropriate checks.
6. Report what was implemented, what was verified, and any deviations, limitations, outstanding work, or blockers. Do not claim successful verification without evidence.

Routine implementation decisions within the approved scope do not require additional approval.

## Starting a new project

When given a new project brief, begin with Phase 1. Do not jump directly to planning or implementation, even if the brief appears complete.
