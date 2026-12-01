import mongoose from "mongoose";

const slotHoldSchema = new mongoose.Schema({
  docId: { type: String, required: true },
  slotDate: { type: String, required: true },
  slotTime: { type: String, required: true },
  userId: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

slotHoldSchema.index({ docId: 1, slotDate: 1, slotTime: 1 }, { unique: true });

const slotHoldModel =
  mongoose.models.slotHold || mongoose.model("slotHold", slotHoldSchema);

export default slotHoldModel;
