# Building a Dynamic Job Application Form: Complete Tutorial

This is a step-by-step guide to build a full CRUD job application system from scratch. You'll learn database design, API structure, and how to keep code organized as it grows.

## Table of Contents
1. [Project Overview](#project-overview)
2. [Prerequisites](#prerequisites)
3. [Part 1: Database Design](#part-1-database-design)
4. [Part 2: Backend Setup](#part-2-backend-setup)
5. [Part 3: API Endpoints](#part-3-api-endpoints)
6. [Part 4: Frontend - Create Form](#part-4-frontend---create-form)
7. [Part 5: Frontend - Edit Page](#part-5-frontend---edit-page)
8. [Part 6: Testing Your Work](#part-6-testing-your-work)
9. [Key Lessons](#key-lessons)

---

## Project Overview

You are building a job application system where:
- Users fill out a form with personal, education, work, and preference details.
- Data is stored in a database with multiple related tables.
- Users can create new applications, view all applications, edit any section separately, and delete applications.

**Why this structure?**
- Real-world forms have multiple sections that belong together.
- Updating one section should not require rewriting the entire form.
- Using transactions protects against partial saves (all sections save or none save).

---

## Prerequisites

You need:
- Node.js (v14+)
- MySQL database
- Express.js knowledge (basic routing, middleware)
- JavaScript (async/await, fetch API)
- SQL basics

---

## Part 1: Database Design

### Why Design First?

Before writing any code, design your database schema. This prevents:
- Field name mismatches between SQL and your code.
- Forgetting which tables are related.
- Writing SQL twice because you forgot a column.

### Your Tables

**Table 1: applicant_details**
- Core personal information.
- One record per applicant.

```sql
CREATE TABLE applicant_details (
  applicant_id INT PRIMARY KEY AUTO_INCREMENT,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  designation VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  gender VARCHAR(20) NOT NULL,
  relationship_status VARCHAR(30) NOT NULL,
  date_of_birth DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Why one table for basic info?**
- These fields belong together in one record.
- A person has only one email, one phone, one DOB.
- If you split them, you create complexity without benefit.

**Table 2: applicant_addresses**
- Address information linked to the applicant.

```sql
CREATE TABLE applicant_addresses (
  address_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  address_1 VARCHAR(255) NOT NULL,
  address_2 VARCHAR(255),
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  zip_code VARCHAR(15) NOT NULL,
  FOREIGN KEY (applicant_id) REFERENCES applicant_details(applicant_id) ON DELETE CASCADE
);
```

**Why a separate table?**
- An address is part of the applicant, but it's logically separate.
- If you later add phone numbers or emails, you won't confuse them with address.
- One applicant = one address (replace, don't accumulate).

**Table 3: education_records**
- Education history (can have many records per applicant).

```sql
CREATE TABLE education_records (
  education_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  course_name VARCHAR(150) NOT NULL,
  passing_year YEAR NOT NULL,
  board_university VARCHAR(150) NOT NULL,
  result_percentage DECIMAL(5,2) NOT NULL,
  FOREIGN KEY (applicant_id) REFERENCES applicant_details(applicant_id) ON DELETE CASCADE
);
```

**Why array behavior?**
- A person can have multiple degrees.
- Each degree is a separate row.
- When you update, delete all old rows and insert new ones (replace strategy).

**Table 4: work_experiences**
- Job history (can have many records per applicant).

```sql
CREATE TABLE work_experiences (
  work_exp_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  company_name VARCHAR(150) NOT NULL,
  designation VARCHAR(150) NOT NULL,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  package DECIMAL(10,2) NOT NULL,
  leaving_reason VARCHAR(255) NOT NULL,
  FOREIGN KEY (applicant_id) REFERENCES applicant_details(applicant_id) ON DELETE CASCADE
);
```

**Table 5: languages_known**
- Languages the applicant speaks (multiple per person).

```sql
CREATE TABLE languages_known (
  language_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  language_name VARCHAR(100) NOT NULL,
  can_read TINYINT(1) NOT NULL DEFAULT 0,
  can_write TINYINT(1) NOT NULL DEFAULT 0,
  can_speak TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (applicant_id) REFERENCES applicant_details(applicant_id) ON DELETE CASCADE
);
```

**Table 6: technologies_known**
- Technical skills (multiple per person).

```sql
CREATE TABLE technologies_known (
  technology_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  tech_name VARCHAR(120) NOT NULL,
  proficiency_level ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
  FOREIGN KEY (applicant_id) REFERENCES applicant_details(applicant_id) ON DELETE CASCADE
);
```

**Table 7: applicant_preferences**
- Job preferences and expectations.

```sql
CREATE TABLE applicant_preferences (
  preference_id INT PRIMARY KEY AUTO_INCREMENT,
  applicant_id INT NOT NULL,
  pref_location_1 VARCHAR(100) NOT NULL,
  pref_location_2 VARCHAR(100),
  pref_location_3 VARCHAR(100),
  notice_period_days INT NOT NULL,
  expected_ctc DECIMAL(12,2) NOT NULL,
  current_ctc DECIMAL(12,2) NOT NULL,
  department VARCHAR(120) NOT NULL,
  FOREIGN KEY (applicant_id) REFERENCES applicant_details(applicant_id) ON DELETE CASCADE
);
```

**Key Concept: Foreign Keys**
- Every child table has a `FOREIGN KEY` pointing to `applicant_details`.
- `ON DELETE CASCADE` means if you delete an applicant, all their education, work, languages, etc., are automatically deleted.
- This prevents orphan records.

---

## Part 2: Backend Setup

### Step 1: Initialize Node.js Project

```bash
npm init -y
npm install express dotenv mysql2 ejs nodemon
```

### Step 2: Create Folder Structure

```
project/
├── server.js
├── config/
│   └── db.js
├── routes/
│   └── applicantRoutes.js
├── controllers/
│   └── applicantControllers.js
├── services/
│   └── applicantServices.js
├── views/
│   ├── form.ejs
│   ├── applicants.ejs
│   └── edit.ejs
├── public/
│   ├── script.js
│   ├── edit.js
│   └── style.css
└── .env
```

**Why this structure?**
- **server.js**: Entry point. Sets up Express and middleware.
- **config/db.js**: Database connection logic (isolated, reusable).
- **routes/**: Define which URLs call which controllers.
- **controllers/**: Handle HTTP requests and responses.
- **services/**: Business logic and SQL queries (the real work).
- **views/**: HTML templates.
- **public/**: JavaScript and CSS for the browser.

### Step 3: Setup Database Connection

**File: config/db.js**

```javascript
import mysql from "mysql2/promise";

let pool;

export async function getDbPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
  }
  return pool;
}

export async function getConnection() {
  let dbPool = await getDbPool();
  let connection = await dbPool.getConnection();
  return connection;
}
```

**Why use a pool?**
- If you create a new connection for each request, your app will be slow and use too much memory.
- A pool keeps 10 connections ready and reuses them.
- Always call `connection.release()` after you're done so the connection goes back to the pool.

### Step 4: Setup Express Server

**File: server.js**

```javascript
import 'dotenv/config'
import express from 'express'
import applicantRoutes from './routes/applicantRoutes.js'

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.static('public'))
app.use(express.urlencoded({extended:true}));
app.use(express.json());  // Important for POST JSON bodies

app.set('view engine','ejs');

// Routes
app.use('/',applicantRoutes);

app.listen(PORT, () => {
    console.log(`App running on http://localhost:${PORT}`);
})
```

---

## Part 3: API Endpoints

### Understanding Endpoints

An endpoint is a URL + HTTP method combination:
- `GET /api/applicants` → Read all applicants.
- `GET /api/applicants/:id` → Read one applicant.
- `POST /api/applicants/:id/basic` → Update basic section.
- `POST /api/applicants/:id/education` → Update education section.
- `DELETE /api/applicants/:id` → Delete applicant.

### Step 1: Define Routes

**File: routes/applicantRoutes.js**

```javascript
import express from 'express'
import {
  deleteApplicantApi,
  getApplicantByIdApi,
  getApplicantsApi,
  getFormConfig,
  getReqBody,
  redirectHome,
  renderApplicantsPage,
  renderEditPage,
  renderForm,
  updateApplicantSectionApi,
} from '../controllers/applicantControllers.js';

const router = express.Router();

// Pages
router.get('/', redirectHome);
router.get('/form', renderForm);
router.get('/applicants', renderApplicantsPage);
router.get('/applicants/:id/edit', renderEditPage);

// APIs
router.get('/fetchconfig', getFormConfig);
router.post('/form/add', getReqBody);
router.get('/api/applicants', getApplicantsApi);
router.get('/api/applicants/:id', getApplicantByIdApi);
router.post('/api/applicants/:id/:section', updateApplicantSectionApi);
router.delete('/api/applicants/:id', deleteApplicantApi);

export default router;
```

**Learning Point:**
- `router.get('/applicants/:id/edit')` → `:id` is a parameter extracted from the URL.
- The controller receives `req.params.id`.

### Step 2: Write Controllers

**File: controllers/applicantControllers.js**

A controller is a function that receives a request and sends a response.

```javascript
import {
    createApplicant,
    deleteApplicantById,
    fetchConfig,
    getApplicantById,
    getApplicantsList,
    updateApplicantSection,
} from "../services/applicantServices.js";

// Redirect
export async function redirectHome(req, res) {
    res.redirect('/form')
}

// Render pages
export async function renderForm(req, res){
    res.render('form');
}

export async function renderApplicantsPage(req, res) {
    res.render("applicants");
}

export async function renderEditPage(req, res) {
    res.render("edit", { applicantId: req.params.id });
}

// API: Get config for dynamic form
export async function getFormConfig(req,res) {
    const data = await fetchConfig();
    res.json(data);
}

// API: Submit new application
export async function getReqBody(req,res) {
    try {
        const result = await createApplicant(req.body);
        res.status(201).json({
            message: "Application submitted successfully",
            applicantId: result.applicantId,
        });
    } catch (error) {
        const message = error?.message || "Unable to submit application";
        res.status(500).json({ message });
    }
}

// API: Get all applicants
export async function getApplicantsApi(req, res) {
    try {
        const data = await getApplicantsList();
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch applicants" });
    }
}

// API: Get one applicant
export async function getApplicantByIdApi(req, res) {
    try {
        const applicantId = Number(req.params.id);
        const applicant = await getApplicantById(applicantId);

        if (!applicant) {
            res.status(404).json({ message: "Applicant not found" });
            return;
        }

        res.json(applicant);
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch applicant" });
    }
}

// API: Update one section
export async function updateApplicantSectionApi(req, res) {
    const allowedSections = [
        "basic", "address", "education", "work",
        "languages", "technologies", "preferences",
    ];

    const section = req.params.section;
    if (!allowedSections.includes(section)) {
        res.status(400).json({ message: "Invalid section" });
        return;
    }

    const sectionData = req.body || {};
    const validationMessage = validateSectionData(section, sectionData);

    if (validationMessage) {
        res.status(400).json({ message: validationMessage });
        return;
    }

    try {
        const applicantId = Number(req.params.id);
        await updateApplicantSection(applicantId, section, sectionData);
        res.json({ message: `${section} updated successfully` });
    } catch (error) {
        res.status(500).json({ message: `Unable to update ${section}` });
    }
}

// API: Delete applicant
export async function deleteApplicantApi(req, res) {
    try {
        const applicantId = Number(req.params.id);
        const affectedRows = await deleteApplicantById(applicantId);

        if (!affectedRows) {
            res.status(404).json({ message: "Applicant not found" });
            return;
        }

        res.json({ message: "Applicant deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Unable to delete applicant" });
    }
}

// Validation helper
function validateSectionData(section, data) {
    if (section === "basic") {
        if (!data.first_name || !data.last_name || !data.email || !data.phone_number) {
            return "First name, last name, email and phone number are required";
        }
        return "";
    }

    if (section === "address") {
        if (!data.address_1 || !data.city || !data.state || !data.zip_code) {
            return "Address 1, city, state and zip code are required";
        }
        return "";
    }

    if (["education", "work", "languages", "technologies"].includes(section)) {
        if (!Array.isArray(data.records)) {
            return "Records must be sent as an array";
        }
        return "";
    }

    if (section === "preferences") {
        if (!data.pref_location_1 || !data.notice_period_days || !data.expected_ctc || !data.current_ctc || !data.department) {
            return "Required fields missing in preferences";
        }
        return "";
    }

    return "";
}
```

**Learning Point: Error Handling**
- Try/catch blocks catch errors so your app doesn't crash.
- Always return a JSON response with a message explaining what went wrong.
- Use correct HTTP status codes: 200 (ok), 201 (created), 400 (bad request), 404 (not found), 500 (server error).

### Step 3: Write Services

**File: services/applicantServices.js (excerpt)**

A service contains the SQL logic and business rules.

```javascript
import { getConnection } from "../config/db.js";

// READ: Get all applicants
export async function getApplicantsList() {
  const connection = await getConnection();
  try {
    const [rows] = await connection.query(
      `SELECT applicant_id, first_name, last_name, designation, email, phone_number, created_at
       FROM applicant_details
       ORDER BY applicant_id DESC`,
    );
    return rows;
  } finally {
    connection.release();
  }
}

// READ: Get one applicant with all sections
export async function getApplicantById(applicantId) {
  const connection = await getConnection();
  try {
    const [basicRows] = await connection.query(
      `SELECT applicant_id, first_name, last_name, designation, email, phone_number, gender, relationship_status, date_of_birth
       FROM applicant_details
       WHERE applicant_id = ?`,
      [applicantId],
    );

    if (!basicRows.length) {
      return null;
    }

    const [addressRows] = await connection.query(
      `SELECT address_1, address_2, city, state, zip_code
       FROM applicant_addresses
       WHERE applicant_id = ?
       LIMIT 1`,
      [applicantId],
    );

    // ... fetch education, work, languages, technologies, preferences similarly ...

    return {
      basic: basicRows[0],
      address: addressRows[0] || null,
      education: educationRows,
      work: workRows,
      languages: languageRows,
      technologies: techRows,
      preferences: preferenceRows[0] || null,
    };
  } finally {
    connection.release();
  }
}

// UPDATE: One section at a time
export async function updateApplicantSection(applicantId, section, sectionData) {
  const connection = await getConnection();

  try {
    await connection.beginTransaction();

    if (section === "basic") {
      await connection.execute(
        `UPDATE applicant_details
         SET first_name = ?, last_name = ?, designation = ?, email = ?, phone_number = ?, gender = ?, relationship_status = ?, date_of_birth = ?
         WHERE applicant_id = ?`,
        [
          sectionData.first_name,
          sectionData.last_name,
          sectionData.designation,
          sectionData.email,
          sectionData.phone_number,
          sectionData.gender,
          sectionData.relationship_status,
          sectionData.date_of_birth,
          applicantId,
        ],
      );
    }

    if (section === "education") {
      // Delete old records and insert new ones
      await connection.execute(
        `DELETE FROM education_records WHERE applicant_id = ?`,
        [applicantId],
      );

      const records = Array.isArray(sectionData.records) ? sectionData.records : [];
      for (const row of records) {
        if (row.course_name && row.passing_year && row.board_university && row.result_percentage) {
          await connection.execute(
            `INSERT INTO education_records (applicant_id, course_name, passing_year, board_university, result_percentage)
             VALUES (?, ?, ?, ?, ?)`,
            [applicantId, row.course_name, row.passing_year, row.board_university, Number(row.result_percentage)],
          );
        }
      }
    }

    // ... handle other sections similarly ...

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// DELETE
export async function deleteApplicantById(applicantId) {
  const connection = await getConnection();
  try {
    const [result] = await connection.execute(
      `DELETE FROM applicant_details WHERE applicant_id = ?`,
      [applicantId],
    );
    return result.affectedRows; // Foreign key cascade deletes child records automatically
  } finally {
    connection.release();
  }
}
```

**Learning Point: Transactions**
- `beginTransaction()` starts a transaction.
- If any SQL fails, `rollback()` undoes all changes.
- If all SQL succeeds, `commit()` saves all changes.
- This prevents partial updates where some tables are updated but others aren't.

---

## Part 4: Frontend - Create Form

### Step 1: Create Form HTML

**File: views/form.ejs**

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Job Application Form</title>
    <link rel="stylesheet" href="/style.css">
</head>
<body onload="fetchFields()">
    <div id="title">
        <h3>Job Application Form</h3>
        <a href="/applicants">View Applicants</a>
    </div>

    <form METHOD="POST" action="/form/add" id="jobapplication-form">
        <fieldset id="section-basic">
            <legend>Basic Details</legend>

            <div class="form-row">
                <div class="input-group">
                    <label for="first_name">First Name:</label>
                    <input type="text" id="first_name" name="first_name" />
                </div>
                <div class="input-group">
                    <label for="last_name">Last Name:</label>
                    <input type="text" id="last_name" name="last_name" />
                </div>
            </div>

            <!-- More sections: education, work, languages, technologies, preferences -->

        </fieldset>

        <div class="btn-group">
            <input type="reset" value="Reset Form">
            <input type="submit" value="Submit Application">
        </div>
    </form>

    <script src="/script.js"></script>
</body>
</html>
```

### Step 2: Create Form Script

**File: public/script.js (excerpt)**

```javascript
async function fetchFields() {
  // Load config from backend
  const response = await fetch("/fetchconfig");
  const data = await response.json();

  // Process each field and render as select/radio/checkbox based on type
  data.inputs.forEach((field) => {
    if (field.html_type === "select") {
      const options = data.options.filter((opt) => opt.input_id === field.id);
      const html = createSelect(field.html_name, field.html_id, options);
      document.getElementById(field.html_id + "Div").insertAdjacentHTML("beforeend", html);
    }
    if (field.html_type === "radio") {
      const options = data.options.filter((opt) => opt.input_id === field.id);
      const html = createRadio(field.html_name, options);
      document.getElementById(field.html_id + "Div").insertAdjacentHTML("beforeend", html);
    }
  });
}

function createSelect(name, id, options) {
  let html = `<select name='${name}' id='${id}'><option value="" selected disabled>Select ${name}</option>`;
  options.forEach((opt) => {
    html += `<option value='${opt.html_value}'>${opt.html_label}</option>`;
  });
  html += `</select>`;
  return html;
}

function createRadio(name, options) {
  let html = ``;
  options.forEach((opt) => {
    html += `<input type='radio' name='${name}' value='${opt.html_value}' id='${opt.html_value}'>
             <label for='${opt.html_value}'>${opt.html_label}</label>`;
  });
  return html;
}
```

**Learning Point: Dynamic Rendering**
- Instead of hardcoding dropdown options in HTML, fetch them from the database.
- The form renders different input types (select, radio, checkbox) based on database config.
- This means you can add new options without changing the code.

---

## Part 5: Frontend - Edit Page

### Step 1: Create Edit View with Tabs

**File: views/edit.ejs**

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Edit Applicant</title>
    <link rel="stylesheet" href="/style.css">
</head>
<body data-applicant-id="<%= applicantId %>">
    <div class="page-header">
        <h2>Edit Applicant #<%= applicantId %></h2>
        <div class="header-actions">
            <a href="/applicants">Back to List</a>
        </div>
    </div>

    <div class="tabs" id="edit-tabs">
        <button type="button" class="tab-btn active" data-tab="basic">Basic</button>
        <button type="button" class="tab-btn" data-tab="address">Address</button>
        <button type="button" class="tab-btn" data-tab="education">Education</button>
        <button type="button" class="tab-btn" data-tab="work">Work</button>
        <button type="button" class="tab-btn" data-tab="preferences">Preferences</button>
    </div>

    <section class="tab-panel active" data-panel="basic">
        <h3>Basic Details</h3>
        <div class="form-row">
            <div class="input-group">
                <label>First Name</label>
                <input id="basic_first_name" type="text" />
            </div>
            <div class="input-group">
                <label>Last Name</label>
                <input id="basic_last_name" type="text" />
            </div>
        </div>
        <div class="section-actions">
            <button type="button" onclick="saveCurrentSection('basic')">Save</button>
            <button type="button" onclick="saveAndNext('basic')">Save and Next</button>
        </div>
    </section>

    <!-- More tabs for address, education, work, preferences -->

    <div id="status-box"></div>

    <script src="/edit.js"></script>
</body>
</html>
```

### Step 2: Create Edit Script

**File: public/edit.js**

```javascript
const applicantId = Number(document.body.dataset.applicantId);
const sectionOrder = ["basic", "address", "education", "work", "languages", "technologies", "preferences"];

function showStatus(message, isError = false) {
  const box = document.getElementById("status-box");
  box.textContent = message;
  box.style.color = isError ? "#b00020" : "#0a7f2e";
}

function setActiveTab(sectionName) {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === sectionName);
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === sectionName);
  });
}

function nextSection(currentSection) {
  const index = sectionOrder.indexOf(currentSection);
  if (index >= 0 && index < sectionOrder.length - 1) {
    setActiveTab(sectionOrder[index + 1]);
  }
}

// Collect form data from current tab
function collectSectionData(section) {
  if (section === "basic") {
    return {
      first_name: document.getElementById("basic_first_name").value.trim(),
      last_name: document.getElementById("basic_last_name").value.trim(),
      email: document.getElementById("basic_email").value.trim(),
      phone_number: document.getElementById("basic_phone").value.trim(),
      gender: document.getElementById("basic_gender").value,
      relationship_status: document.getElementById("basic_relationship_status").value,
      date_of_birth: document.getElementById("basic_dob").value,
    };
  }

  if (section === "education") {
    const records = [];
    document.querySelectorAll("#education_rows tr").forEach((tr) => {
      records.push({
        course_name: tr.querySelector(".edu_course_name").value.trim(),
        passing_year: tr.querySelector(".edu_passing_year").value,
        board_university: tr.querySelector(".edu_board_university").value.trim(),
        result_percentage: tr.querySelector(".edu_result_percentage").value,
      });
    });
    return { records };
  }

  // ... handle other sections ...
  return {};
}

// Save current section
async function saveCurrentSection(section) {
  try {
    const sectionData = collectSectionData(section);

    const response = await fetch(`/api/applicants/${applicantId}/${section}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sectionData),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      showStatus(result.message || `Unable to save ${section}`, true);
      return false;
    }

    showStatus(result.message || `${section} saved successfully`);
    return true;
  } catch (error) {
    showStatus(`Network error while saving ${section}`, true);
    return false;
  }
}

// Save and move to next tab
async function saveAndNext(section) {
  const success = await saveCurrentSection(section);
  if (success) {
    nextSection(section);
  }
}

// Load applicant data from API
async function loadApplicant() {
  try {
    const response = await fetch(`/api/applicants/${applicantId}`);
    if (!response.ok) {
      showStatus("Unable to load applicant", true);
      return;
    }

    const data = await response.json();

    // Fill basic section
    document.getElementById("basic_first_name").value = data.basic?.first_name || "";
    document.getElementById("basic_last_name").value = data.basic?.last_name || "";
    // ... fill other fields ...

    // Add education rows from database
    const educationRows = data.education || [];
    if (!educationRows.length) {
      addEducationRow();
    } else {
      educationRows.forEach((row) => addEducationRow(row));
    }

    // ... populate other sections similarly ...
  } catch (error) {
    showStatus("Network error while loading applicant", true);
  }
}

// Initialize
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveTab(btn.dataset.tab);
  });
});

window.saveCurrentSection = saveCurrentSection;
window.saveAndNext = saveAndNext;

loadApplicant();
```

**Learning Point: Section-Wise Save**
- Each tab collects and saves only its data.
- The user never loses progress from other tabs.
- The server only needs to update the relevant table.

---

## Part 6: Testing Your Work

### Manual Testing Checklist

**Create Flow**
- [ ] Open /form
- [ ] Fill in basic details
- [ ] Fill in multiple education rows and add/remove rows
- [ ] Fill in work experience
- [ ] Fill in languages and technologies with checkboxes
- [ ] Submit the form
- [ ] Check the database to confirm all tables have records

**Read Flow**
- [ ] Open /applicants
- [ ] Verify the list shows all submitted applications
- [ ] Click "Edit" on one applicant

**Update Flow**
- [ ] In the edit page, change basic details and click "Save"
- [ ] Verify the status shows "Basic saved successfully"
- [ ] Change education rows and click "Save and Next"
- [ ] Verify you move to the next tab
- [ ] Refresh the page and verify changes persisted

**Delete Flow**
- [ ] In /applicants, click "Delete" on an applicant
- [ ] Verify the applicant is removed from the list
- [ ] Check the database; all related records should be gone

### Example Test Case

```
Test: Create and update an applicant

1. POST /form/add with:
   {
     "first_name": "John",
     "last_name": "Doe",
     "email": "john@example.com",
     ...
   }
   Expected: 201 status, applicantId returned

2. GET /api/applicants/:id
   Expected: All sections loaded

3. POST /api/applicants/:id/basic with:
   {
     "first_name": "Jane",
     ...
   }
   Expected: 200 status, data updated

4. GET /api/applicants/:id
   Expected: first_name is now "Jane"

5. DELETE /api/applicants/:id
   Expected: Applicant and all records deleted
```

---

## Key Lessons

### 1. Database Design Comes First
- Think about your data before writing code.
- Use foreign keys to prevent orphan records.
- Use CASCADE to keep things clean.

### 2. Separation of Concerns
- Routes define URLs.
- Controllers handle HTTP.
- Services handle SQL.
- Views handle HTML.
- Scripts handle user interactions.

Changes in one layer don't break others.

### 3. Transactions Prevent Partial Updates
- If your form writes to 5 tables, all 5 must succeed.
- If one fails, rollback all.

### 4. Field Names Are Contracts
- If your form sends `first_name`, the database column must be `first_name`.
- If the request JSON key is `first_name`, the HTML input name must be `first_name`.
- Mismatches cause silent failures.

### 5. Section-Wise Updates Are Safer
- Don't require users to fill the entire form to save progress.
- Update one section at a time.
- Delete old rows and insert new rows for repeating sections.

### 6. Validation Is Crucial
- Validate on the server, not just the browser.
- Return clear error messages.
- Let errors prevent bad data from reaching the database.

### 7. Error Handling Makes Apps Reliable
- Use try/catch to catch mistakes.
- Return JSON with error messages.
- Use appropriate HTTP status codes.

### 8. Connection Pooling Saves Resources
- Don't create a new database connection for each request.
- Reuse connections from a pool.
- Always release connections after use.

---

## Next Steps to Extend This Project

1. **Add Search**: Add a search box in the applicants list.
2. **Add Pagination**: Show 10 applicants per page.
3. **Add Filters**: Filter by designation, location, or date range.
4. **Add Reports**: Show statistics like average salary, total applicants, etc.
5. **Add Authentication**: Let only admins edit or delete applicants.
6. **Add File Upload**: Allow users to upload resume/CV.
7. **Add Email Notifications**: Send email when an applicant is created or updated.

---

## Common Mistakes to Avoid

1. **Hardcoding URLs**: Don't hardcode `http://localhost:3001`. Use relative paths.
2. **Forgetting Connection Release**: Always call `connection.release()` in finally.
3. **No Error Handling**: Always use try/catch.
4. **Duplicate Field Names**: Ensure <input name> matches the request JSON key.
5. **No Validation**: Always validate before SQL.
6. **Skipping Transactions**: Use transactions when writing to multiple tables.
7. **Ignoring Foreign Keys**: Use foreign keys to maintain data integrity.

---

## Conclusion

You now have a full-stack application that demonstrates:
- Database design with relationships.
- Backend architecture with layers.
- Frontend interaction with tabs and validation.
- CRUD operations.
- Error handling.
- Clean, beginner-friendly code.

Use this project as a foundation for larger applications. Extend it, break it, fix it, and learn.
