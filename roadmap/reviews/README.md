# Reviews

New reviews are recorded on the pull request. Do not commit review files to git.

Older review folders in this directory are tracking leftovers. They remain until existing ticket evidence is attached to the corresponding Jira tickets. After that migration, these leftovers leave the repository.

The reviewer does not fix findings. The implementer reads the pull request review, fixes, and launches a **new** reviewer for the next attempt. Reusing the same reviewer agent is not allowed.

Template: [`.agents/templates/review.md`](../../.agents/templates/review.md).
