import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  tgId: { type: Number, required: true, index: { unique: true } },
  firstName: { type: String },
  lastName: { type: String },
  isBot: { type: Boolean },
  languageCode: { type: String },
  userName: { type: String, index: { unique: true, sparse: true } },
}, { timestamps: true });

// Export the model (default export to match server.js import)
const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
