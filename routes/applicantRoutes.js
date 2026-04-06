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


router.get('/',redirectHome);
router.get('/form',renderForm);
router.get('/fetchconfig',getFormConfig);
router.post('/form/add',getReqBody);

router.get('/applicants', renderApplicantsPage);
router.get('/applicants/:id/edit', renderEditPage);

router.get('/api/applicants', getApplicantsApi);
router.get('/api/applicants/:id', getApplicantByIdApi);
router.post('/api/applicants/:id/:section', updateApplicantSectionApi);
router.delete('/api/applicants/:id', deleteApplicantApi);

export default router;