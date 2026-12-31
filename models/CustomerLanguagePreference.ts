
import mongoose, { Schema, models, model } from "mongoose";

const CustomerLanguagePreferenceSchema = new Schema(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: "Business",
      required: true,
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },
    language: {
      type: String,
      enum: ["hi", "en", "hinglish"],
      required: true,
    },
  },
  { timestamps: true }
);

CustomerLanguagePreferenceSchema.index(
  { businessId: 1, customerPhone: 1 },
  { unique: true }
);

const CustomerLanguagePreference =
  models.CustomerLanguagePreference ||
  model(
    "CustomerLanguagePreference",
    CustomerLanguagePreferenceSchema
  );

export default CustomerLanguagePreference;
