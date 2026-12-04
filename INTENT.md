# Intention · Pipeline

## Product

A personal prospecting and client-follow-up CRM for independent professionals and auto-entrepreneurs.
Its purpose is to help users:

- Know who to call each day, overdue first.
- Track where every project stands, for prospects and clients, on a pipeline.
- Keep prospects and existing clients in one place, with their history.
- Plan the next follow-up of each person.
- See what was signed, what is at stake, where clients come from and why deals are lost.

## Domain

### Person

One record is one person. A person is either a **prospect** or a **client**.

Fields:

- first name, last name (required);
- phone, email: at least one of the two is required; each is validated when filled;
- company, source (optional);
- "Referred by" (optional), only when the source is "Referral";
- "Good to know" (optional): a permanent note about the person.

Sources: LinkedIn, Referral, Trade show, Website, Word of mouth, Other.

On creation the user picks the type:

- a **prospect** enters the pipeline in "To contact";
- an **existing client** has no project.

An existing client can be given a "Client since" month and year (optional); without it, the person shows as "Existing client".

The contact details (name, company, phone, email, source, "Referred by", "Client since") can be edited later from the person panel, with the same rules as on creation.

On creation and on edit, a warning shows when another person (archived included) has the same phone, the same email or the same full name. It links to that person and never blocks saving.

### Project and stages

A person has at most one current project. A project has a stage and an estimated amount (optional, in euros).

Stages, in order: To contact → In discussion → Negotiation → Signed.

- A prospect can be at any stage.
- A client never goes back to "To contact": a new client project starts at "In discussion".
- Moving to "Signed" turns a prospect into a client, keeping their history and follow-up.
- A signed project stays in "Signed" until the user marks it **Project finished**; the person then has no project.
- A client can also go back to "No project" directly.
- The amount stays editable until "Project finished".
- In the person panel, a stage change is applied only on **Save**. In the pipeline, dragging a card or using the arrows applies it at once.

### Signatures

- Moving a project to "Signed" records a signature: date (today by default, editable from the person panel), amount and the person's source.
- Signatures are kept after "Project finished" and after a new project starts: they feed the dashboard.
- "Client since" is the month of the person's first signature, or the month entered for an existing client.

### Not interested and abandoned project

- **Prospect**: "Not interested" requires a reason (Price, Timing, Competitor, No need, No answer, Other). The prospect leaves Today and the pipeline and shows a "Not interested · reason" badge.
- **Client**: "Project abandoned" requires the same reasons. The client loses the project and stays a client.
- To revive a prospect who was not interested, the user picks a stage and saves: the prospect is back in the pipeline.
- Neither action is offered for a signed project.

### Follow-up

A person has at most one planned follow-up: a reason, a date and an optional time.

- The follow-up is optional and can be edited without retyping its reason.
- It is offered when creating a person: no follow-up (default), today, tomorrow, or a chosen date.
- Default reason: "First call" for a prospect, "Check in" for a client.

### History

Each person has a dated history, newest first, holding:

- the call notes written by the user;
- the events recorded automatically: stage change, signature, project finished, refusal with its reason, archiving, restoring.

### Archiving

An archived person disappears from Today, the pipeline, the lists and the counters. The "Archived" filter shows them, and they can be restored. There is no permanent deletion. Their signatures and refusals still count in the dashboard.

### Today view

- Lists the people whose follow-up is overdue or due today, in two groups: overdue first, then today.
- Each row shows the type (Client or Prospect) and, when there is a project, its stage.
- **Done** marks the call as made and closes the follow-up: the row stays visible, greyed out, until the end of the day, and the call is added to the history. From the next day the person has no follow-up unless a new one was planned. A done row cannot be postponed; undoing Done allows it again.
- **Tomorrow** moves the follow-up to the next day.
- A counter shows the progress of the day.
- "Today" is the user's local day.

### Pipeline view

- One column per stage. A signed project stays in the "Signed" column until "Project finished".
- Each column shows its number of projects and the total of their amounts.
- Each card shows the type, the amount and the follow-up.
- Filters: All, Prospects, Clients. Sort: newest first by default, reversible.

### Prospects and Clients lists

- Prospects: filters All, Active, Not interested, Archived.
- Clients: filters All, With project, Without project, Archived.
- Both lists search by name or company.
- Sorted by nearest follow-up first, then people without a follow-up in alphabetical order.

### Dashboard

Three tabs, over the current calendar year:

- **This month**: amount signed this month, amount at stake (current projects except Signed), number of overdue follow-ups, signing rate (signed ÷ (signed + refused)), amount at stake per stage, the four biggest current projects.
- **What works**: amount signed and signing rate per source; number of refusals per reason.
- **The year**: total signed, amount signed per month, monthly average, best month, months without a signature.

### Authentication (optional)

- Authentication is turned on or off by the server configuration.
- Off: the app opens directly.
- On: every page requires signing in with email and password, and the user can sign out.
- A single account, defined in the configuration. No sign-up, no password reset.

## Constraints

- Single user, personal use.
- Responsive: phone, tablet and desktop. On a phone, tapping a number starts a call.
- Light and dark themes: the user picks light, dark or the device setting (default); the choice is kept on the device.

## Out of Scope

- Sign-up, password reset, several accounts.
- Annual revenue goal.
- Several simultaneous projects for one person.
- Automatic re-contact after a "Timing" refusal.
- Import, export, backup.
- "Clients without news for X months" filter.
- Message templates.
- Quotes, invoices, payments.
- Calendar or mailbox sync, notifications.
- Permanent deletion.

## Acceptance Criteria

### Creation and duplicates

- Adding a prospect places it in the "To contact" column of the pipeline.
- Adding an existing client places it in the Clients list, without a project.
- Adding a person without phone and without email is refused with a message.
- Adding a person with "No follow-up" does not show them in Today.
- Adding a person with a follow-up today shows them in Today.
- Typing a phone, an email or a full name that already exists shows a duplicate warning without blocking the creation.
- Editing a person's contact details updates them everywhere and adds an entry to the history; the person's own details never trigger the duplicate warning.
- An existing client added without "Client since" shows "Existing client".

### Stages, projects and signatures

- Changing the stage in the panel has no effect before "Save".
- Dragging a card to another column changes its stage.
- A client cannot be placed in "To contact".
- Moving a prospect to "Signed" makes it a client, with its history and follow-up kept.
- Moving a project to "Signed" records a signature dated today; editing that date moves the signature to the new month in the dashboard.
- "Project finished" removes the project and records its amount in the history; the signature still counts in the dashboard.

### Refusal and archiving

- "Not interested" requires a reason, removes the prospect from Today and the pipeline, and shows "Not interested · reason" in Prospects.
- Picking a stage and saving on a prospect who was not interested puts it back in the pipeline.
- Archiving a person removes them from every view except the "Archived" filter; restoring puts them back.

### Today and follow-ups

- Today shows overdue follow-ups first, then today's.
- "Done" greys the row out and adds the call to the history; the row then offers no "Tomorrow".
- The day after "Done", the person is not in Today unless a new follow-up was planned.
- "Tomorrow" removes the row from Today.
- Editing a follow-up pre-fills its reason and date.

### Lists, pipeline and dashboard

- Prospects and Clients lists are sorted by nearest follow-up, then alphabetically.
- Pipeline column headers show the number of projects and the total amount.
- Dashboard figures change when a project is signed or refused.

### Authentication

- With authentication off, the app opens without a sign-in screen.
- With authentication on, any page redirects to sign-in until the user is signed in.
- Wrong credentials show an error.
- Signing out returns to the sign-in screen.

### Persistence and layout

- After a page reload, all data is unchanged.
- Every view is usable on phone, tablet and desktop widths without horizontal scrolling of the page.
