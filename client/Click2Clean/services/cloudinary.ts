import * as ImagePicker from "expo-image-picker";

const CLOUD_NAME = "diq0fktts";
const UPLOAD_PRESET = "click2clean_unsigned";

// Cloudinary upload endpoint
const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

export async function uploadToCloudinary(asset: ImagePicker.ImagePickerAsset) {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      "Cloudinary env missing. Check EXPO_PUBLIC_CLOUDINARY_* in .env"
    );
  }

  const form = new FormData();

  // Expo gives you a local uri
  const uri = asset.uri;

  // Best-effort filename + type
  const fileName =
    asset.fileName ?? uri.split("/").pop() ?? `photo_${Date.now()}.jpg`;

  const mimeType = asset.mimeType ?? "image/jpeg";

  form.append("file", {
    uri,
    name: fileName,
    type: mimeType,
  } as any);

  form.append("upload_preset", UPLOAD_PRESET);
  form.append("folder", "click2clean/reports"); // optional (also can be forced via preset)

  const res = await fetch(CLOUDINARY_URL, {
    method: "POST",
    body: form,
  });

  const data = await res.json();

  if (!res.ok) {
    // Cloudinary usually returns { error: { message } }
    const msg = data?.error?.message || "Cloudinary upload failed";
    throw new Error(msg);
  }

  return {
    secureUrl: data.secure_url as string,
    publicId: data.public_id as string,
    width: data.width as number,
    height: data.height as number,
  };
}
