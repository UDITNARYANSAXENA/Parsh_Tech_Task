import "./preload.js";
import express from "express";
import cors from "cors";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import "dotenv/config";
import connectDB, { getLastDbError } from "./config/mongodb.js";
import connectCloudinary from "./config/cloudinary.js";
import adminRouter from "./routes/adminRoute.js";
import doctorRouter from "./routes/doctorRoute.js";
import userRouter from "./routes/userRoute.js";
import Razorpay from "razorpay";
import appointmentModel from "./models/appointmentModel.js";
import { PT_DEPARTMENTS, BOOKING_RULES } from "./utils/clinicCatalog.js";
import { getCorsOrigins, getEnv } from "./utils/env.js";
import mongoose from "mongoose";

const app = express();
const port = Number(getEnv("PORT", "4001")) || 4001;
const corsOrigins = getCorsOrigins();
connectDB();
connectCloudinary();

const corsOptions = {
  origin: corsOrigins === "*" ? true : corsOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "token", "atoken", "dtoken"],
  exposedHeaders: ["Content-Disposition"],
};

app.use(express.json());
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use("/api/admin", adminRouter);
app.use("/api/doctor", doctorRouter);
app.use("/api/user", userRouter);

// Parameter-driven service catalogue & rules metadata
app.get("/api/clinic/catalog", (req, res) => {
  res.json({
    success: true,
    departments: PT_DEPARTMENTS,
    rules: BOOKING_RULES,
  });
});

// Telehealth appointment summary for a room (used by Patient & Doctor video room)
app.get("/api/telehealth/room/:appointmentId", async (req, res) => {
  try {
    const appt = await appointmentModel.findById(req.params.appointmentId);
    if (!appt) {
      return res
        .status(404)
        .json({ success: false, message: "Consultation room not found" });
    }
    res.json({
      success: true,
      room: {
        appointmentId: appt._id,
        visitId: appt.visitId,
        roomId: appt.telehealth?.roomId || `room-${appt._id}`,
        department: appt.department,
        slotDate: appt.slotDate,
        slotTime: appt.slotTime,
        mode: appt.mode,
        pipelineStatus: appt.pipelineStatus,
        doctorName: appt.docData?.name,
        doctorImage: appt.docData?.image,
        patientName: appt.patientFor?.isDependent
          ? appt.patientFor.name
          : appt.userData?.name,
        patientWaiting: appt.telehealth?.patientWaiting || false,
        admitted: appt.telehealth?.admitted || false,
        chatMessages: appt.telehealth?.chatMessages || [],
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Env-driven payment fetch route
app.get("/payment/:paymentId", async (req, res) => {
  const { paymentId } = req.params;
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    return res
      .status(400)
      .json({ success: false, message: "Razorpay keys not configured" });
  }
  const razorpay = new Razorpay({ key_id, key_secret });
  try {
    const payment = await razorpay.payments.fetch(paymentId);
    if (!payment) return res.status(500).json();
    res.json({
      status: payment.status,
      method: payment.method,
      amount: payment.amount,
      currency: payment.currency,
      response: payment,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json("Internal server Error");
  }
});

app.get("/", (req, res) => {
  res.send("PT Clinic API working...");
});

app.get("/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  res.json({
    ok: true,
    db: states[mongoose.connection.readyState] || "unknown",
    dbError: getLastDbError() || null,
  });
});

app.use((err, req, res, next) => {
  console.error("Unhandled Express error:", err);
  res.status(500).json({ success: false, message: err.message || "Server error" });
});

// HTTP Server + Socket.io for WebRTC Telehealth Signaling, Waiting Room & In-Call Chat
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: corsOrigins === "*" ? true : corsOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const roomParticipants = new Map();

io.on("connection", (socket) => {
  socket.on("join-room", async ({ roomId, appointmentId, role, name }) => {
    if (!roomId) return;
    socket.join(roomId);
    socket.data = { roomId, appointmentId, role, name };

    if (!roomParticipants.has(roomId)) {
      roomParticipants.set(roomId, new Map());
    }
    roomParticipants.get(roomId).set(socket.id, { role, name, socketId: socket.id });

    if (role === "patient" && appointmentId) {
      await appointmentModel.findByIdAndUpdate(appointmentId, {
        "telehealth.patientWaiting": true,
      }).catch(() => {});
    }

    const peers = Array.from(roomParticipants.get(roomId).values());
    io.to(roomId).emit("room-peers", peers);
    socket.to(roomId).emit("peer-joined", { socketId: socket.id, role, name });
  });

  socket.on("admit-patient", async ({ roomId, appointmentId }) => {
    if (appointmentId) {
      await appointmentModel.findByIdAndUpdate(appointmentId, {
        "telehealth.admitted": true,
        "telehealth.patientWaiting": false,
        "telehealth.startedAt": Date.now(),
        pipelineStatus: "In consult",
      }).catch(() => {});
    }
    io.to(roomId).emit("patient-admitted", { admitted: true });
  });

  // WebRTC SDP / ICE signaling
  socket.on("webrtc-offer", ({ roomId, offer, to }) => {
    if (to) io.to(to).emit("webrtc-offer", { offer, from: socket.id });
    else socket.to(roomId).emit("webrtc-offer", { offer, from: socket.id });
  });

  socket.on("webrtc-answer", ({ roomId, answer, to }) => {
    if (to) io.to(to).emit("webrtc-answer", { answer, from: socket.id });
    else socket.to(roomId).emit("webrtc-answer", { answer, from: socket.id });
  });

  socket.on("webrtc-ice-candidate", ({ roomId, candidate, to }) => {
    if (to)
      io.to(to).emit("webrtc-ice-candidate", { candidate, from: socket.id });
    else
      socket
        .to(roomId)
        .emit("webrtc-ice-candidate", { candidate, from: socket.id });
  });

  // In-call persistent chat
  socket.on("chat-message", async ({ roomId, appointmentId, senderName, senderRole, message }) => {
    if (!roomId || !message?.trim()) return;
    const msg = {
      senderName: senderName || "Participant",
      senderRole: senderRole || "user",
      message: message.trim(),
      timestamp: Date.now(),
    };
    if (appointmentId) {
      await appointmentModel
        .findByIdAndUpdate(appointmentId, {
          $push: { "telehealth.chatMessages": msg },
        })
        .catch(() => {});
    }
    io.to(roomId).emit("chat-message", msg);
  });

  socket.on("disconnect", () => {
    const { roomId } = socket.data || {};
    if (roomId && roomParticipants.has(roomId)) {
      roomParticipants.get(roomId).delete(socket.id);
      const peers = Array.from(roomParticipants.get(roomId).values());
      io.to(roomId).emit("room-peers", peers);
      socket.to(roomId).emit("peer-left", { socketId: socket.id });
    }
  });
});

server.listen(port, () => console.log("PT Clinic Server started on", port));
