---
name: verify-user-journey
description: Verify a web application's user journey against approved acceptance criteria using a real browser and Playwright. Use after implementing a feature, during acceptance testing, or when reproducing a reported UI defect. Exercise the actual interface, collect evidence, and report pass, fail or blocked results without silently changing the application or its acceptance criteria.
---

# Verify a user journey

## 1. Establish the verification target

- Identify the approved acceptance criteria and the user journey to exercise. If criteria are unavailable, distinguish exploratory checks from acceptance tests.
- Inspect the project's documented startup procedure, existing browser tests, and relevant instructions. Reuse existing tooling where possible.
- Identify the application URL, required test account, and test data. Use an isolated local or explicitly approved test environment. Never use real user data or production credentials.
- If the environment cannot be safely identified, mark verification as blocked. Respect existing approval gates for starting services, installing dependencies, or changing files.

## 2. Prepare the journey

Translate each relevant criterion into observable actions and expected outcomes. Include the successful path and meaningful failure or incomplete-input cases where relevant. Define expected results before executing the checks.

Use the project's existing Playwright setup. If none exists, prefer a temporary Python script using `playwright.sync_api` and type hints. Do not add dependencies or permanent test infrastructure outside the approved scope. Use a fresh browser context and uniquely identifiable synthetic records.

## 3. Exercise the real interface

- Perform user actions through the browser, not direct database writes or API calls that bypass the behavior being verified. Setup via existing fixtures is acceptable when disclosed.
- Prefer accessible role, label and text locators or stable test IDs. Avoid fragile positional selectors and arbitrary sleeps. Use Playwright's automatic waiting and retrying assertions.
- Assert meaningful outcomes, not just the presence of a button or a successful HTTP response. Where relevant, reload or revisit the page to check that a change is actually reflected in the application.
- Capture relevant screenshots and diagnostic errors on failure. Keep evidence free of secrets and personal information.
- If a locator or environment fails, investigate whether the failure is in the test, environment or application. Do not weaken a valid assertion to obtain a passing result.
- Stop if a journey would affect real data, paid services or external systems without authorization.

## 4. Report and clean up

Record the browser, environment, criteria tested, actions, expected and observed outcomes, and evidence paths if available. Classify each criterion as PASS, FAIL, BLOCKED or NOT TESTED. See [report template](references/report-template.md).

Remove only test records created by this verification when safe and permitted. Close browser contexts. Do not delete volumes, reset databases or shut down unrelated services.

Do not change application code while performing verification unless implementation or remediation is separately authorized. Report defects with reproducible steps, then allow the caller to decide whether to fix them. After a fix, repeat the failed checks and relevant regression checks.

Never claim a check passed unless the browser actually exercised it and the expected outcome was observed. Keep automated verification distinct from human acceptance.

## Example journey

For an application such as Wanderlust, create a synthetic discovery with minimal information, add a source and timestamp through the UI, open the discovery from the source, reload and confirm the relationship remains visible, then remove only the association and verify that both records still exist. Use the actual approved criteria and available features rather than assuming these actions are always applicable.
