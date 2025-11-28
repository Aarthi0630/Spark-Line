import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  text: { type: String, required: true },
  tgId: { type: Number, required: true, index: true },
  createdAt: { type: Date, default: () => new Date(), index: true },
}, { timestamps: true });

const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
export default Event;
