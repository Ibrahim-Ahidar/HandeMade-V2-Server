import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 20,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please use a valid email"],
    },

    password: {
      type: String,
      required: false,
      minlength: 6,
    },

    profilePicture: {
      type: String,
      default: "https://i.pravatar.cc/150?u=default",
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    isSeller: {
      type: Boolean,
      default: false,
    },

    isBanned: {
      type: Boolean,
      default: false,
      index: true,
    },

    shop: {
      name: String,
      bio: String,
      location: String,
    },

    refreshToken: {
      type: String,
      default: "",
    },

    /** Previous refresh token hash — accepted briefly after rotation (rapid reload race). */
    previousRefreshToken: {
      type: String,
      default: "",
    },

    previousRefreshTokenAt: {
      type: Date,
      default: null,
    },

    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.refreshToken;
        delete ret.previousRefreshToken;
        delete ret.previousRefreshTokenAt;
        ret.id = String(ret._id);
        return ret;
      },
    },
  }
);

const User = mongoose.model("user", userSchema);

export default User;
