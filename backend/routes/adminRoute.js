import express from "express";
import {
  addDoctor,
  loginAdmin,
  allDoctors,
  appointmentsAdmin,
  appointmentCancel,
  adminDashboard,
  advancePipelineAdmin,
  getVisitRecordAdmin,
  downloadAdminPrescriptionPdf,
  downloadAdminInvoicePdf,
  exportAccountingCsv,
  sendBulkReminders,
} from "../controllers/adminController.js";
import upload from "../middlewares/multer.js";
import authAdmin from "../middlewares/authAdmin.js";
import { changeAvailability } from "../controllers/doctorController.js";

const adminRouter = express.Router();

adminRouter.post("/add-doctor", authAdmin, upload.single("image"), addDoctor);
adminRouter.post("/login", loginAdmin);
adminRouter.post("/all-doctors", authAdmin, allDoctors);
adminRouter.post("/change-availability", authAdmin, changeAvailability);
adminRouter.get("/appointments", authAdmin, appointmentsAdmin);
adminRouter.post("/cancel-appointment", authAdmin, appointmentCancel);
adminRouter.get("/dashboard", authAdmin, adminDashboard);

// Operations console, records, accounting export & reminders
adminRouter.post("/advance-pipeline", authAdmin, advancePipelineAdmin);
adminRouter.post("/visit-record", authAdmin, getVisitRecordAdmin);
adminRouter.get(
  "/prescription-pdf/:appointmentId",
  authAdmin,
  downloadAdminPrescriptionPdf
);
adminRouter.get(
  "/invoice-pdf/:appointmentId",
  authAdmin,
  downloadAdminInvoicePdf
);
adminRouter.get("/export-accounting", authAdmin, exportAccountingCsv);
adminRouter.post("/send-reminders", authAdmin, sendBulkReminders);

export default adminRouter;
