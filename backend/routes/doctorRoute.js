import express from "express";
import {
  doctorList,
  getDoctorById,
  updateDoctorProfile,
  deleteDoctor,
  loginDoctor,
  appointmentsDoctor,
  appointmentCancel,
  appointmentComplete,
  doctorDashboard,
  doctorProfile,
  updDoctorProfile,
  changeAvailability,
  updateVisitRecord,
  signOffPrescription,
  advancePipeline,
  admitTelehealth,
  updatePaymentStatus,
  getPatientProfileForDoctor,
  downloadDoctorPrescriptionPdf,
  downloadDoctorInvoicePdf,
  downloadDoctorReport,
} from "../controllers/doctorController.js";

const doctorRouter = express.Router();

doctorRouter.get("/list", doctorList);
doctorRouter.post("/login", loginDoctor);
doctorRouter.post("/change-availability", changeAvailability);

doctorRouter.post("/appointments", appointmentsDoctor);
doctorRouter.post("/complete-appointment", appointmentComplete);
doctorRouter.post("/cancel-appointment", appointmentCancel);
doctorRouter.post("/dashboard", doctorDashboard);
doctorRouter.post("/profile", doctorProfile);
doctorRouter.post("/update-profile", updDoctorProfile);

// Clinical visit record, release gate, pipeline & telehealth
doctorRouter.post("/update-visit-record", updateVisitRecord);
doctorRouter.post("/sign-off-prescription", signOffPrescription);
doctorRouter.post("/advance-pipeline", advancePipeline);
doctorRouter.post("/admit-telehealth", admitTelehealth);
doctorRouter.post("/update-payment", updatePaymentStatus);
doctorRouter.post("/patient-profile", getPatientProfileForDoctor);
doctorRouter.get("/prescription-pdf/:appointmentId", downloadDoctorPrescriptionPdf);
doctorRouter.get("/invoice-pdf/:appointmentId", downloadDoctorInvoicePdf);
doctorRouter.get("/report/:appointmentId/:reportIndex", downloadDoctorReport);

doctorRouter.get("/:id", getDoctorById);
doctorRouter.put("/:id", updateDoctorProfile);
doctorRouter.delete("/:id", deleteDoctor);

export default doctorRouter;
