# Learning Guide for Version Two

This project is built to help you understand a full job application CRUD flow in a beginner-friendly way.

## What the project teaches

1. How a form can be driven by database data.
2. How to use GET to load data and POST to save data.
3. How to split code into routes, controllers, services, views, and client scripts.
4. How to update one section at a time without losing the whole form.
5. How transactions protect multi-table inserts and updates.
6. How foreign keys keep related data connected.
7. How to keep code readable with small functions and clear names.

## Current flow

### Create flow
- `GET /fetchconfig` loads field configuration.
- `GET /form` shows the create form.
- `POST /form/add` saves the form.
- `createApplicant()` writes to multiple tables inside a transaction.

### Read flow
- `GET /api/applicants` returns the applicant list.
- `GET /api/applicants/:id` returns one applicant with all sections.
- `GET /applicants` shows the list page.

### Update flow
- `GET /applicants/:id/edit` shows the edit page.
- Each tab sends a plain JSON object using POST.
- Each save updates one section only.
- Save and Next moves to the next tab.

### Delete flow
- `DELETE /api/applicants/:id` removes the applicant.
- Child tables are removed through foreign key cascade.

## Why this design is useful

1. You can understand each operation separately.
2. Each section has its own responsibility.
3. Bugs are easier to find because the data path is short.
4. You can change one section without rewriting everything.

## How to think when adding a new feature

1. Decide which section owns the data.
2. Decide whether the request is GET, POST, or DELETE.
3. Decide which table or tables the data belongs to.
4. Decide whether the section should replace rows or update one row.
5. Decide what validation is needed before the SQL runs.

## Good habits to keep

- Keep field names the same in form, request body, and SQL.
- Use simple function names.
- Handle errors close to where they happen.
- Use transactions whenever one action writes to multiple tables.
- Add one test or manual check for each section.
