import validator from "validator";
import bcrypt from "bcrypt";
import doctorModel from "../models/doctorModel.js";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import { uploadAsset } from "../utils/uploadHelper.js";
import { normalizeDepartment } from "../utils/clinicCatalog.js";
import {
  formatFileDate,
  generateInvoicePDF,
  generatePrescriptionPDF,
} from "../utils/pdfEngine.js";
import { sendEmail } from "../utils/emailService.js";

// API for adding doctor
const addDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      speciality,
      degree,
      experience,
      about,
      fees,
      address,
      seniority,
      modes,
      schedule,
    } = req.body;
    const imageFile = req.file;

    if (
      !name ||
      !email ||
      !password ||
      !speciality ||
      !degree ||
      !experience ||
      !about ||
      !fees ||
      !address
    ) {
      return res.json({ success: false, message: "Missing Details" });
    }

    if (!validator.isEmail(email)) {
      return res.json({
        success: false,
        message: "Please enter a valid email",
      });
    }

    if (password.length < 8) {
      return res.json({
        success: false,
        message: "Please enter a strong password",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const imageUrl = imageFile
      ? await uploadAsset(imageFile, "pt-clinic/doctors")
      : "";

    const doctorData = {
      name,
      email,
      image:
        imageUrl ||
        "https://ui-avatars.com/api/?name=" +
          encodeURIComponent(name) +
          "&background=0F766E&color=fff",
      password: hashedPassword,
      speciality,
      department: normalizeDepartment(speciality),
      seniority: seniority || "Consultant",
      degree,
      experience,
      about,
      fees: Number(fees),
      modes: modes ? JSON.parse(modes) : ["In-Clinic", "Video"],
      schedule: schedule ? JSON.parse(schedule) : undefined,
      address: typeof address === "string" ? JSON.parse(address) : address,
      date: Date.now(),
    };

    const newDoctor = new doctorModel(doctorData);
    await newDoctor.save();

    res.json({ success: true, message: "Doctor Added" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API for admin Login
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const token = jwt.sign(email + password, process.env.JWT_SECRET);
      res.json({ success: true, token });
    } else {
      res.json({ success: false, message: "Invalid Credentials" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get all doctors list for admin panel
const allDoctors = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select("-password");
    res.json({ success: true, doctors });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get all appointments list
const appointmentsAdmin = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({});
    res.json({ success: true, appointments });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API for appointment cancellation
const appointmentCancel = async (req, res) => {
  try {
    const { appointmentId, reason } = req.body;
    const appointmentData = await appointmentModel.findById(appointmentId);

    if (!appointmentData) {
      return res.json({ success: false, message: "Appointment not found" });
    }

    appointmentData.cancelled = true;
    appointmentData.pipelineStatus = "Cancelled";
    appointmentData.cancellationReason = reason || "Cancelled by Admin";
    appointmentData.cancelledBy = "Admin";
    appointmentData.auditLog.push({
      action: "APPOINTMENT_CANCELLED",
      actorName: "Clinic Admin",
      actorRole: "Admin",
      details: appointmentData.cancellationReason,
      timestamp: Date.now(),
    });
    await appointmentData.save();

    const { docId, slotDate, slotTime } = appointmentData;
    const doctorData = await doctorModel.findById(docId);
    if (doctorData) {
      let slots_booked = doctorData.slots_booked || {};
      if (slots_booked[slotDate]) {
        slots_booked[slotDate] = slots_booked[slotDate].filter(
          (e) => e !== slotTime
        );
      }
      await doctorModel.findByIdAndUpdate(docId, { slots_booked });
    }

    res.json({ success: true, message: "Appointment Cancelled" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get comprehensive dashboard data for admin panel (incl. overall payment received)
const adminDashboard = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select("-password");
    const users = await userModel.find({}).select("-password");
    const appointments = await appointmentModel.find({});

    let totalPaymentReceived = 0;
    let pendingPayments = 0;
    let paidCount = 0;
    let unpaidCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;
    let noShowCount = 0;
    let videoCount = 0;
    let inClinicCount = 0;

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

    const departmentMap = {};
    const doctorLoadMap = {};

    appointments.forEach((appt) => {
      const stage = appt.cancelled
        ? appt.pipelineStatus === "No-show"
          ? "No-show"
          : "Cancelled"
        : appt.isCompleted
        ? appt.pipelineStatus === "Follow-up"
          ? "Follow-up"
          : "Completed"
        : appt.pipelineStatus || "Requested";

      if (pipelineCounts[stage] !== undefined) pipelineCounts[stage]++;

      const dept =
        appt.department || normalizeDepartment(appt.docData?.speciality);
      if (!departmentMap[dept]) {
        departmentMap[dept] = { department: dept, visits: 0, revenue: 0 };
      }
      departmentMap[dept].visits++;

      if (appt.payment) {
        const amt = Number(appt.amount || 0);
        totalPaymentReceived += amt;
        paidCount++;
        departmentMap[dept].revenue += amt;
      } else if (!appt.cancelled) {
        pendingPayments += Number(appt.amount || 0);
        unpaidCount++;
      }

      if (appt.isCompleted) completedCount++;
      if (appt.cancelled) {
        if (appt.pipelineStatus === "No-show") noShowCount++;
        else cancelledCount++;
      }

      if (appt.mode === "Video") videoCount++;
      else inClinicCount++;

      const docName = appt.docData?.name || "Unknown";
      if (!doctorLoadMap[appt.docId]) {
        doctorLoadMap[appt.docId] = {
          docId: appt.docId,
          name: docName,
          department: dept,
          visits: 0,
          paidRevenue: 0,
        };
      }
      doctorLoadMap[appt.docId].visits++;
      if (appt.payment) {
        doctorLoadMap[appt.docId].paidRevenue += Number(appt.amount || 0);
      }
    });

    const totalAppts = appointments.length;
    const noShowRate =
      totalAppts > 0
        ? Math.round(((noShowCount + cancelledCount) / totalAppts) * 100)
        : 0;
    const activeDoctors = doctors.filter((d) => d.available).length;
    const doctorUtilisation =
      doctors.length > 0
        ? Math.min(
            100,
            Math.round((totalAppts / Math.max(1, doctors.length * 8)) * 100)
          )
        : 0;

    const latest = appointments.slice().reverse().slice(0, 8);

    const dashData = {
      doctors: doctors.length,
      activeDoctors,
      appointments: totalAppts,
      patients: users.length,
      totalPaymentReceived,
      pendingPayments,
      paidCount,
      unpaidCount,
      completedCount,
      cancelledCount,
      noShowCount,
      noShowRate,
      doctorUtilisation,
      videoCount,
      inClinicCount,
      pipelineCounts,
      departmentStats: Object.values(departmentMap),
      doctorLeaderboard: Object.values(doctorLoadMap)
        .sort((a, b) => b.paidRevenue - a.paidRevenue)
        .slice(0, 6),
      lastestAppointments: latest,
      latestAppointments: latest,
    };

    res.json({ success: true, dashData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Admin advance pipeline stage or record payment
const advancePipelineAdmin = async (req, res) => {
  try {
    const { appointmentId, stage, markPaid } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt) {
      return res.json({ success: false, message: "Appointment not found" });
    }

    if (stage) {
      const prev = appt.pipelineStatus;
      appt.pipelineStatus = stage;
      if (stage === "Completed" || stage === "Follow-up") {
        appt.isCompleted = true;
        appt.cancelled = false;
      } else if (stage === "Cancelled" || stage === "No-show") {
        appt.cancelled = true;
        appt.cancellationReason =
          stage === "No-show"
            ? "Marked No-show by Admin"
            : "Cancelled by Admin";
      } else {
        appt.cancelled = false;
        appt.isCompleted = false;
      }
      appt.auditLog.push({
        action: "PIPELINE_STAGE_CHANGED",
        actorName: "Clinic Admin",
        actorRole: "Admin",
        details: `Moved from ${prev} to ${stage}`,
        timestamp: Date.now(),
      });
    }

    if (markPaid && !appt.payment) {
      appt.payment = true;
      if (appt.pipelineStatus === "Requested") {
        appt.pipelineStatus = "Confirmed";
      }
      appt.paymentDetails = {
        status: "Paid",
        method: "Clinic Desk / Admin Confirmed",
        orderId: "",
        paymentId: `DESK-${Date.now()}`,
        paidAt: Date.now(),
      };
      appt.auditLog.push({
        action: "PAYMENT_MARKED_PAID",
        actorName: "Clinic Admin",
        actorRole: "Admin",
        details: `Recorded INR ${appt.amount} payment received`,
        timestamp: Date.now(),
      });
    }

    await appt.save();
    res.json({
      success: true,
      message: "Appointment updated",
      appointment: appt,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// View visit record with audit log entry
const getVisitRecordAdmin = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt) {
      return res.json({ success: false, message: "Appointment not found" });
    }
    appt.auditLog.push({
      action: "RECORD_VIEWED",
      actorName: "Clinic Admin",
      actorRole: "Admin",
      details: "Admin opened patient visit record",
      timestamp: Date.now(),
    });
    await appt.save();
    res.json({ success: true, appointment: appt });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const downloadAdminPrescriptionPdf = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }
    const { buffer, filename } = await generatePrescriptionPDF(appt);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const downloadAdminInvoicePdf = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const appt = await appointmentModel.findById(appointmentId);
    if (!appt) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }
    const { buffer, filename } = await generateInvoicePDF(appt);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Export accounting-ready CSV
const exportAccountingCsv = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({});
    const header =
      "VisitID,Date,Time,Department,Doctor,Patient,Mode,Duration,BaseFee,Discount,Tax,TotalAmount,PaymentStatus,PaymentMethod,PipelineStatus";
    const rows = appointments.map((a) => {
      const p = a.pricing || {};
      const cols = [
        a.visitId || String(a._id).slice(-6),
        formatFileDate(a.slotDate),
        a.slotTime,
        a.department || normalizeDepartment(a.docData?.speciality),
        a.docData?.name || "",
        a.patientFor?.isDependent ? a.patientFor.name : a.userData?.name || "",
        a.mode || "In-Clinic",
        a.duration || 30,
        p.baseFee || a.amount,
        p.discountAmount || 0,
        p.taxAmount || 0,
        a.amount || 0,
        a.payment ? "Paid" : "Pending",
        a.paymentDetails?.method || (a.payment ? "Online" : "Pending"),
        a.cancelled ? "Cancelled" : a.pipelineStatus || "Requested",
      ];
      return cols
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(",");
    });

    const csv = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="PT_Clinic_Accounting_${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Bulk reminders job for tomorrow's appointments (or all upcoming un-reminded)
const sendBulkReminders = async (req, res) => {
  try {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const tomorrowSlotDate = `${tomorrow.getDate()}_${
      tomorrow.getMonth() + 1
    }_${tomorrow.getFullYear()}`;

    const upcoming = await appointmentModel.find({
      cancelled: false,
      isCompleted: false,
    });

    const tomorrowMatches = upcoming.filter(
      (a) => a.slotDate === tomorrowSlotDate
    );
    const targets = tomorrowMatches.length > 0 ? tomorrowMatches : upcoming;

    const reminders = [];
    for (const appt of targets) {
      appt.reminderSent = true;
      appt.auditLog.push({
        action: "REMINDER_DISPATCHED",
        actorName: "Reminder Job",
        actorRole: "System",
        details: `Scheduled Email/SMS reminder queued for ${appt.slotDate} ${appt.slotTime}`,
        timestamp: Date.now(),
      });
      await appt.save();
      if (appt.userData?.email) {
        await sendEmail({
          to: appt.userData.email,
          subject: `PT Clinic Reminder: ${appt.docData?.name} on ${formatFileDate(
            appt.slotDate
          )}`,
          text: `Reminder for your ${appt.mode || "In-Clinic"} consultation (${
            appt.visitId || ""
          }) with ${appt.docData?.name} on ${formatFileDate(
            appt.slotDate
          )} at ${appt.slotTime}.`,
          html: `<p>Hello <b>${appt.userData.name}</b>,</p><p>This is a reminder for your upcoming <b>${
            appt.mode || "In-Clinic"
          }</b> appointment (<b>${appt.visitId || ""}</b>) with <b>${
            appt.docData?.name
          }</b> on <b>${formatFileDate(appt.slotDate)}</b> at <b>${
            appt.slotTime
          }</b>.</p>`,
        }).catch(() => {});
      }
      reminders.push({
        visitId: appt.visitId || String(appt._id).slice(-6),
        patientName: appt.userData?.name,
        email: appt.userData?.email,
        phone: appt.userData?.phone,
        doctor: appt.docData?.name,
        mode: appt.mode || "In-Clinic",
        slotDate: formatFileDate(appt.slotDate),
        slotTime: appt.slotTime,
      });
    }

    res.json({
      success: true,
      message: `Queued ${reminders.length} appointment reminder(s)`,
      tomorrowDate: formatFileDate(tomorrowSlotDate),
      reminders,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export {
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
};
