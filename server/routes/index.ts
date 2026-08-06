import { Router } from 'express';
import { authMiddleware } from '../../src/middleware/authMiddleware';

import enquiriesRouter from './enquiries';
import followupsRouter from './followups';
import siteVisitsRouter from './siteVisits';
import inventoryRouter from './inventory';
import quotationsRouter from './quotations';
import bookingsRouter from './bookings';
import campaignsRouter from './campaigns';
import channelPartnersRouter from './channelPartners';
import targetsRouter from './targets';
import mastersRouter from './masters';
import usersRouter from './users';
import projectsRouter from './projects';
import unprocessedLeadsRouter from './unprocessedLeads';
import leadSourceConfigsRouter from './leadSourceConfigs';
import dashboardRouter from './dashboard';
import reportsRouter from './reports';

const apiRouter = Router();

// Apply auth middleware to all API routes inside apiRouter
apiRouter.use(authMiddleware);

// Mount individual domain routers
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/reports', reportsRouter);
apiRouter.use('/enquiries', enquiriesRouter);
apiRouter.use('/followups', followupsRouter);
apiRouter.use('/site-visits', siteVisitsRouter);
apiRouter.use('/', inventoryRouter);
apiRouter.use('/quotations', quotationsRouter);
apiRouter.use('/bookings', bookingsRouter);
apiRouter.use('/campaigns', campaignsRouter);
apiRouter.use('/channel-partners', channelPartnersRouter);
apiRouter.use('/targets', targetsRouter);
apiRouter.use('/masters', mastersRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/projects', projectsRouter);
apiRouter.use('/unprocessed-leads', unprocessedLeadsRouter);
apiRouter.use('/lead-source-configs', leadSourceConfigsRouter);

export default apiRouter;
