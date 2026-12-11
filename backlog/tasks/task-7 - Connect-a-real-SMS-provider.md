---
id: TASK-7
title: Connect a real SMS provider
status: To Do
assignee: []
created_date: '2026-12-11 10:38'
labels: []
dependencies:
  - TASK-1
references:
  - 'https://claude.ai/artifact/YZycC9obmyQMsYXjhcH6v3'
priority: medium
type: feature
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
SMS currently goes through LogSmsGateway, which only writes to the log. The requirements doc leaves the provider open ("Which SMS provider will be used, and who pays per message?"), so this is blocked on that answer. The log must also capture the provider delivery result where it reports one.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A gateway class for the chosen provider implements App\Sms\SmsGateway and is bound outside the local environment
- [ ] #2 Provider credentials come from .env and are documented in .env.example
- [ ] #3 Per-recipient sent or failed status, and delivery result where the provider reports it, are stored in sms_recipients
- [ ] #4 Tests use a fake gateway; a real send to one number has been tried
<!-- AC:END -->
