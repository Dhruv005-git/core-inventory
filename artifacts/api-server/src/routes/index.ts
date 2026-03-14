import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth.js";
import productsRouter from "./products.js";
import warehousesRouter from "./warehouses.js";
import locationsRouter from "./locations.js";
import receiptsRouter from "./receipts.js";
import deliveriesRouter from "./deliveries.js";
import transfersRouter from "./transfers.js";
import adjustmentsRouter from "./adjustments.js";
import stockRouter from "./stock.js";
import movesRouter from "./moves.js";
import dashboardRouter from "./dashboard.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/products", productsRouter);
router.use("/warehouses", warehousesRouter);
router.use("/locations", locationsRouter);
router.use("/receipts", receiptsRouter);
router.use("/deliveries", deliveriesRouter);
router.use("/transfers", transfersRouter);
router.use("/adjustments", adjustmentsRouter);
router.use("/stock", stockRouter);
router.use("/moves", movesRouter);
router.use("/dashboard", dashboardRouter);

export default router;
