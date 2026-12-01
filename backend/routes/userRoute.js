import express from "express";
import {
  registerUser,
  loginUser,
  requestOtp,
  verifyOtpLogin,
  getProfile,
  updateProfile,
  manageFamilyMember,
  togglePreferredDoctor,
  getSlotQuote,
  holdSlot,
  bookAppointment,
  uploadReportFile,
  listAppointment,
  rescheduleAppointment,
  cancelAppointment,
  paymentRazorpay,
  verifyRazorpay,
  downloadPrescriptionPdf,
  downloadInvoicePdf,
} from "../controllers/userController.js";
import authUser from "../middlewares/authUser.js";
import upload from "../middlewares/multer.js";
import Razorpay from "razorpay";
import appointmentModel from "../models/appointmentModel.js";

const userRouter = express.Router();

userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);
userRouter.post("/request-otp", requestOtp);
userRouter.post("/verify-otp", verifyOtpLogin);

userRouter.get("/get-profile", authUser, getProfile);
userRouter.post(
  "/update-profile",
  upload.single("image"),
  authUser,
  updateProfile
);
userRouter.post("/family-members", authUser, manageFamilyMember);
userRouter.post("/preferred-doctor", authUser, togglePreferredDoctor);

userRouter.post("/quote", authUser, getSlotQuote);
userRouter.post("/hold-slot", authUser, holdSlot);
userRouter.post("/book-appointment", authUser, bookAppointment);
userRouter.post(
  "/upload-report",
  upload.single("report"),
  authUser,
  uploadReportFile
);
userRouter.get("/my-appointments", authUser, listAppointment);
userRouter.post("/reschedule-appointment", authUser, rescheduleAppointment);
userRouter.post("/cancel-appointment", authUser, cancelAppointment);
userRouter.post("/payment-razorpay", authUser, paymentRazorpay);
userRouter.post("/verifyRazorpay", authUser, verifyRazorpay);
userRouter.get(
  "/prescription-pdf/:appointmentId",
  authUser,
  downloadPrescriptionPdf
);
userRouter.get("/invoice-pdf/:appointmentId", authUser, downloadInvoicePdf);

// Legacy compatibility endpoints using env-driven Razorpay keys (never hardcoded)
userRouter.post("/orders", async (req, res) => {
  try {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_id || !key_secret) {
      return res
        .status(400)
        .json({ success: false, message: "Razorpay keys not configured" });
    }
    const razorpay = new Razorpay({ key_id, key_secret });
    const options = {
      amount: req.body.amount,
      currency: req.body.currency || process.env.CURRENCY || "INR",
      receipt: req.body.receipt || "receipt#1",
      payment_capture: 1,
    };
    const response = await razorpay.orders.create(options);
    return res.json({
      order_id: response.id,
      currency: response.currency,
      amount: response.amount,
      key: key_id,
      response,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send("Something Went Wrong");
  }
});

userRouter.post("/checkPayment/:paymentId", async (req, res) => {
  const { paymentId } = req.params;
  const { appointmentId } = req.body;
  try {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_id || !key_secret) {
      return res
        .status(400)
        .json({ success: false, message: "Razorpay keys not configured" });
    }
    const razorpay = new Razorpay({ key_id, key_secret });
    const payment = await razorpay.payments.fetch(paymentId);
    if (!payment) return res.status(500).json();

    if (
      (payment.status === "authorized" || payment.status === "captured") &&
      appointmentId
    ) {
      await appointmentModel.findByIdAndUpdate(appointmentId, {
        payment: true,
        pipelineStatus: "Confirmed",
        paymentDetails: {
          status: "Paid",
          method: `Razorpay (${payment.method || "online"})`,
          paymentId,
          paidAt: Date.now(),
        },
      });
    }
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

export default userRouter;
