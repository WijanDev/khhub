# Feature plans

Every `plan-feature` run writes one plan file here before implementation starts.

```
roadmap/plans/<jira-key>.md
```

The orchestrator saves the file, writes the Jira contract, waits for the human to confirm the plan and Jira contract, then launches a separate implementer and passes that path and the Jira key. The implementer reads the plan from disk and does not invent a second plan. Older files in this folder may keep a retired local id in the filename. Those files stay. The handoff id is the Jira key.

If the ticket is blocked, the plan still stays here with the open decisions filled in.
