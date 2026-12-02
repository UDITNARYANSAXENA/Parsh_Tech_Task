import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { normalizeDepartment } from "./clinicCatalog.js";

const sanitizeSegment = (val = "") =>
  String(val)
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "") || "General";

export const formatFileDate = (slotDate = "") => {
  if (!slotDate || !slotDate.includes("_")) {
    return new Date().toISOString().slice(0, 10);
  }
  const [d, m, y] = slotDate.split("_");
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

export const buildVisitFilename = (appointment, outputType = "Prescription") => {
  const visitId = sanitizeSegment(
    appointment.visitId || `PT-${String(appointment._id).slice(-6).toUpperCase()}`
  );
  const dept = sanitizeSegment(
    appointment.department || normalizeDepartment(appointment.docData?.speciality)
  );
  const dateStr = formatFileDate(appointment.slotDate);
  return `${visitId}_${dept}_${dateStr}_${outputType}.pdf`;
};

const ensureVisitDir = (visitId) => {
  const dir = path.join(process.cwd(), "storage", "visits", sanitizeSegment(visitId));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const drawHeader = (doc, title, subtitle) => {
  doc
    .rect(0, 0, doc.page.width, 92)
    .fill("#0F766E");

  doc
    .fillColor("#FFFFFF")
    .fontSize(22)
    .font("Helvetica-Bold")
    .text("PT CLINIC", 48, 26);

  doc
    .fontSize(9.5)
    .font("Helvetica")
    .fillColor("#CCFBF1")
    .text("Multi-Specialty Outpatient & Telehealth Care", 48, 52);

  doc
    .fontSize(14)
    .font("Helvetica-Bold")
    .fillColor("#FFFFFF")
    .text(title, 320, 30, { align: "right", width: doc.page.width - 368 });

  doc
    .fontSize(9)
    .font("Helvetica")
    .fillColor("#CCFBF1")
    .text(subtitle, 320, 50, { align: "right", width: doc.page.width - 368 });

  doc.moveDown(3);
  doc.fillColor("#0F172A");
};

export const generatePrescriptionPDF = async (appointment) => {
  const visitId =
    appointment.visitId || `PT-${String(appointment._id).slice(-6).toUpperCase()}`;
  const filename = buildVisitFilename(appointment, "Prescription");
  let filePath = null;
  try {
    const dir = ensureVisitDir(visitId);
    filePath = path.join(dir, filename);
  } catch (err) {
    console.warn("PDF archive directory warning:", err.message);
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: "A4" });
    const chunks = [];

    doc.on("data", (c) => chunks.push(c));
    doc.on("error", reject);
    doc.on("end", () => {
      const buffer = Buffer.concat(chunks);
      if (filePath) {
        fs.writeFile(filePath, buffer, (err) => {
          if (err) console.error("Archive PDF write warning:", err.message);
        });
      }
      resolve({ buffer, filename, filePath });
    });

    const dept =
      appointment.department || normalizeDepartment(appointment.docData?.speciality);
    const patientName =
      appointment.patientFor?.isDependent && appointment.patientFor?.name
        ? `${appointment.patientFor.name} (${appointment.patientFor.relation || "Dependent"})`
        : appointment.userData?.name || "Patient";

    drawHeader(doc, "CLINICAL PRESCRIPTION", `Visit ID: ${visitId}`);

    let y = 112;
    doc
      .roundedRect(48, y, doc.page.width - 96, 86, 6)
      .fillAndStroke("#F8FAFC", "#CBD5E1");

    doc.fillColor("#0F172A").fontSize(10).font("Helvetica-Bold");
    doc.text("PATIENT DETAILS", 62, y + 12);
    doc.text("CONSULTING PHYSICIAN", 315, y + 12);

    doc.font("Helvetica").fontSize(9.5).fillColor("#334155");
    doc.text(`Name: ${patientName}`, 62, y + 29);
    doc.text(
      `Gender / DOB: ${appointment.patientFor?.isDependent ? appointment.patientFor.gender : appointment.userData?.gender || "-"} | ${appointment.patientFor?.isDependent ? appointment.patientFor.dob : appointment.userData?.dob || "-"}`,
      62,
      y + 44
    );
    doc.text(`Visit Date: ${formatFileDate(appointment.slotDate)} (${appointment.slotTime})`, 62, y + 59);

    doc.text(`${appointment.docData?.name || "Doctor"}`, 315, y + 29);
    doc.text(`${appointment.docData?.degree || ""} • ${dept}`, 315, y + 44);
    doc.text(`Mode: ${appointment.mode || "In-Clinic"} (${appointment.duration || 30} mins)`, 315, y + 59);

    y += 104;
    const record = appointment.visitRecord || {};
    const vitals = record.vitals || {};

    if (vitals.bp || vitals.pulse || vitals.temp || vitals.spo2 || vitals.weight) {
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#0F766E").text("VITALS", 48, y);
      y += 16;
      doc
        .font("Helvetica")
        .fontSize(9.5)
        .fillColor("#334155")
        .text(
          `BP: ${vitals.bp || "-"}   |   Pulse: ${vitals.pulse || "-"}   |   Temp: ${vitals.temp || "-"}   |   SpO2: ${vitals.spo2 || "-"}   |   Weight: ${vitals.weight || "-"}`,
          48,
          y
        );
      y += 22;
    }

    const addSection = (heading, text) => {
      if (!text) return;
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#0F766E").text(heading, 48, y);
      y += 15;
      doc.font("Helvetica").fontSize(9.5).fillColor("#1E293B").text(text, 48, y, {
        width: doc.page.width - 96,
      });
      y = doc.y + 12;
    };

    addSection("CHIEF COMPLAINT", record.chiefComplaint || appointment.intake?.symptoms);
    addSection("CLINICAL FINDINGS", record.findings);
    addSection("DIAGNOSIS", record.diagnosis);
    addSection("CARE PLAN & ADVICE", record.plan);

    doc.font("Helvetica-Bold").fontSize(10.5).fillColor("#0F766E").text("PRESCRIBED MEDICATIONS", 48, y);
    y += 18;

    const meds = Array.isArray(record.prescriptions) ? record.prescriptions : [];
    if (meds.length === 0) {
      doc.font("Helvetica-Oblique").fontSize(9.5).fillColor("#64748B").text("No medications prescribed for this visit.", 48, y);
      y += 22;
    } else {
      doc.rect(48, y, doc.page.width - 96, 22).fill("#E2E8F0");
      doc.fillColor("#0F172A").font("Helvetica-Bold").fontSize(8.5);
      doc.text("#", 56, y + 7);
      doc.text("MEDICINE", 78, y + 7);
      doc.text("DOSAGE", 230, y + 7);
      doc.text("FREQUENCY", 315, y + 7);
      doc.text("DURATION", 415, y + 7);
      y += 24;

      meds.forEach((m, idx) => {
        if (y > 700) {
          doc.addPage();
          y = 50;
        }
        doc.font("Helvetica-Bold").fontSize(9).fillColor("#0F172A");
        doc.text(String(idx + 1), 56, y + 4);
        doc.text(m.medicine || "-", 78, y + 4, { width: 145 });
        doc.font("Helvetica").fillColor("#334155");
        doc.text(m.dosage || "-", 230, y + 4, { width: 80 });
        doc.text(m.frequency || "-", 315, y + 4, { width: 95 });
        doc.text(m.duration || "-", 415, y + 4, { width: 110 });
        y += 18;
        if (m.instructions) {
          doc.font("Helvetica-Oblique").fontSize(8.5).fillColor("#64748B");
          doc.text(`Note: ${m.instructions}`, 78, y, { width: 450 });
          y += 14;
        }
        doc
          .moveTo(48, y + 2)
          .lineTo(doc.page.width - 48, y + 2)
          .strokeColor("#E2E8F0")
          .stroke();
        y += 6;
      });
    }

    if (record.followUpDays > 0) {
      y += 8;
      doc
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .fillColor("#0F766E")
        .text(`Recommended Follow-up: Within ${record.followUpDays} days`, 48, y);
      y += 20;
    }

    // Sign-off footer
    if (y > doc.page.height - 150) {
      doc.addPage();
      y = 50;
    }
    const footerY = Math.max(y + 24, doc.page.height - 115);
    doc
      .moveTo(48, footerY)
      .lineTo(doc.page.width - 48, footerY)
      .strokeColor("#CBD5E1")
      .stroke();

    doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#0F172A");
    doc.text(
      appointment.prescriptionSignedOff
        ? `Electronically Signed Off by ${appointment.signedOffBy || appointment.docData?.name}`
        : "DRAFT RECORD (Awaiting Doctor Sign-Off)",
      48,
      footerY + 12
    );

    if (appointment.prescriptionSignedOff && appointment.signedOffAt) {
      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor("#475569")
        .text(`Signed at: ${new Date(appointment.signedOffAt).toLocaleString()}`, 48, footerY + 26);
    }

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#64748B")
      .text(
        "PT Clinic • Verified Digital Visit Record • Generated Server-Side",
        48,
        footerY + 46
      );

    doc.end();
  });
};

export const generateInvoicePDF = async (appointment) => {
  const visitId =
    appointment.visitId || `PT-${String(appointment._id).slice(-6).toUpperCase()}`;
  const filename = buildVisitFilename(appointment, "Invoice");
  let filePath = null;
  try {
    const dir = ensureVisitDir(visitId);
    filePath = path.join(dir, filename);
  } catch (err) {
    console.warn("Invoice archive directory warning:", err.message);
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: "A4" });
    const chunks = [];

    doc.on("data", (c) => chunks.push(c));
    doc.on("error", reject);
    doc.on("end", () => {
      const buffer = Buffer.concat(chunks);
      if (filePath) {
        fs.writeFile(filePath, buffer, (err) => {
          if (err) console.error("Archive Invoice write warning:", err.message);
        });
      }
      resolve({ buffer, filename, filePath });
    });

    const dept =
      appointment.department || normalizeDepartment(appointment.docData?.speciality);
    const pricing = appointment.pricing || {};
    const total = Number(appointment.amount || pricing.totalAmount || 0);
    const tax = Number(pricing.taxAmount || Math.round(total - total / 1.05));
    const discount = Number(pricing.discountAmount || 0);
    const subtotal = Number(pricing.grossAmount || total - tax + discount);

    drawHeader(doc, "TAX INVOICE & RECEIPT", `Invoice #: INV-${visitId}`);

    let y = 118;
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#0F172A").text("BILLED TO", 48, y);
    doc.text("CONSULTATION DETAILS", 315, y);
    y += 16;

    doc.font("Helvetica").fontSize(9.5).fillColor("#334155");
    doc.text(appointment.userData?.name || "Patient", 48, y);
    doc.text(appointment.userData?.email || "", 48, y + 15);
    doc.text(appointment.userData?.phone || "", 48, y + 30);

    doc.text(`Visit ID: ${visitId}`, 315, y);
    doc.text(`Department: ${dept}`, 315, y + 15);
    doc.text(`Doctor: ${appointment.docData?.name || "Doctor"}`, 315, y + 30);
    doc.text(`Date: ${formatFileDate(appointment.slotDate)} • ${appointment.slotTime}`, 315, y + 45);

    y += 75;
    doc.rect(48, y, doc.page.width - 96, 24).fill("#F1F5F9");
    doc.fillColor("#0F172A").font("Helvetica-Bold").fontSize(9);
    doc.text("DESCRIPTION", 60, y + 7);
    doc.text("AMOUNT (INR)", 420, y + 7, { align: "right", width: 110 });
    y += 32;

    const addRow = (label, amt, muted = false) => {
      doc.font("Helvetica").fontSize(9.5).fillColor(muted ? "#0F766E" : "#1E293B");
      doc.text(label, 60, y);
      doc.text(`INR ${Number(amt).toFixed(2)}`, 420, y, { align: "right", width: 110 });
      y += 22;
    };

    addRow(
      `${dept} Consultation (${appointment.mode || "In-Clinic"}, ${appointment.duration || 30} min${
        pricing.bundleSessions > 1 ? ` × ${pricing.bundleSessions} sessions` : ""
      })`,
      subtotal
    );
    if (discount > 0) {
      addRow(`Discount (${pricing.discountType || "Applied"})`, -discount, true);
    }
    addRow("Healthcare GST / Tax (5%)", tax);

    doc
      .moveTo(48, y + 4)
      .lineTo(doc.page.width - 48, y + 4)
      .strokeColor("#CBD5E1")
      .stroke();
    y += 16;

    doc.font("Helvetica-Bold").fontSize(12).fillColor("#0F172A");
    doc.text("TOTAL AMOUNT", 60, y);
    doc.text(`INR ${total.toFixed(2)}`, 420, y, { align: "right", width: 110 });

    y += 34;
    const paid = Boolean(appointment.payment);
    doc
      .roundedRect(48, y, doc.page.width - 96, 52, 6)
      .fillAndStroke(paid ? "#ECFDF5" : "#FFFBEB", paid ? "#A7F3D0" : "#FDE68A");

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(paid ? "#065F46" : "#92400E")
      .text(`PAYMENT STATUS: ${paid ? "PAID" : "PENDING"}`, 62, y + 12);

    doc
      .font("Helvetica")
      .fontSize(9)
      .text(
        `Method: ${appointment.paymentDetails?.method || (paid ? "Online" : "At Clinic / Pending")}   |   Ref: ${appointment.paymentDetails?.paymentId || appointment.paymentDetails?.orderId || "N/A"}`,
        62,
        y + 30
      );

    doc.end();
  });
};

export const sendPdfBuffer = (res, { buffer, filename }, inline = false) => {
  const dispositionType = inline ? "inline" : "attachment";
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Length", String(buffer.length));
  res.setHeader(
    "Content-Disposition",
    `${dispositionType}; filename="${filename}"`
  );
  res.setHeader("Cache-Control", "no-store");
  res.send(buffer);
};
