# Reviews

Each reviewer attempt writes one file:

```
roadmap/reviews/<jira-key>/attempt-N.md
```

Older review folders may keep a retired local id in the directory name. Those folders stay. New reviews use the Jira key.

The reviewer does not fix findings. The implementer reads the file, fixes, and launches a **new** reviewer for the next attempt. Reusing the same reviewer agent is not allowed.

Template: [`.agents/templates/review.md`](../../.agents/templates/review.md).
