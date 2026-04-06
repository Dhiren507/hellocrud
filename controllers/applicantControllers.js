import {
    createApplicant,
    deleteApplicantById,
    fetchConfig,
    getApplicantById,
    getApplicantsList,
    updateApplicantSection,
} from "../services/applicantServices.js";

export async function redirectHome(req,res) {
    res.redirect('/form')
}

export async function renderForm(req,res){
    res.render('form');
}

export async function renderApplicantsPage(req, res) {
    res.render("applicants");
}

export async function renderEditPage(req, res) {
    res.render("edit", { applicantId: req.params.id });
}

export async function getFormConfig(req,res) {
    const data = await fetchConfig();
    res.json(data);
}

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

export async function getApplicantsApi(req, res) {
    try {
        const data = await getApplicantsList();
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch applicants" });
    }
}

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

export async function updateApplicantSectionApi(req, res) {
    const allowedSections = [
        "basic",
        "address",
        "education",
        "work",
        "languages",
        "technologies",
        "preferences",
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

    if (section === "education" || section === "work" || section === "languages" || section === "technologies") {
        if (!Array.isArray(data.records)) {
            return "Records must be sent as an array";
        }

        return "";
    }

    if (section === "preferences") {
        if (!data.pref_location_1 || !data.notice_period_days || !data.expected_ctc || !data.current_ctc || !data.department) {
            return "Preference location 1, notice period, expected CTC, current CTC and department are required";
        }

        return "";
    }

    return "";
}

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