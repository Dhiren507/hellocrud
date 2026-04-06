import { getConnection } from "../config/db.js";

export async function fetchConfig() {
  const connection = await getConnection();
  try {
    const [inputs] = await connection.query("SELECT * FROM input_master");
    const [options] = await connection.query("SELECT * FROM option_master");

    return {
      inputs,
      options,
    };
  } finally {
    connection.release();
  }
}

export async function createApplicant(formBody) {
  const connection = await getConnection();
  let step = "applicant_details";

  try {
    await connection.beginTransaction();

    console.log("[CRUD] Step:", step);
    const [result] = await connection.execute(
      `INSERT INTO applicant_details (first_name, last_name, designation, email, phone_number, gender, relationship_status, date_of_birth) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        formBody.first_name,
        formBody.last_name,
        formBody.designation,
        formBody.email,
        formBody.phone_number,
        formBody.gender,
        formBody.relationship_status,
        formBody.dob,
      ],
    );
    const applicantId = result.insertId;

    step = "applicant_addresses";
    console.log("[CRUD] Step:", step);
    await connection.execute(
      `INSERT INTO applicant_addresses (applicant_id, address_1, address_2, city, state, zip_code) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        applicantId,
        formBody.address_1,
        formBody.address_2 || null,
        formBody.city,
        formBody.state,
        formBody.zip_code,
      ],
    );

    step = "education_records";
    console.log("[CRUD] Step:", step);
    if (formBody.degree && Array.isArray(formBody.degree)) {
      for (let i = 0; i < formBody.degree.length; i++) {
        let degree = formBody.degree[i];
        let passingYear = formBody.year_of_passing[i];
        let board_university = formBody.board_university[i];
        let result = formBody.result[i];

        if (degree && passingYear && board_university && result) {
          await connection.execute(
            `INSERT INTO education_records (applicant_id, course_name, passing_year, board_university, result_percentage) VALUES (?, ?, ?, ?, ?)`,
            [
              applicantId,
              degree,
              passingYear,
              board_university,
              parseFloat(result),
            ],
          );
        }
      }
    }

    step = "work_experiences";
    console.log("[CRUD] Step:", step);
    if (formBody.company_name && Array.isArray(formBody.company_name)) {
      for (let i = 0; i < formBody.company_name.length; i++) {
        let companyName = formBody.company_name[i];
        let jobTitle = formBody.job_title[i];
        let startDate = formBody.start_date[i];
        let salary = formBody.salary[i];
        let endDate = formBody.end_date[i];
        let leavingReason = formBody.description[i];

        if (
          companyName &&
          jobTitle &&
          startDate &&
          endDate &&
          salary &&
          leavingReason
        ) {
          await connection.execute(
            `INSERT INTO work_experiences (applicant_id, company_name, designation, from_date, to_date, package, leaving_reason) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              applicantId,
              companyName,
              jobTitle,
              startDate,
              endDate,
              parseFloat(salary),
              leavingReason,
            ],
          );
        }
      }
    }

    step = "languages_known";
    console.log("[CRUD] Step:", step);
    if (formBody.languages_known && Array.isArray(formBody.languages_known)) {
      for (const lang of formBody.languages_known) {
        const langId = lang.toLowerCase();
        const canRead = formBody[`read_${langId}`] === "on";
        const canWrite = formBody[`write_${langId}`] === "on";
        const canSpeak = formBody[`speak_${langId}`] === "on";
        await connection.execute(
          `INSERT INTO languages_known (applicant_id, language_name, can_read, can_write, can_speak) VALUES (?, ?, ?, ?, ?)`,
          [applicantId, lang, canRead, canWrite, canSpeak],
        );
      }
    }

    step = "technologies_known";
    console.log("[CRUD] Step:", step);
    if (formBody.tech_known && Array.isArray(formBody.tech_known)) {
      for (const tech of formBody.tech_known) {
        const techId = tech.toLowerCase().replace(/\./g, "").replace(/ /g, "");
        const level = formBody[`level_${techId}`];
        if (level) {
          await connection.execute(
            `INSERT INTO technologies_known (applicant_id, tech_name, proficiency_level) VALUES (?, ?, ?)`,
            [applicantId, tech, level],
          );
        }
      }
    }

    step = "applicant_preferences";
    console.log("[CRUD] Step:", step);
    const insertIntoApplicantPreferences =
      "INSERT into applicant_preferences(applicant_id,pref_location_1,pref_location_2,pref_location_3,notice_period_days,expected_ctc,current_ctc,department) values(?,?,?,?,?,?,?,?)";
    await connection.query(insertIntoApplicantPreferences, [
      applicantId,
      formBody.lp1,
      formBody.lp2,
      formBody.lp3,
      parseInt(formBody["notice_period_days"]),
      parseFloat(formBody["expected_ctc"]),
      parseFloat(formBody["current_ctc"]),
      formBody.department,
    ]);

    await connection.commit();
    return { applicantId };
  } catch (error) {
    await connection.rollback();
    console.error("[CRUD] Error during step:", step, error);
    throw new Error(`Error submitting application at step: ${step}`);
  } finally {
    connection.release();
  }
}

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

    const [educationRows] = await connection.query(
      `SELECT course_name, passing_year, board_university, result_percentage
       FROM education_records
       WHERE applicant_id = ?
       ORDER BY education_id ASC`,
      [applicantId],
    );

    const [workRows] = await connection.query(
      `SELECT company_name, designation, from_date, to_date, package, leaving_reason
       FROM work_experiences
       WHERE applicant_id = ?
       ORDER BY work_exp_id ASC`,
      [applicantId],
    );

    const [languageRows] = await connection.query(
      `SELECT language_name, can_read, can_write, can_speak
       FROM languages_known
       WHERE applicant_id = ?
       ORDER BY language_id ASC`,
      [applicantId],
    );

    const [techRows] = await connection.query(
      `SELECT tech_name, proficiency_level
       FROM technologies_known
       WHERE applicant_id = ?
       ORDER BY technology_id ASC`,
      [applicantId],
    );

    const [preferenceRows] = await connection.query(
      `SELECT pref_location_1, pref_location_2, pref_location_3, notice_period_days, expected_ctc, current_ctc, department
       FROM applicant_preferences
       WHERE applicant_id = ?
       LIMIT 1`,
      [applicantId],
    );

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

export async function updateApplicantSection(applicantId, section, payload) {
  const connection = await getConnection();

  try {
    await connection.beginTransaction();

    if (section === "basic") {
      await connection.execute(
        `UPDATE applicant_details
         SET first_name = ?, last_name = ?, designation = ?, email = ?, phone_number = ?, gender = ?, relationship_status = ?, date_of_birth = ?
         WHERE applicant_id = ?`,
        [
          payload.first_name,
          payload.last_name,
          payload.designation,
          payload.email,
          payload.phone_number,
          payload.gender,
          payload.relationship_status,
          payload.date_of_birth,
          applicantId,
        ],
      );
    }

    if (section === "address") {
      const [result] = await connection.execute(
        `UPDATE applicant_addresses
         SET address_1 = ?, address_2 = ?, city = ?, state = ?, zip_code = ?
         WHERE applicant_id = ?`,
        [
          payload.address_1,
          payload.address_2 || null,
          payload.city,
          payload.state,
          payload.zip_code,
          applicantId,
        ],
      );

      if (!result.affectedRows) {
        await connection.execute(
          `INSERT INTO applicant_addresses (applicant_id, address_1, address_2, city, state, zip_code)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            applicantId,
            payload.address_1,
            payload.address_2 || null,
            payload.city,
            payload.state,
            payload.zip_code,
          ],
        );
      }
    }

    if (section === "education") {
      await connection.execute(
        `DELETE FROM education_records WHERE applicant_id = ?`,
        [applicantId],
      );

      const records = Array.isArray(payload.records) ? payload.records : [];
      for (const row of records) {
        if (
          row.course_name &&
          row.passing_year &&
          row.board_university &&
          row.result_percentage
        ) {
          await connection.execute(
            `INSERT INTO education_records (applicant_id, course_name, passing_year, board_university, result_percentage)
             VALUES (?, ?, ?, ?, ?)`,
            [
              applicantId,
              row.course_name,
              row.passing_year,
              row.board_university,
              Number(row.result_percentage),
            ],
          );
        }
      }
    }

    if (section === "work") {
      await connection.execute(
        `DELETE FROM work_experiences WHERE applicant_id = ?`,
        [applicantId],
      );

      const records = Array.isArray(payload.records) ? payload.records : [];
      for (const row of records) {
        if (
          row.company_name &&
          row.designation &&
          row.from_date &&
          row.to_date &&
          row.package &&
          row.leaving_reason
        ) {
          await connection.execute(
            `INSERT INTO work_experiences (applicant_id, company_name, designation, from_date, to_date, package, leaving_reason)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              applicantId,
              row.company_name,
              row.designation,
              row.from_date,
              row.to_date,
              Number(row.package),
              row.leaving_reason,
            ],
          );
        }
      }
    }

    if (section === "languages") {
      await connection.execute(`DELETE FROM languages_known WHERE applicant_id = ?`, [
        applicantId,
      ]);

      const records = Array.isArray(payload.records) ? payload.records : [];
      for (const row of records) {
        if (row.language_name) {
          await connection.execute(
            `INSERT INTO languages_known (applicant_id, language_name, can_read, can_write, can_speak)
             VALUES (?, ?, ?, ?, ?)`,
            [
              applicantId,
              row.language_name,
              row.can_read ? 1 : 0,
              row.can_write ? 1 : 0,
              row.can_speak ? 1 : 0,
            ],
          );
        }
      }
    }

    if (section === "technologies") {
      await connection.execute(
        `DELETE FROM technologies_known WHERE applicant_id = ?`,
        [applicantId],
      );

      const records = Array.isArray(payload.records) ? payload.records : [];
      for (const row of records) {
        if (row.tech_name && row.proficiency_level) {
          await connection.execute(
            `INSERT INTO technologies_known (applicant_id, tech_name, proficiency_level)
             VALUES (?, ?, ?)`,
            [applicantId, row.tech_name, row.proficiency_level],
          );
        }
      }
    }

    if (section === "preferences") {
      const [result] = await connection.execute(
        `UPDATE applicant_preferences
         SET pref_location_1 = ?, pref_location_2 = ?, pref_location_3 = ?, notice_period_days = ?, expected_ctc = ?, current_ctc = ?, department = ?
         WHERE applicant_id = ?`,
        [
          payload.pref_location_1,
          payload.pref_location_2 || null,
          payload.pref_location_3 || null,
          Number(payload.notice_period_days),
          Number(payload.expected_ctc),
          Number(payload.current_ctc),
          payload.department,
          applicantId,
        ],
      );

      if (!result.affectedRows) {
        await connection.execute(
          `INSERT INTO applicant_preferences (applicant_id, pref_location_1, pref_location_2, pref_location_3, notice_period_days, expected_ctc, current_ctc, department)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            applicantId,
            payload.pref_location_1,
            payload.pref_location_2 || null,
            payload.pref_location_3 || null,
            Number(payload.notice_period_days),
            Number(payload.expected_ctc),
            Number(payload.current_ctc),
            payload.department,
          ],
        );
      }
    }

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteApplicantById(applicantId) {
  const connection = await getConnection();
  try {
    const [result] = await connection.execute(
      `DELETE FROM applicant_details WHERE applicant_id = ?`,
      [applicantId],
    );

    return result.affectedRows;
  } finally {
    connection.release();
  }
}
