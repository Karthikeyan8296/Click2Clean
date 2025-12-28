import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Entypo from "@expo/vector-icons/Entypo";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as ImagePicker from "expo-image-picker";
import {
  doc,
  onSnapshot,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import { useAuth } from "@/context/AuthContext";

type ReportStatus = "PENDING" | "ASSIGNED" | "COLLECTED" | "VERIFIED";

type JobDoc = {
  wasteType: string;
  amount: "Small" | "Medium" | "Large";
  addressText?: string;
  status: ReportStatus;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string | null;
  assignedCollectorId?: string | null;
};

const CLOUD_NAME = "diq0fktts";
const UPLOAD_PRESET = "click2clean_unsigned";

async function uploadToCloudinary(localUri: string) {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error("Cloudinary env missing. Check .env and restart expo -c");
  }

  const form = new FormData();
  form.append("file", {
    uri: localUri,
    name: `after_${Date.now()}.jpg`,
    type: "image/jpeg",
  } as any);
  form.append("upload_preset", UPLOAD_PRESET);
  form.append("folder", "click2clean/reports_after"); // optional folder

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: form,
    }
  );

  const json = await res.json();
  if (!res.ok) {
    console.log("Cloudinary error:", json);
    throw new Error(json?.error?.message || "Cloudinary upload failed");
  }

  return {
    secure_url: json.secure_url as string,
    public_id: json.public_id as string,
  };
}

export default function CollectorProof() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { firebaseUser, profile } = useAuth();

  const uid = firebaseUser?.uid;

  const [loading, setLoading] = useState(true);
  const [job, setJob] = useState<JobDoc | null>(null);

  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!id) return;

    const ref = doc(db, "reports", String(id));
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) setJob(null);
        else setJob(snap.data() as JobDoc);
        setLoading(false);
      },
      (err) => {
        console.log("CollectProof listener error:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [id]);

  const assignedToMe = !!uid && job?.assignedCollectorId === uid;
  const canSubmit = assignedToMe && job?.status === "ASSIGNED";

  const pickImage = async () => {
    // Permission
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission required", "Please allow gallery permission.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });

    if (result.canceled) return;
    setPickedUri(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission required", "Please allow camera permission.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      allowsEditing: false,
    });

    if (result.canceled) return;
    setPickedUri(result.assets[0].uri);
  };

  const submitProof = async () => {
    if (!id || !pickedUri) return;

    if (!canSubmit) {
      Alert.alert(
        "Not allowed",
        "You can only submit proof for jobs assigned to you."
      );
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadToCloudinary(pickedUri);

      await updateDoc(doc(db, "reports", String(id)), {
        afterPhotoUrl: uploaded.secure_url,
        afterPhotoPublicId: uploaded.public_id,
        status: "COLLECTED",
        updatedAt: serverTimestamp(),
      });

      Alert.alert("Success", "Marked as collected.");
      router.replace("/(collector)/home");
    } catch (e: any) {
      Alert.alert("Submit failed", e?.message ?? "Please try again");
    } finally {
      setUploading(false);
    }
  };

  if (profile?.role !== "collector") {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <Text className="text-neutral-900 font-semibold">
          Not a collector account
        </Text>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#000" />
      </SafeAreaView>
    );
  }

  if (!job) {
    return (
      <SafeAreaView className="flex-1 bg-white px-6">
        <View className="pt-4 flex-row items-center justify-between">
          <Pressable
            onPress={() => router.back()}
            className="h-11 w-11 items-center justify-center rounded-full border border-neutral-200"
          >
            <Entypo name="chevron-left" size={22} color="#111827" />
          </Pressable>
          <Text className="text-lg font-semibold text-neutral-900">
            Collect Proof
          </Text>
          <View className="h-11 w-11" />
        </View>

        <View className="flex-1 items-center justify-center">
          <Text className="text-lg font-semibold text-neutral-900">
            Job not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 pt-4 flex-row items-center justify-between">
        <Pressable
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full border border-neutral-200"
        >
          <Entypo name="chevron-left" size={22} color="#111827" />
        </Pressable>
        <Text className="text-lg font-semibold text-neutral-900">
          Collect Proof
        </Text>
        <View className="h-11 w-11" />
      </View>

      <View className="px-6 pt-4 pb-10">
        {/* Job summary */}
        <View className="rounded-2xl border border-neutral-200 bg-white p-4">
          <Text className="text-base font-semibold text-neutral-900">
            {job.wasteType} • {job.amount}
          </Text>
          <Text className="mt-1 text-sm text-neutral-600" numberOfLines={2}>
            {job.addressText || "Address not available"}
          </Text>

          <View className="mt-3 flex-row items-center gap-2">
            <View className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1">
              <Text className="text-xs font-semibold text-neutral-800">
                {job.status}
              </Text>
            </View>
            {assignedToMe ? (
              <View className="rounded-full bg-green-50 border border-green-200 px-3 py-1">
                <Text className="text-xs font-semibold text-green-700">
                  Assigned to you
                </Text>
              </View>
            ) : (
              <View className="rounded-full bg-red-50 border border-red-200 px-3 py-1">
                <Text className="text-xs font-semibold text-red-700">
                  Not yours
                </Text>
              </View>
            )}
          </View>

          {!canSubmit ? (
            <Text className="mt-3 text-xs text-neutral-500">
              You can submit proof only when the job is ASSIGNED to you.
            </Text>
          ) : null}
        </View>

        {/* Picked image */}
        <View className="mt-4 rounded-2xl border border-neutral-200 bg-neutral-50 overflow-hidden">
          {pickedUri ? (
            <Image
              source={{ uri: pickedUri }}
              style={{ width: "100%", height: 240 }}
              resizeMode="cover"
            />
          ) : (
            <View className="h-[240px] items-center justify-center">
              <MaterialIcons name="photo-camera" size={30} color="#111827" />
              <Text className="mt-2 text-sm text-neutral-700">
                Add after-collection photo
              </Text>
            </View>
          )}
        </View>

        {/* Buttons */}
        <View className="mt-4 gap-3">
          <Pressable
            onPress={takePhoto}
            className="h-14 items-center justify-center rounded-2xl bg-neutral-900"
          >
            <Text className="text-base font-semibold text-white">
              Take Photo
            </Text>
          </Pressable>

          <Pressable
            onPress={pickImage}
            className="h-14 items-center justify-center rounded-2xl border border-neutral-200 bg-white"
          >
            <Text className="text-base font-semibold text-neutral-900">
              Choose from Gallery
            </Text>
          </Pressable>

          <Pressable
            onPress={submitProof}
            disabled={!pickedUri || !canSubmit || uploading}
            className={`h-14 items-center justify-center rounded-2xl ${
              !pickedUri || !canSubmit || uploading
                ? "bg-neutral-300"
                : "bg-green-600"
            }`}
          >
            {uploading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-base font-semibold text-white">
                Submit Proof & Mark Collected
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
