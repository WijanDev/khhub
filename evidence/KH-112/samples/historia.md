Work type: Historia
Summary: KH-50 — View own profile
Label: kh-50

**Jira key:** KH-50

## Outcome

A signed-in member can open their own profile and see the details stored for them.

## User story

As a signed-in member, I want to open my profile so that I can check the details stored about me.

## Scope

- In: read the signed-in member's own profile
- Out: editing another member's profile

## Constraints

- Authorization stays on the server boundary
- Ticket text stays English

## Prior decisions

- Documentation lives under docs/ and is named by feature or use-case name

## Acceptance criteria

- Given a signed-in member, when they open their profile, then they see their own stored details
- Given an anonymous visitor, when they request the profile, then the server rejects the request

## Definition of Done

Follow the KH Hub development loop: tests, evidence, docs, independent review, pull request, CI, and human merge.
