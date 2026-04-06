const applicantId = Number(document.body.dataset.applicantId);
const sectionOrder = [
  "basic",
  "address",
  "education",
  "work",
  "languages",
  "technologies",
  "preferences",
];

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

function createRowDeleteButton() {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Remove";
  btn.addEventListener("click", () => {
    btn.closest("tr").remove();
  });
  return btn;
}

function addEducationRow(row = {}) {
  const body = document.getElementById("education_rows");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="edu_course_name" value="${row.course_name || ""}" /></td>
    <td><input type="number" class="edu_passing_year" value="${row.passing_year || ""}" /></td>
    <td><input type="text" class="edu_board_university" value="${row.board_university || ""}" /></td>
    <td><input type="number" class="edu_result_percentage" value="${row.result_percentage || ""}" /></td>
    <td class="action-cell"></td>
  `;
  tr.querySelector(".action-cell").appendChild(createRowDeleteButton());
  body.appendChild(tr);
}

function addWorkRow(row = {}) {
  const body = document.getElementById("work_rows");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="work_company_name" value="${row.company_name || ""}" /></td>
    <td><input type="text" class="work_designation" value="${row.designation || ""}" /></td>
    <td><input type="date" class="work_from_date" value="${formatDate(row.from_date)}" /></td>
    <td><input type="date" class="work_to_date" value="${formatDate(row.to_date)}" /></td>
    <td><input type="number" class="work_package" value="${row.package || ""}" /></td>
    <td><input type="text" class="work_leaving_reason" value="${row.leaving_reason || ""}" /></td>
    <td class="action-cell"></td>
  `;
  tr.querySelector(".action-cell").appendChild(createRowDeleteButton());
  body.appendChild(tr);
}

function addLanguageRow(row = {}) {
  const body = document.getElementById("language_rows");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="lang_name" value="${row.language_name || ""}" /></td>
    <td><input type="checkbox" class="lang_read" ${row.can_read ? "checked" : ""} /></td>
    <td><input type="checkbox" class="lang_write" ${row.can_write ? "checked" : ""} /></td>
    <td><input type="checkbox" class="lang_speak" ${row.can_speak ? "checked" : ""} /></td>
    <td class="action-cell"></td>
  `;
  tr.querySelector(".action-cell").appendChild(createRowDeleteButton());
  body.appendChild(tr);
}

function addTechnologyRow(row = {}) {
  const body = document.getElementById("technology_rows");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="tech_name" value="${row.tech_name || ""}" /></td>
    <td>
      <select class="tech_level">
        <option value="">Select Level</option>
        <option value="beginner" ${row.proficiency_level === "beginner" ? "selected" : ""}>Beginner</option>
        <option value="intermediate" ${row.proficiency_level === "intermediate" ? "selected" : ""}>Intermediate</option>
        <option value="advanced" ${row.proficiency_level === "advanced" ? "selected" : ""}>Advanced</option>
      </select>
    </td>
    <td class="action-cell"></td>
  `;
  tr.querySelector(".action-cell").appendChild(createRowDeleteButton());
  body.appendChild(tr);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function fillBasic(data) {
  document.getElementById("basic_first_name").value = data.first_name || "";
  document.getElementById("basic_last_name").value = data.last_name || "";
  document.getElementById("basic_designation").value = data.designation || "";
  document.getElementById("basic_email").value = data.email || "";
  document.getElementById("basic_phone").value = data.phone_number || "";
  document.getElementById("basic_gender").value = data.gender || "";
  document.getElementById("basic_relationship_status").value = data.relationship_status || "";
  document.getElementById("basic_dob").value = formatDate(data.date_of_birth);
}

function fillAddress(data) {
  if (!data) return;
  document.getElementById("address_1").value = data.address_1 || "";
  document.getElementById("address_2").value = data.address_2 || "";
  document.getElementById("address_city").value = data.city || "";
  document.getElementById("address_state").value = data.state || "";
  document.getElementById("address_zip_code").value = data.zip_code || "";
}

function fillPreferences(data) {
  if (!data) return;
  document.getElementById("pref_location_1").value = data.pref_location_1 || "";
  document.getElementById("pref_location_2").value = data.pref_location_2 || "";
  document.getElementById("pref_location_3").value = data.pref_location_3 || "";
  document.getElementById("pref_notice_period_days").value = data.notice_period_days || "";
  document.getElementById("pref_expected_ctc").value = data.expected_ctc || "";
  document.getElementById("pref_current_ctc").value = data.current_ctc || "";
  document.getElementById("pref_department").value = data.department || "";
}

function collectSectionData(section) {
  if (section === "basic") {
    return {
      first_name: document.getElementById("basic_first_name").value.trim(),
      last_name: document.getElementById("basic_last_name").value.trim(),
      designation: document.getElementById("basic_designation").value.trim(),
      email: document.getElementById("basic_email").value.trim(),
      phone_number: document.getElementById("basic_phone").value.trim(),
      gender: document.getElementById("basic_gender").value,
      relationship_status: document.getElementById("basic_relationship_status").value,
      date_of_birth: document.getElementById("basic_dob").value,
    };
  }

  if (section === "address") {
    return {
      address_1: document.getElementById("address_1").value.trim(),
      address_2: document.getElementById("address_2").value.trim(),
      city: document.getElementById("address_city").value.trim(),
      state: document.getElementById("address_state").value.trim(),
      zip_code: document.getElementById("address_zip_code").value.trim(),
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

  if (section === "work") {
    const records = [];
    document.querySelectorAll("#work_rows tr").forEach((tr) => {
      records.push({
        company_name: tr.querySelector(".work_company_name").value.trim(),
        designation: tr.querySelector(".work_designation").value.trim(),
        from_date: tr.querySelector(".work_from_date").value,
        to_date: tr.querySelector(".work_to_date").value,
        package: tr.querySelector(".work_package").value,
        leaving_reason: tr.querySelector(".work_leaving_reason").value.trim(),
      });
    });
    return { records };
  }

  if (section === "languages") {
    const records = [];
    document.querySelectorAll("#language_rows tr").forEach((tr) => {
      records.push({
        language_name: tr.querySelector(".lang_name").value.trim(),
        can_read: tr.querySelector(".lang_read").checked,
        can_write: tr.querySelector(".lang_write").checked,
        can_speak: tr.querySelector(".lang_speak").checked,
      });
    });
    return { records };
  }

  if (section === "technologies") {
    const records = [];
    document.querySelectorAll("#technology_rows tr").forEach((tr) => {
      records.push({
        tech_name: tr.querySelector(".tech_name").value.trim(),
        proficiency_level: tr.querySelector(".tech_level").value,
      });
    });
    return { records };
  }

  if (section === "preferences") {
    return {
      pref_location_1: document.getElementById("pref_location_1").value.trim(),
      pref_location_2: document.getElementById("pref_location_2").value.trim(),
      pref_location_3: document.getElementById("pref_location_3").value.trim(),
      notice_period_days: document.getElementById("pref_notice_period_days").value,
      expected_ctc: document.getElementById("pref_expected_ctc").value,
      current_ctc: document.getElementById("pref_current_ctc").value,
      department: document.getElementById("pref_department").value.trim(),
    };
  }

  return {};
}

async function saveCurrentSection(section) {
  try {
    const sectionData = collectSectionData(section);

    const response = await fetch(`/api/applicants/${applicantId}/${section}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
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

async function saveAndNext(section) {
  const success = await saveCurrentSection(section);
  if (success) {
    nextSection(section);
  }
}

async function loadApplicant() {
  try {
    const response = await fetch(`/api/applicants/${applicantId}`);
    if (!response.ok) {
      showStatus("Unable to load applicant", true);
      return;
    }

    const data = await response.json();

    fillBasic(data.basic || {});
    fillAddress(data.address || {});
    fillPreferences(data.preferences || {});

    const educationRows = data.education || [];
    if (!educationRows.length) {
      addEducationRow();
    } else {
      educationRows.forEach((row) => addEducationRow(row));
    }

    const workRows = data.work || [];
    if (!workRows.length) {
      addWorkRow();
    } else {
      workRows.forEach((row) => addWorkRow(row));
    }

    const languageRows = data.languages || [];
    if (!languageRows.length) {
      addLanguageRow();
    } else {
      languageRows.forEach((row) => addLanguageRow(row));
    }

    const technologyRows = data.technologies || [];
    if (!technologyRows.length) {
      addTechnologyRow();
    } else {
      technologyRows.forEach((row) => addTechnologyRow(row));
    }
  } catch (error) {
    showStatus("Network error while loading applicant", true);
  }
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveTab(btn.dataset.tab);
  });
});

window.saveCurrentSection = saveCurrentSection;
window.saveAndNext = saveAndNext;
window.addEducationRow = addEducationRow;
window.addWorkRow = addWorkRow;
window.addLanguageRow = addLanguageRow;
window.addTechnologyRow = addTechnologyRow;

loadApplicant();
