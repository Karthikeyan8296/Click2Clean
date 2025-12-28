import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/services/firebase";
import * as ImagePicker from "expo-image-picker";
import { uploadToCloudinary } from "./cloudinary";

export type WasteType = "Plastic" | "Organic" | "E-Waste" | "Mixed" | "Other";
export type AmountType = "Small" | "Medium" | "Large";

export type CreateReportInput = {
  reporterId: string;
  imageAsset: ImagePicker.ImagePickerAsset; // ✅ use asset, not uri string
  location: { lat: number; lng: number };
  addressText?: string;
  wasteType: WasteType;
  amount: AmountType;
};

export async function createReport(input: CreateReportInput) {
  // 1) Upload to Cloudinary
  const uploaded = await uploadToCloudinary(input.imageAsset);

  // 2) Store URL in Firestore
  const docRef = await addDoc(collection(db, "reports"), {
    reporterId: input.reporterId,

    beforePhotoUrl: uploaded.secureUrl,
    beforePhotoPublicId: uploaded.publicId, // optional but useful
    afterPhotoUrl: null,
    afterPhotoPublicId: null,

    location: input.location,
    addressText: input.addressText ?? "",

    wasteType: input.wasteType,
    amount: input.amount,

    status: "PENDING",
    assignedCollectorId: null,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}
