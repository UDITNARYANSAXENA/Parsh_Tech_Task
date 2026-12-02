import doctorModel from "../models/doctorModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import fs from "fs";
import path from "path";
import { v2 as cloudinary } from "cloudinary";
import {
  generatePrescriptionPDF,
  generateInvoicePDF,
  sendPdfBuffer,
} from "../utils/pdfEngine.js";

// Toggle doctor availability (fixed findByIdAndUpdate bug)
const changeAvailability = async (req, res) => {
  try {
    const { docId } = req.body;
    const docData = await doctorModel.findById(docId);
    if (!docData) {
      return res.json({ success: false, message: "Doctor not found" });
    }
    await doctorModel.findByIdAndUpdate(docId, {
      available: !docData.available,
    });
    res.json({ success: true, message: "Availability Changed" });
  } catch (error) {
    console.error("Error in changeAvailability:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get list of all doctors (excluding sensitive data)
const doctorList = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select("-password -email");
    res.status(200).json({ success: true, doctors });
  } catch (error) {
    console.error("Error in doctorList:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get a single doctor by ID
const getDoctorById = async (req, res) => {
  try {
    const { id } = req.params;
    const doctor = await doctorModel.findById(id).select("-password");
    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }
    res.status(200).json({ success: true, doctor });
  } catch (error) {
    console.error("Error in getDoctorById:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update doctor profile
const updateDoctorProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const updatedDoctor = await doctorModel
      .findByIdAndUpdate(id, updates, { new: true, runValidators: true })
      .select("-password");

    if (!updatedDoctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }
    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      doctor: updatedDoctor,
    });
  } catch (error) {
    console.error("Error in updateDoctorProfile:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete a doctor by ID
const deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await doctorModel.findByIdAndDelete(id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }
    res
      .status(200)
      .json({ success: true, message: "Doctor deleted successfully" });
  } catch (error) {
    console.error("Error in deleteDoctor:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// API for doctor login
const loginDoctor = async (req, res) => {
  try {
    const { email, password } = req.body;
    const doctor = await doctorModel.findOne({ email });
    if (!doctor) {
      return res.json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, doctor.password);
    if (isMatch) {
      const token = jwt.sign({ id: doctor._id }, process.env.JWT_SECRET);
      res.json({ success: true, token, id: doctor._id });
    } else {
      res.json({ success: false, message: "Invalid credentials" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Helper to resolve docId either from auth token header or request body
const resolveDocId = (req) => {
  if (req.body?.docId) return req.body.docId;
  const token =
    req.headers?.dtoken || req.headers?.authorization?.split(" ")[1];
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      return decoded.id;
    } catch {
      return null;
    }
  }
  return null;
};

// API to get doctor appointments for doctor panel
const appointmentsDoctor = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const appointments = await appointmentModel.find({ docId });
    res.json({ success: true, appointments });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to mark appointments completed for doctor panel
const appointmentComplete = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const { appointmentId } = req.body;
    const appointmentData = await appointmentModel.findById(appointmentId);

    if (appointmentData && appointmentData.docId === docId) {
      appointmentData.isCompleted = true;
      appointmentData.pipelineStatus = "Completed";
      appointmentData.auditLog.push({
        action: "APPOINTMENT_COMPLETED",
        actorName: appointmentData.docData?.name || "Doctor",
        actorRole: "Doctor",
        details: "Marked consultation as completed",
        timestamp: Date.now(),
      });
      await appointmentData.save();
      return res.json({ success: true, message: "Appointment Completed" });
    } else {
      return res.json({ success: false, message: "Mark Failed" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to cancel appointments for doctor panel
const appointmentCancel = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const { appointmentId, reason } = req.body;
    const appointmentData = await appointmentModel.findById(appointmentId);

    if (appointmentData && appointmentData.docId === docId) {
      appointmentData.cancelled = true;
      appointmentData.pipelineStatus = "Cancelled";
      appointmentData.cancellationReason = reason || "Cancelled by doctor";
      appointmentData.cancelledBy = "Doctor";
      appointmentData.auditLog.push({
        action: "APPOINTMENT_CANCELLED",
        actorName: appointmentData.docData?.name || "Doctor",
        actorRole: "Doctor",
        details: appointmentData.cancellationReason,
        timestamp: Date.now(),
      });
      await appointmentData.save();
      return res.json({ success: true, message: "Appointment Cancelled" });
    } else {
      return res.json({ success: false, message: "Cancellation Failed" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get dashboard data for doctor panel (with overall payment received & analytics)
const doctorDashboard = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const appointments = await appointmentModel.find({ docId });

    let earnings = 0;
    let totalPaymentReceived = 0;
    let pendingPayments = 0;
    let completedCount = 0;
    let upcomingCount = 0;
    let cancelledCount = 0;
    let videoCount = 0;
    let inClinicCount = 0;
    let paidAppointmentsCount = 0;

    const pipelineCounts = {
      Requested: 0,
      Confirmed: 0,
      "Checked-in": 0,
      "In consult": 0,
      Completed: 0,
      "Follow-up": 0,
      Cancelled: 0,
      "No-show": 0,
    };

    const patients = new Set();

    appointments.forEach((item) => {
      const stage = item.cancelled
        ? "Cancelled"
        : item.isCompleted
        ? item.pipelineStatus === "Follow-up"
          ? "Follow-up"
          : "Completed"
        : item.pipelineStatus || "Requested";

      if (pipelineCounts[stage] !== undefined) pipelineCounts[stage]++;

      if (item.payment) {
        totalPaymentReceived += Number(item.amount || 0);
        paidAppointmentsCount++;
      } else if (!item.cancelled) {
        pendingPayments += Number(item.amount || 0);
      }

      if (item.isCompleted || item.payment) {
        earnings += Number(item.amount || 0);
      }

      if (item.cancelled) cancelledCount++;
      else if (item.isCompleted) completedCount++;
      else upcomingCount++;

      if (item.mode === "Video") videoCount++;
      else inClinicCount++;

      patients.add(item.userId);
    });

    const recent = appointments.slice().reverse().slice(0, 8);
    const dashData = {
      earnings,
      totalPaymentReceived,
      pendingPayments,
      paidAppointmentsCount,
      appointments: appointments.length,
      patients: patients.size,
      completedCount,
      upcomingCount,
      cancelledCount,
      videoCount,
      inClinicCount,
      pipelineCounts,
      latestAppointment: recent,
      lastestAppointments: recent,
    };

    res.json({ success: true, dashData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get doctor profile for Doctor Panel
const doctorProfile = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const profileData = await doctorModel.findById(docId).select("-password");
    res.json({ success: true, profileData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to update doctor profile data from doctor panel
const updDoctorProfile = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const {
      fees,
      address,
      available,
      about,
      modes,
      schedule,
      seniority,
      followUpWindowDays,
    } = req.body;

    const updatePayload = {};
    if (fees !== undefined) updatePayload.fees = Number(fees);
    if (address !== undefined) updatePayload.address = address;
    if (available !== undefined) updatePayload.available = available;
    if (about !== undefined) updatePayload.about = about;
    if (modes !== undefined) updatePayload.modes = modes;
    if (schedule !== undefined) updatePayload.schedule = schedule;
    if (seniority !== undefined) updatePayload.seniority = seniority;
    if (followUpWindowDays !== undefined)
      updatePayload.followUpWindowDays = Number(followUpWindowDays);

    await doctorModel.findByIdAndUpdate(docId, updatePayload);
    res.json({ success: true, message: "Profile Updated" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Save versioned visit record & consult notes (v1, v2...)
const updateVisitRecord = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const { appointmentId, visitRecord, markPaymentPaid } = req.body;
    const appt = await appointmentModel.findById(appointmentId);

    if (!appt || appt.docId !== docId) {
      return res.json({ success: false, message: "Appointment not found" });
    }

    const nextVersion = (appt.noteVersions?.length || 0) + 1;
    const cleanRecord = {
      vitals: visitRecord?.vitals || {
        bp: "",
        pulse: "",
        temp: "",
        spo2: "",
        weight: "",
      },
      chiefComplaint: visitRecord?.chiefComplaint || "",
      findings: visitRecord?.findings || "",
      diagnosis: visitRecord?.diagnosis || "",
      plan: visitRecord?.plan || "",
      followUpDays: Number(visitRecord?.followUpDays || 0),
      prescriptions: Array.isArray(visitRecord?.prescriptions)
        ? visitRecord.prescriptions
        : [],
      staffNotes: visitRecord?.staffNotes || "",
      updatedAt: Date.now(),
      updatedBy: appt.docData?.name || "Doctor",
    };

    appt.visitRecord = cleanRecord;
    appt.noteVersions.push({
      version: nextVersion,
      savedAt: Date.now(),
      savedBy: appt.docData?.name || "Doctor",
      role: "Doctor",
      snapshot: cleanRecord,
    });

    if (markPaymentPaid && !appt.payment) {
      appt.payment = true;
      appt.paymentDetails = {
        status: "Paid",
        method: "Clinic Desk / Collected",
        orderId: "",
        paymentId: `CLINIC-${Date.now()}`,
        paidAt: Date.now(),
      };
      appt.auditLog.push({
        action: "PAYMENT_MARKED_PAID",
        actorName: appt.docData?.name || "Doctor",
        actorRole: "Doctor",
        details: `Marked INR ${appt.amount} received at clinic`,
        timestamp: Date.now(),
      });
    }

    appt.auditLog.push({
      action: "VISIT_RECORD_UPDATED",
      actorName: appt.docData?.name || "Doctor",
      actorRole: "Doctor",
      details: `Saved clinical consult notes v${nextVersion}`,
      timestamp: Date.now(),
    });

    await appt.save();
    res.json({
      success: true,
      message: `Patient record saved (v${nextVersion})`,
      appointment: appt,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Sign off and release prescription to patient
const signOffPrescription = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const { appointmentId, completeVisit = true } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt || appt.docId !== docId) {
      return res.json({ success: false, message: "Unauthorized" });
    }

    appt.prescriptionSignedOff = true;
    appt.signedOffAt = Date.now();
    appt.signedOffBy = appt.docData?.name || "Doctor";
    if (completeVisit) {
      appt.isCompleted = true;
      appt.pipelineStatus =
        (appt.visitRecord?.followUpDays || 0) > 0 ? "Follow-up" : "Completed";
    }
    appt.auditLog.push({
      action: "PRESCRIPTION_SIGNED_OFF",
      actorName: appt.signedOffBy,
      actorRole: "Doctor",
      details: "Signed off and unlocked prescription for patient download",
      timestamp: Date.now(),
    });
    await appt.save();

    res.json({
      success: true,
      message: "Prescription signed off & released to patient",
      appointment: appt,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Advance clinical pipeline stage
const advancePipeline = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const { appointmentId, stage } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt || appt.docId !== docId) {
      return res.json({ success: false, message: "Appointment not found" });
    }

    const prev = appt.pipelineStatus;
    appt.pipelineStatus = stage;
    if (stage === "Completed" || stage === "Follow-up") {
      appt.isCompleted = true;
      appt.cancelled = false;
    } else if (stage === "Cancelled") {
      appt.cancelled = true;
    } else if (stage === "No-show") {
      appt.cancelled = true;
      appt.cancellationReason = "Marked No-show by doctor";
    }

    appt.auditLog.push({
      action: "PIPELINE_STAGE_CHANGED",
      actorName: appt.docData?.name || "Doctor",
      actorRole: "Doctor",
      details: `Moved from ${prev} to ${stage}`,
      timestamp: Date.now(),
    });
    await appt.save();

    res.json({
      success: true,
      message: `Pipeline updated to ${stage}`,
      appointment: appt,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Admit patient into telehealth room
const admitTelehealth = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const { appointmentId } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt || appt.docId !== docId) {
      return res.json({ success: false, message: "Appointment not found" });
    }

    appt.telehealth = {
      ...(appt.telehealth || {}),
      admitted: true,
      patientWaiting: false,
      startedAt: appt.telehealth?.startedAt || Date.now(),
    };
    if (!appt.isCompleted && !appt.cancelled) {
      appt.pipelineStatus = "In consult";
    }
    appt.auditLog.push({
      action: "TELEHEALTH_ADMITTED",
      actorName: appt.docData?.name || "Doctor",
      actorRole: "Doctor",
      details: "Doctor admitted patient to telehealth consultation room",
      timestamp: Date.now(),
    });
    await appt.save();

    res.json({ success: true, appointment: appt });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Update payment status (e.g. when patient pays cash at clinic)
const updatePaymentStatus = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const { appointmentId, paid, method } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt || appt.docId !== docId) {
      return res.json({ success: false, message: "Appointment not found" });
    }

    const nextPaid = typeof paid === "boolean" ? paid : !appt.payment;
    appt.payment = nextPaid;
    if (nextPaid) {
      if (appt.pipelineStatus === "Requested") {
        appt.pipelineStatus = "Confirmed";
      }
      appt.paymentDetails = {
        status: "Paid",
        method: method || "Cash at Clinic",
        orderId: appt.paymentDetails?.orderId || "",
        paymentId: `CASH-${Date.now()}`,
        paidAt: Date.now(),
      };
    } else {
      appt.paymentDetails = {
        status: "Pending",
        method: "",
        orderId: "",
        paymentId: "",
        paidAt: 0,
      };
    }

    appt.auditLog.push({
      action: nextPaid ? "PAYMENT_MARKED_PAID" : "PAYMENT_MARKED_PENDING",
      actorName: appt.docData?.name || "Doctor",
      actorRole: "Doctor",
      details: nextPaid
        ? `Marked INR ${appt.amount} received (${appt.paymentDetails.method})`
        : "Reverted payment status to Pending",
      timestamp: Date.now(),
    });

    await appt.save();
    res.json({
      success: true,
      message: nextPaid
        ? `Payment marked Paid (${appt.paymentDetails.method})`
        : "Payment marked Pending",
      appointment: appt,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Get full patient profile & past visit history for patients booked with this doctor
const getPatientProfileForDoctor = async (req, res) => {
  try {
    const docId = resolveDocId(req);
    const { userId } = req.body;
    if (!docId || !userId) {
      return res.json({ success: false, message: "Missing doctor or patient ID" });
    }

    const visits = await appointmentModel.find({ docId, userId }).sort({ date: -1 });
    if (visits.length === 0) {
      return res.json({
        success: false,
        message: "Patient has no appointments with this doctor",
      });
    }

    const patient = await userModel.findById(userId).select("-password");
    res.json({
      success: true,
      patient: patient || visits[0].userData,
      visitHistory: visits,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const serveDoctorPdf = async (req, res, generator) => {
  try {
    const { appointmentId } = req.params;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }
    const pdf = await generator(appt);
    const inline = req.query.inline === "1" || req.query.inline === "true";
    sendPdfBuffer(res, pdf, inline);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Download or view Prescription PDF from Doctor panel
const downloadDoctorPrescriptionPdf = (req, res) =>
  serveDoctorPdf(req, res, generatePrescriptionPDF);

// Download or view Invoice PDF from Doctor panel
const downloadDoctorInvoicePdf = (req, res) =>
  serveDoctorPdf(req, res, generateInvoicePDF);

// View or download patient uploaded report cleanly from Doctor/Admin panel
const downloadDoctorReport = async (req, res) => {
  try {
    const { appointmentId, reportIndex } = req.params;
    const idx = Number(reportIndex);
    const appt = await appointmentModel.findById(appointmentId);
    const report = appt?.uploadedReports?.[idx];
    if (!appt || !report?.url) {
      return res
        .status(404)
        .json({ success: false, message: "Uploaded report not found" });
    }

    const inline = req.query.inline === "1" || req.query.inline === "true";
    const safeName = (report.name || `report-${idx + 1}.pdf`).replace(
      /["\r\n]/g,
      "_"
    );
    const isPdf =
      report.mimeType === "application/pdf" ||
      /\.pdf(\?|$)/i.test(report.url) ||
      /\.pdf$/i.test(safeName);
    const fallbackType =
      report.mimeType || (isPdf ? "application/pdf" : "application/octet-stream");
    const disposition = `${inline ? "inline" : "attachment"}; filename="${safeName}"`;

    if (!report.url.startsWith("http")) {
      const localPath = path.resolve(
        process.cwd(),
        "uploads",
        path.basename(report.url.split("?")[0])
      );
      if (!fs.existsSync(localPath)) {
        return res
          .status(404)
          .json({ success: false, message: "Report file not found on server" });
      }
      res.setHeader("Content-Type", fallbackType);
      res.setHeader("Content-Disposition", disposition);
      res.setHeader("Cache-Control", "no-store");
      return fs.createReadStream(localPath).pipe(res);
    }

    let response = await fetch(report.url);
    if (!response.ok && report.url.includes("res.cloudinary.com") && report.url.includes("/image/upload/")) {
      // Retry via raw delivery URL or signed private download URL if Cloudinary blocked public image PDF delivery
      const rawCandidate = report.url.replace("/image/upload/", "/raw/upload/");
      const rawResp = await fetch(rawCandidate);
      if (rawResp.ok) {
        response = rawResp;
      } else {
        const match = report.url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.([a-z0-9]+))?$/i);
        if (match) {
          const publicId = match[2] ? `${match[1]}.${match[2]}` : match[1];
          try {
            const signed = cloudinary.utils.private_download_url(
              publicId.replace(/\.pdf$/i, ""),
              match[2] || "pdf",
              { resource_type: "image", attachment: !inline }
            );
            const signedResp = await fetch(signed);
            if (signedResp.ok) response = signedResp;
          } catch {
            // Ignore signing fallback error and handle below
          }
        }
      }
    }

    if (!response.ok) {
      return res.status(response.status || 502).json({
        success: false,
        message: `Report storage returned HTTP ${response.status}`,
      });
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const contentType = response.headers.get("content-type") || fallbackType;
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Length", String(buffer.length));
    res.setHeader("Content-Disposition", disposition);
    res.setHeader("Cache-Control", "no-store");
    res.send(buffer);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export {
  changeAvailability,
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
  updateVisitRecord,
  signOffPrescription,
  advancePipeline,
  admitTelehealth,
  updatePaymentStatus,
  getPatientProfileForDoctor,
  downloadDoctorPrescriptionPdf,
  downloadDoctorInvoicePdf,
  downloadDoctorReport,
};
