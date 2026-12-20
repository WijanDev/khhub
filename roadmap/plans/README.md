# Feature plans

Every `plan-feature` run writes one plan file here before implementation starts.

```
roadmap/plans/KH-XXX.md
```

The orchestrator saves the file, waits for the human to confirm the plan and use cases, then launches a separate implementer and passes that path. The implementer reads the plan from disk and does not invent a second plan.

If the ticket is blocked, the plan still stays here with the open decisions filled in.
