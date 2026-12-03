# Intention · Pipeline

## Product

A mini CRM for independent professionals and auto-entrepreneurs.
Its purpose is to help users:

- Create, read, update and delete records through a single record type.
- Track each record on a kanban board (one column per status).
- Schedule follow-ups as tasks.
- See key figures on a dashboard.
- Prioritize who needs to be contacted today, based on task due dates.

## Domain

### Record

One entity. A prospect becomes a contact once work has already been done with them. Status changes are manual.

Fields: first name, last name, email, phone (required); company (optional).

### Statuses (kanban)

- Prospect
- Contact
- Negotiation
- Closed won

A record can move freely between any statuses.
Within a column, cards are sorted newest first by default; a filter reverses the order.

### Refused

Refused is a state shown as a badge, not a status.
A refused record leaves the kanban. When the user contacts it again, they move it back to the status of their choice.

### Records view

A view separate from the kanban, listing all records with a badge: refused or active.
Records can be created, read, updated and deleted from this view.
Deletion is manual and permanent, requires a confirmation dialog, and also deletes the record's tasks.

### Follow-ups

A follow-up is a task, always linked to a record, with a required due date (date only).
A task can be marked done and reopened. As with GitHub issues, done tasks are hidden by a default filter; another filter shows them.
"To contact today" lists open tasks due today or overdue, overdue first.
"Today" is the user's local day.

### Dashboard

- Number of records per status (refused records are not counted).
- Number of open tasks due today or overdue.

## Constraints

Single-user, personal use.

## Out of Scope

- Analytics beyond the dashboard figures listed above.
- Authentication (planned for later).

## Acceptance Criteria

- Adding a record places it in the "Prospect" column of the kanban.
- Changing a record's status moves it to the matching column.
- Marking a record as refused removes it from the kanban and shows the refused badge in the records view.
- A refused record can be moved back to any status.
- Records can be edited from the records view.
- Deleting a record asks for confirmation, then permanently deletes it and its tasks.
- Done tasks are hidden by default and can be shown with a filter.
- "To contact today" shows open tasks due today or overdue, overdue first.
- After a page reload, records, statuses and tasks are unchanged.
