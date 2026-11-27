$ErrorActionPreference = "Stop"

$hookInput = [Console]::In.ReadToEnd() | ConvertFrom-Json

if ($hookInput.stop_hook_active -eq $true) {
    @{
        decision = "allow"
    } | ConvertTo-Json -Compress

    exit 0
}

@{
    decision = "block"
    reason = (
        "Before completing this task, invoke the " +
        "update-second-brain skill located at " +
        ".github/skills/update-second-brain/SKILL.md. " +
        "Assess whether durable knowledge was produced " +
        "and perform the documentation checkpoint. " +
        "Do not create documentation if no meaningful " +
        "knowledge was produced. Report the checkpoint " +
        "outcome and then complete the original task."
    )
} | ConvertTo-Json -Compress

exit 0