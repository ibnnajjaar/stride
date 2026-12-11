---
id: TASK-8
title: Deploy the portal
status: To Do
assignee: []
created_date: '2026-12-11 10:38'
labels: []
dependencies:
  - TASK-2
  - TASK-6
references:
  - 'https://claude.ai/artifact/YZycC9obmyQMsYXjhcH6v3'
priority: medium
type: chore
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The portal needs a public HTTPS address before the teacher can hand out accounts. The domain and branding are an open question in the requirements doc.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The app runs on a production host under the chosen domain with a valid certificate
- [ ] #2 Queue worker and scheduler run, and backups from the backup task are running
- [ ] #3 The teacher account has signed in and changed its password; demo data is absent
- [ ] #4 Deployment steps are written in the README
<!-- AC:END -->
