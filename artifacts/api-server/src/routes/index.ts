import { Router, type IRouter } from "express";
import healthRouter from "./health";
import binsRouter from "./bins";
import alertsRouter from "./alerts";
import routesRouter from "./routes";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(binsRouter);
router.use(alertsRouter);
router.use(routesRouter);
router.use(dashboardRouter);

export default router;
