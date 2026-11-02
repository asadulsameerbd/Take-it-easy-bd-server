import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";

// ============================================================
// Cloudinary Configuration
// ============================================================

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// ============================================================
// JWT Configuration
// ============================================================

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing from server environment.");
  }

  if (secret.length < 32) {
    throw new Error(
      `JWT_SECRET is too short (${secret.length} chars). Must be at least 32 characters.`,
    );
  }

  return secret;
};

// ============================================================
// Customer Token
// ============================================================

export const tokenFor = (user) => {
  if (!user?._id) {
    throw new Error("Valid customer ID is required.");
  }

  return jwt.sign(
    {
      sub: String(user._id),
      role: "customer",
    },
    getJwtSecret(),
    {
      expiresIn: "7d",
    },
  );
};

// ============================================================
// Admin Token
// ============================================================

export const tokenForAdmin = (email = "store-admin") => {
  return jwt.sign(
    {
      sub: "store-admin",
      role: "admin",
      email: String(email || "")
        .trim()
        .toLowerCase(),
    },
    getJwtSecret(),
    {
      expiresIn: "12h",
    },
  );
};

// ============================================================
// Extract Bearer Token
// ============================================================

const getBearerToken = (req) => {
  const authorization = req.headers?.authorization || "";

  const match = authorization.match(/^Bearer\s+(.+)$/i);

  return match ? match[1].trim() : null;
};

// ============================================================
// Customer Authentication
// ============================================================

export function auth(req, res, next) {
  try {
    const token = getBearerToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please log in first.",
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());

    if (decoded.role !== "customer" || !decoded.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid customer token.",
      });
    }

    req.userId = decoded.sub;

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Please log in again. Your session may have expired.",
    });
  }
}

// ============================================================
// Admin Authentication
// ============================================================

export function admin(req, res, next) {
  try {
    const token = getBearerToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Admin login required.",
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());

    if (decoded.role !== "admin" || !decoded.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin token.",
      });
    }

    req.adminId = decoded.sub;
    req.adminEmail = decoded.email || "";

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Admin login required. Please login again.",
    });
  }
}

// ============================================================
// Slug Helper
// ============================================================

export const slugify = (value) => {
  const slug = String(value || "product")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || `product-${Date.now()}`;
};

// ============================================================
// Cloudinary Upload
// Supports:
// 1. Base64 image
// 2. Data URL
// 3. HTTP / HTTPS image URL
// 4. Buffer
// ============================================================

export async function uploadToCloudinary(data, folder = "take-it-easy") {
  if (!data) {
    throw new Error("Image is required.");
  }

  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    throw new Error("Cloudinary credentials are missing.");
  }

  try {
    const options = {
      folder,
      resource_type: "image",
      transformation: [
        {
          quality: "auto:good",
          fetch_format: "auto",
        },
      ],
    };

    let result;

    // Remote image URL
    if (typeof data === "string" && /^https?:\/\//i.test(data)) {
      result = await cloudinary.uploader.upload(data, options);
    }

    // Base64 or Data URL
    else {
      let buffer;

      if (Buffer.isBuffer(data)) {
        buffer = data;
      } else if (typeof data === "string" && data.startsWith("data:")) {
        const match = data.match(
          /^data:image\/[a-zA-Z0-9.+-]+;base64,([\s\S]+)$/,
        );

        if (!match) {
          throw new Error("Invalid image data URL.");
        }

        buffer = Buffer.from(match[1], "base64");
      } else if (typeof data === "string") {
        const base64 = data.replace(/\s/g, "");

        if (!base64 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
          throw new Error("Invalid Base64 image data.");
        }

        buffer = Buffer.from(base64, "base64");

        if (
          buffer.toString("base64").replace(/=+$/, "") !==
          base64.replace(/=+$/, "")
        ) {
          throw new Error("Invalid Base64 image data.");
        }
      } else {
        throw new Error("Invalid image data format.");
      }

      if (!buffer.length) {
        throw new Error("Empty image data.");
      }

      result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          options,
          (error, uploadResult) => {
            if (error) {
              return reject(error);
            }

            if (!uploadResult?.secure_url) {
              return reject(
                new Error("Cloudinary did not return an image URL."),
              );
            }

            resolve(uploadResult);
          },
        );

        stream.end(buffer);
      });
    }

    if (!result?.secure_url) {
      throw new Error("Cloudinary image upload failed.");
    }

    return result.secure_url;
  } catch (error) {
    console.error("Cloudinary upload error:", error.message);

    throw new Error(error.message || "Cloudinary upload failed.");
  }
}

// Backward Compatibility
export const imgBB = uploadToCloudinary;

// ============================================================
// Telegram Notification
// ============================================================

export async function telegram(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    throw new Error("Telegram bot token or chat ID is missing.");
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: String(message),
        }),
      },
    );

    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(
        result.description || `Telegram API failed: ${response.status}`,
      );
    }

    console.log("Telegram notification sent successfully.");

    return result;
  } catch (error) {
    console.error("Telegram notification error:", error.message);

    throw new Error(error.message || "Telegram notification failed.");
  }
}
