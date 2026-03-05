import express from 'express';
// import { protect, authorize } from '../middleware/auth.middleware.js'; // Assuming auth middleware
import {
    createOrganization, getAllOrganizations,
    createSite, getSitesByOrg,
    createSuperAdminUser, regenerateOrgApiKey
} from '../controllers/superadmin.controller.js';

const router = express.Router();

// protect, authorize('super_admin') middleware would go here
router.post('/organizations', createOrganization);
router.get('/organizations', getAllOrganizations);
router.post('/organizations/:orgId/apiKey', regenerateOrgApiKey);

router.post('/sites', createSite);
router.get('/sites/:orgId', getSitesByOrg);

router.post('/users', createSuperAdminUser);

export default router;
