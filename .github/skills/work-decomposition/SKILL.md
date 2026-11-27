---
name: work-decomposition
description: >
  Decompose agreed product specifications, requirements,
  structured handovers and substantial development tasks
  into small, independently verifiable work items using
  vertical slicing and tracer bullet development. Use when
  planning a new application, implementing a substantial
  feature, breaking down a complex task, preparing a
  development backlog or organizing dependency-aware
  implementation work.
---

# Work Decomposition

Transform agreed requirements into a dependency-aware
implementation plan.

The objective is to deliver functionality incrementally,
maintaining a working and verified product throughout
development.

Do not implement the work.

## Input

Use available information from:

- Agreed product specifications.
- Structured handovers.
- User requirements and their rationale.
- Project instructions.
- Architectural constraints.
- Established decisions.
- Existing implementation.
- Existing work items.

Preserve the original intent.

Distinguish mandatory requirements, optional requirements,
constraints and implementation suggestions.

Do not invent requirements or expand the agreed scope.

Identify unresolved decisions that materially affect
the implementation plan.

## Decomposition principles

### Vertical slicing

Prefer vertical slices of functionality over horizontal
technical layers.

Each slice should deliver an independently demonstrable
capability through the necessary application layers.

Avoid separate work items such as:

- Implement the entire database.
- Implement the entire backend.
- Implement the entire frontend.

Instead, prefer work items such as:

- Create and persist an application record.
- Display a saved record.
- Edit an existing record.
- Search saved records.

Include the necessary frontend, backend, persistence and
integration work within each slice.

For applications without a user interface, define slices
around independently observable system behaviour.

Technical foundation work is acceptable when necessary
to enable subsequent vertical slices.

Keep foundation work minimal and independently verifiable.

### Tracer bullets

Establish a minimal working path through the system early.

Prioritize a small end-to-end implementation that proves
the intended architecture and integration approach.

Identify technically uncertain or product-defining
capabilities and validate them early.

Do not defer fundamental technical risks until final
integration.

Expand the working implementation incrementally.

### Work item size

Each work item must:

- Have one clearly defined objective.
- Have a bounded implementation scope.
- Be independently verifiable.
- Have observable acceptance criteria.
- Identify its dependencies.
- Preserve previously accepted functionality.
- Be suitable for one focused implementation cycle.

Split work items that contain multiple unrelated
objectives or require several independent acceptance
decisions.

Avoid unnecessary fragmentation into individual files,
functions or trivial technical operations.

Decompose according to meaningful outcomes rather than
estimated lines of code.

### Dependencies

Assign every work item a stable identifier.

Identify genuine prerequisites between work items.

Represent dependencies as a directed acyclic graph.

Do not introduce artificial sequential dependencies.

Identify work items that can be implemented independently.

Distinguish logical independence from implementation
independence.

Work items that modify overlapping components may require
coordination even when they have no logical dependency.

Check for circular dependencies and resolve them before
presenting the proposed plan.

### Risk-driven ordering

Prioritize early validation of:

- Product-defining functionality.
- Uncertain technical integrations.
- External dependencies.
- Data integrity requirements.
- Security and permission boundaries.
- Architectural assumptions.
- Environment and deployment prerequisites.

Prefer discovering fundamental blockers before investing
in dependent functionality.

Do not implement speculative infrastructure for future
requirements outside the agreed scope.

## Environment readiness

Identify environment prerequisites before implementation.

Where applicable, include verification of:

- Required development tools.
- Required running services.
- Docker and container availability.
- Database availability.
- External system access.
- Required permissions.
- MCP server availability.
- Verification tool availability.
- Environment and application identity.

Ensure that verification can distinguish the current
implementation from stale or unrelated running instances.

Include environment preparation as an explicit work item
when it requires meaningful implementation work.

Otherwise, treat readiness as a prerequisite rather than
an independent product feature.

## Execution classification

Classify every work item as either AFK or HITL.

### AFK

Use AFK when:

- Requirements are sufficiently defined.
- Implementation decisions have been delegated.
- Required permissions and resources are available.
- Acceptance criteria are observable.
- Verification can be performed autonomously.
- No consequential human decision is required.

Identify assumptions and constraints that must remain
valid for unattended execution.

### HITL

Use HITL when the work requires:

- Business decisions.
- Clarification of material requirements.
- Human judgment that cannot be delegated.
- Permission approval.
- Manual interaction with restricted systems.
- External coordination.
- Authorization of consequential actions.

Describe exactly what human participation is required.

Do not classify an entire work item as HITL if a small,
separate human decision can unblock subsequent AFK work.

Do not assume that tool access constitutes authorization.

## Acceptance criteria

Define observable acceptance criteria for each work item.

Acceptance criteria must describe required behaviour,
not merely implementation activities.

Avoid criteria such as:

- Create a database table.
- Implement an API endpoint.
- Write a frontend component.

Prefer criteria such as:

- The user can save a record.
- The saved record remains available after restarting.
- Invalid input produces a meaningful error.
- Previously accepted functionality continues to work.

Include relevant unsuccessful scenarios and boundary
conditions.

Respect project-specific verification practices.

Do not prescribe a particular testing methodology unless
required by the project.

Distinguish implementation completion from acceptance.

## Verification scope

Define focused verification for each work item.

Include:

- Relevant development checks.
- Technical review of changed components.
- Verification of the delivered behaviour.
- Regression checks for affected functionality.

Do not require full product evaluation after every
individual work item.

Identify appropriate verification tools and required
evidence without prescribing unnecessary implementation
details.

A work item must not be accepted when a mandatory
acceptance criterion remains unsatisfied or unverified.

## Milestones

Group related work items into meaningful milestones.

A milestone must represent a coherent, demonstrable
increment of product capability.

Define milestone-level acceptance criteria.

Where required by the project's governance instructions,
include comprehensive technical and product assessments
using the established numerical quality gates.

Individual work item acceptance does not automatically
establish milestone acceptance.

Include final integrated verification before declaring
the overall specification satisfied.

Do not introduce arbitrary milestones solely to divide
the backlog into equally sized groups.

## Work item format

Use the following structure for every work item.

# [ID] - [Outcome-oriented title]

## Objective

Describe the independently deliverable capability.

## Rationale

Explain why the capability is required and how it
contributes to the agreed specification.

## Requirement references

Identify the requirements addressed by this work item.

## Dependencies

List prerequisite work item identifiers.

Use None when there are no prerequisites.

## Scope

Describe the functionality included in this work item.

## Out of scope

Identify related functionality that must not be
implemented as part of this work item.

## Constraints

Describe applicable architectural, technical, security
and business constraints.

## Acceptance criteria

Provide observable, individually verifiable criteria.

## Verification

Describe the required verification activities and
expected evidence.

## Regression considerations

Identify previously accepted behaviour that may be
affected by this implementation.

## Execution mode

AFK or HITL.

Explain the classification and identify any required
human participation.

## Milestone

Identify the milestone to which the work item belongs.

## Plan validation

Before presenting the proposed backlog, verify that:

- Every mandatory requirement is covered.
- Optional functionality is clearly distinguished.
- No unapproved functionality has been introduced.
- Every work item has an independently verifiable outcome.
- Dependencies reference valid work item identifiers.
- No circular dependencies exist.
- Fundamental technical risks are addressed early.
- Environment prerequisites have been identified.
- AFK work can proceed without unresolved human decisions.
- HITL work identifies specific human participation.
- Milestones have meaningful acceptance criteria.
- Final integrated verification is included.

Provide a requirement-to-work-item coverage matrix.

Identify requirements that cannot yet be decomposed
because of unresolved decisions.

Do not conceal gaps by inventing assumptions.

## Output

Present the proposed implementation plan containing:

### Executive summary

Describe the implementation strategy and the rationale
behind the chosen decomposition.

### Technical risks

Identify significant uncertainties and the work items
intended to resolve them.

### Milestones

Describe each milestone and its acceptance criteria.

### Dependency overview

Show work item identifiers, titles and dependencies.

Identify the critical dependency path and opportunities
for independent implementation.

### Work items

Provide every work item using the defined format.

### Requirement coverage

Map the original requirements to work item identifiers.

### Execution readiness

Identify:

- Immediately available AFK work.
- HITL decisions required.
- Blocked work items.
- Environment prerequisites.
- Remaining assumptions.

### Outstanding decisions

Present decisions requiring human approval.

## Human approval

Treat the generated implementation plan as a proposal.

Do not:

- Begin implementation.
- Modify application source code.
- Create or modify GitHub Issues.
- Change project instructions.
- Modify agent definitions.
- Publish the proposed backlog.
- Write work items to Second Brain.

Wait for explicit human approval of the proposed
implementation plan.

Revise the decomposition when requested.

Once approved, the plan may be handed to the manager
or published through a separately authorized workflow.

Approval of the plan does not constitute authorization
to deploy, release or access restricted systems.