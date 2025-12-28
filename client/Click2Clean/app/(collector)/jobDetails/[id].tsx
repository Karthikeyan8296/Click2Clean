import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Image,
  Linking,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Entypo from "@expo/vector-icons/Entypo";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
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
  location?: { lat: number; lng: number };
  status: ReportStatus;
  beforePhotoUrl?: string;
  assignedCollectorId?: string | null;
  createdAt?: any;
};

function statusBadge(status: ReportStatus) {
  switch (status) {
    case "PENDING":
      return { label: "Pending", icon: "hourglass-empty" as const };
    case "ASSIGNED":
      return { label: "Assigned", icon: "assignment-ind" as const };
    case "COLLECTED":
      return { label: "Collected", icon: "check-circle-outline" as const };
    case "VERIFIED":
      return { label: "Verified", icon: "verified" as const };
  }
}

function formatTimestamp(ts: any) {
  try {
    const d = ts?.toDate?.();
    if (!d) return "";
    return d.toLocaleString();
  } catch {
    return "";
  }
}

export default function JobDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { firebaseUser, profile } = useAuth();
  const [imgLoading, setImgLoading] = useState(true);
  const [imgError, setImgError] = useState(false);
  const [imgKey, setImgKey] = useState(0); // for retry

  const [loading, setLoading] = useState(true);
  const [job, setJob] = useState<JobDoc | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const uid = firebaseUser?.uid;

  useEffect(() => {
    // whenever the image URL changes, reset states
    setImgLoading(true);
    setImgError(false);
  }, [job?.beforePhotoUrl]);

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    const ref = doc(db, "reports", String(id));

    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setJob(null);
        } else {
          setJob(snap.data() as JobDoc);
        }
        setLoading(false);
      },
      (err) => {
        console.log("JobDetails listener error:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [id]);

  const badge = useMemo(() => {
    if (!job) return null;
    return statusBadge(job.status);
  }, [job?.status]);

  const openMaps = async () => {
    const lat = job?.location?.lat;
    const lng = job?.location?.lng;
    if (lat == null || lng == null) {
      Alert.alert("No location", "Location coordinates are not available.");
      return;
    }
    const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    await Linking.openURL(url);
  };

  const canAccept =
    !!uid &&
    job?.status === "PENDING" &&
    (job?.assignedCollectorId == null || job?.assignedCollectorId === "");

  const assignedToMe = !!uid && job?.assignedCollectorId === uid;

  const canCollectProof = assignedToMe && job?.status === "ASSIGNED";

  const isLockedByOtherCollector =
    job?.assignedCollectorId &&
    uid &&
    job.assignedCollectorId !== uid &&
    job.status !== "PENDING";

  const handleAccept = async () => {
    if (!uid || !id || !job) return;

    // Safety: prevent accept if already assigned
    if (!canAccept) {
      Alert.alert("Not available", "This job is already assigned.");
      return;
    }

    Alert.alert("Accept job", "Do you want to accept this job?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Accept",
        onPress: async () => {
          setActionLoading(true);
          try {
            await updateDoc(doc(db, "reports", String(id)), {
              status: "ASSIGNED",
              assignedCollectorId: uid,
              updatedAt: serverTimestamp(),
            });
          } catch (e: any) {
            Alert.alert("Failed", e?.message ?? "Could not accept job");
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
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
        <ActivityIndicator size="large" color="#000000" />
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
            Job Details
          </Text>
          <View className="h-11 w-11" />
        </View>

        <View className="flex-1 items-center justify-center">
          <Text className="text-lg font-semibold text-neutral-900">
            Job not found
          </Text>
          <Text className="mt-1 text-sm text-neutral-600 text-center">
            This report may have been deleted.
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
          Job Details
        </Text>
        <View className="h-11 w-11" />
      </View>

      <View className="px-6 pt-4 pb-10">
        {/* Photo */}
        <View className="rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-50">
          {job.beforePhotoUrl ? (
            <View style={{ width: "100%", height: 240 }}>
              <Image
                key={`${job.beforePhotoUrl}-${imgKey}`}
                source={{ uri: job.beforePhotoUrl }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
                onLoadStart={() => {
                  setImgLoading(true);
                  setImgError(false);
                }}
                onLoadEnd={() => setImgLoading(false)}
                onError={(e) => {
                  console.log("Image load error:", e?.nativeEvent);
                  setImgLoading(false);
                  setImgError(true);
                }}
              />

              {/* Loader overlay */}
              {imgLoading ? (
                <View className="absolute inset-0 items-center justify-center bg-neutral-100">
                  <ActivityIndicator color="#000" />
                  <Text className="mt-2 text-xs text-neutral-600">
                    Loading photo…
                  </Text>
                </View>
              ) : null}

              {/* Error overlay */}
              {!imgLoading && imgError ? (
                <View className="absolute inset-0 items-center justify-center bg-neutral-100 px-6">
                  <Text className="text-sm font-semibold text-neutral-900">
                    Failed to load image
                  </Text>
                  <Text className="mt-1 text-xs text-neutral-600 text-center">
                    Check your internet or try again.
                  </Text>

                  <Pressable
                    onPress={() => {
                      setImgKey((k) => k + 1); // force Image remount
                      setImgLoading(true);
                      setImgError(false);
                    }}
                    className="mt-3 rounded-full bg-neutral-900 px-5 py-2"
                  >
                    <Text className="text-white font-semibold">Retry</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : (
            <View className="h-[240px] items-center justify-center">
              <Text className="text-neutral-600">No photo</Text>
            </View>
          )}
        </View>

        {/* Status + Meta */}
        <View className="mt-4 flex-row items-center justify-between">
          <View>
            <Text className="text-base font-semibold text-neutral-900">
              {job.wasteType} • {job.amount}
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">
              {formatTimestamp(job.createdAt)}
            </Text>
          </View>

          <View className="flex-row items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-4 py-2">
            <MaterialIcons name={badge!.icon} size={18} color="#111827" />
            <Text className="text-sm font-semibold text-neutral-900">
              {badge!.label}
            </Text>
          </View>
        </View>

        {/* Location */}
        <View className="mt-5 rounded-2xl border border-neutral-200 bg-white p-4">
          <Text className="text-xs font-semibold text-neutral-500">
            LOCATION
          </Text>
          <Text className="mt-1 text-sm text-neutral-800">
            {job.addressText || "Address not available"}
          </Text>

          <Pressable
            onPress={openMaps}
            className="mt-3 h-12 rounded-2xl border border-neutral-200 bg-neutral-50 items-center justify-center"
          >
            <Text className="text-neutral-900 font-semibold">Open in Maps</Text>
          </Pressable>
        </View>

        {/* Assignment info */}
        <View className="mt-4 rounded-2xl border border-neutral-200 bg-white p-4">
          <Text className="text-xs font-semibold text-neutral-500">
            ASSIGNMENT
          </Text>

          {job.assignedCollectorId ? (
            <Text className="mt-1 text-sm text-neutral-900 font-semibold">
              {assignedToMe
                ? "Assigned to you"
                : "Assigned to another collector"}
            </Text>
          ) : (
            <Text className="mt-1 text-sm text-neutral-700">
              Not assigned yet
            </Text>
          )}

          {isLockedByOtherCollector ? (
            <Text className="mt-2 text-xs text-red-600">
              This job is locked because it’s assigned to someone else.
            </Text>
          ) : null}
        </View>

        {/* Actions */}
        <View className="mt-5 gap-3">
          {/* Accept */}
          {canAccept ? (
            <Pressable
              onPress={handleAccept}
              disabled={actionLoading}
              className="h-14 items-center justify-center rounded-2xl bg-neutral-900"
            >
              {actionLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-base font-semibold text-white">
                  Accept Job
                </Text>
              )}
            </Pressable>
          ) : null}

          {/* Collect proof */}
          {canCollectProof ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/(collector)/collectorProof/[id]",
                  params: { id: String(id) },
                })
              }
              className="h-14 items-center justify-center rounded-2xl border border-neutral-200 bg-white"
            >
              <Text className="text-base font-semibold text-neutral-900">
                Collect Proof (After Photo)
              </Text>
            </Pressable>
          ) : null}

          {/* If assigned but not yours */}
          {!canAccept &&
          !canCollectProof &&
          job.status !== "COLLECTED" &&
          !assignedToMe ? (
            <View className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
              <Text className="text-sm font-semibold text-neutral-800">
                No actions available
              </Text>
              <Text className="mt-1 text-xs text-neutral-600">
                This job may be assigned to someone else or already completed.
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
