import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Entypo from "@expo/vector-icons/Entypo";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/services/firebase";

type ReportStatus = "PENDING" | "ASSIGNED" | "COLLECTED" | "VERIFIED";

type ReportDoc = {
  reporterId: string;
  beforePhotoUrl: string;
  beforePhotoPublicId?: string | null;
  afterPhotoUrl?: string | null;

  wasteType: string;
  amount: string;

  addressText?: string;
  location?: { lat: number; lng: number };

  status: ReportStatus;
  assignedCollectorId?: string | null;

  createdAt?: any; // Firestore Timestamp
};

type UserDoc = {
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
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

export default function ReportDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<ReportDoc | null>(null);

  //Image loading states
  const [imgLoading, setImgLoading] = useState(true);
  const [imgError, setImgError] = useState(false);
  const [imgKey, setImgKey] = useState(0);

  // Collector info
  const [collectorLoading, setCollectorLoading] = useState(false);
  const [collector, setCollector] = useState<UserDoc | null>(null);

  // Live report listener
  useEffect(() => {
    if (!id) return;

    setLoading(true);
    const ref = doc(db, "reports", String(id));

    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setReport(null);
        } else {
          setReport(snap.data() as ReportDoc);
        }
        setLoading(false);
      },
      (err) => {
        console.log("ReportDetails listener error:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [id]);

  // reset image loader when URL changes
  useEffect(() => {
    setImgLoading(true);
    setImgError(false);
  }, [report?.beforePhotoUrl]);

  const badge = useMemo(() => {
    if (!report) return null;
    return statusBadge(report.status);
  }, [report?.status]);

  // Fetch collector doc when assignedCollectorId changes
  useEffect(() => {
    const cid = report?.assignedCollectorId;
    if (!cid) {
      setCollector(null);
      setCollectorLoading(false);
      return;
    }

    setCollectorLoading(true);
    const ref = doc(db, "users", cid);

    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) setCollector(null);
        else setCollector(snap.data() as UserDoc);
        setCollectorLoading(false);
      },
      (err) => {
        console.log("Collector fetch error:", err);
        setCollector(null);
        setCollectorLoading(false);
      }
    );

    return () => unsub();
  }, [report?.assignedCollectorId]);

  const openMaps = async () => {
    const lat = report?.location?.lat;
    const lng = report?.location?.lng;
    if (lat == null || lng == null) return;

    const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    await Linking.openURL(url);
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#000000" />
      </SafeAreaView>
    );
  }

  if (!report) {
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
            Report Details
          </Text>
          <View className="h-11 w-11" />
        </View>

        <View className="flex-1 items-center justify-center">
          <Text className="text-lg font-semibold text-neutral-900">
            Report not found
          </Text>
          <Text className="mt-1 text-sm text-neutral-600 text-center">
            This report may have been deleted or the ID is invalid.
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="mt-5 h-12 rounded-2xl bg-neutral-900 px-5 items-center justify-center"
          >
            <Text className="text-white font-semibold">Go back</Text>
          </Pressable>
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
          Report Details
        </Text>
        <View className="h-11 w-11" />
      </View>

      <ScrollView className="flex-1">
        <View className="px-6 pt-4 pb-8">
          {/* Photo with loader + error */}
          <View className="rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-50">
            {report.beforePhotoUrl ? (
              <View style={{ width: "100%", height: 240 }}>
                <Image
                  key={`${report.beforePhotoUrl}-${imgKey}`}
                  source={{ uri: report.beforePhotoUrl }}
                  style={{ width: "100%", height: "100%" }}
                  resizeMode="cover"
                  onLoadStart={() => {
                    setImgLoading(true);
                    setImgError(false);
                  }}
                  onLoadEnd={() => setImgLoading(false)}
                  onError={(e) => {
                    console.log("Report image load error:", e?.nativeEvent);
                    setImgLoading(false);
                    setImgError(true);
                  }}
                />

                {imgLoading ? (
                  <View className="absolute inset-0 items-center justify-center bg-neutral-100">
                    <ActivityIndicator color="#000" />
                    <Text className="mt-2 text-xs text-neutral-600">
                      Loading photo…
                    </Text>
                  </View>
                ) : null}

                {!imgLoading && imgError ? (
                  <View className="absolute inset-0 items-center justify-center bg-neutral-100 px-6">
                    <Text className="text-sm font-semibold text-neutral-900">
                      Failed to load photo
                    </Text>
                    <Text className="mt-1 text-xs text-neutral-600 text-center">
                      Check your internet and try again.
                    </Text>
                    <Pressable
                      onPress={() => {
                        setImgKey((k) => k + 1);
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

          {/* Status */}
          <View className="mt-4 flex-row items-center justify-between">
            <View>
              <Text className="text-base font-semibold text-neutral-900">
                Status
              </Text>
              <Text className="mt-1 text-sm text-neutral-600">
                {formatTimestamp(report.createdAt)}
              </Text>
            </View>

            <View className="flex-row items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-4 py-2">
              <MaterialIcons name={badge!.icon} size={18} color="#111827" />
              <Text className="text-sm font-semibold text-neutral-900">
                {badge!.label}
              </Text>
            </View>
          </View>

          {/* Key details */}
          <View className="mt-5 rounded-2xl border border-neutral-200 bg-white p-4">
            <View className="flex-row justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-xs font-semibold text-neutral-500">
                  WASTE TYPE
                </Text>
                <Text className="mt-1 text-base font-semibold text-neutral-900">
                  {report.wasteType}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-xs font-semibold text-neutral-500">
                  AMOUNT
                </Text>
                <Text className="mt-1 text-base font-semibold text-neutral-900">
                  {report.amount}
                </Text>
              </View>
            </View>

            <View className="mt-4">
              <Text className="text-xs font-semibold text-neutral-500">
                LOCATION
              </Text>
              <Text className="mt-1 text-sm text-neutral-800">
                {report.addressText || "Address not available"}
              </Text>

              {report.location?.lat != null && report.location?.lng != null ? (
                <Pressable
                  onPress={openMaps}
                  className="mt-3 h-12 rounded-2xl border border-neutral-200 bg-neutral-50 items-center justify-center"
                >
                  <Text className="text-neutral-900 font-semibold">
                    Open in Maps
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Collector */}
          <View className="mt-4 rounded-2xl border border-neutral-200 bg-white p-4">
            <Text className="text-xs font-semibold text-neutral-500">
              ASSIGNED COLLECTOR
            </Text>

            {!report.assignedCollectorId ? (
              <Text className="mt-1 text-sm text-neutral-700">
                Not assigned yet
              </Text>
            ) : collectorLoading ? (
              <View className="mt-2 flex-row items-center gap-2">
                <ActivityIndicator size="small" color="#000" />
                <Text className="text-sm text-neutral-700">
                  Loading collector…
                </Text>
              </View>
            ) : (
              <>
                <Text className="mt-1 text-sm text-neutral-900 font-semibold">
                  {collector?.name || "Collector"}
                </Text>
                {collector?.email ? (
                  <Text className="mt-1 text-xs text-neutral-600">
                    {`+91 ${collector.phone}`}
                  </Text>
                ) : null}
                <Text className="mt-2 text-xs text-neutral-400">
                  ID: {report.assignedCollectorId}
                </Text>
              </>
            )}

            <Text className="mt-2 text-xs text-neutral-500">
              When a collector is assigned, you’ll see their details here.
            </Text>
          </View>

          {/* Timeline (simple MVP) */}
          <View className="mt-4 rounded-2xl border border-neutral-200 bg-white p-4">
            <Text className="text-xs font-semibold text-neutral-500">
              PROGRESS
            </Text>

            {(
              ["PENDING", "ASSIGNED", "COLLECTED", "VERIFIED"] as ReportStatus[]
            ).map((s) => {
              const done =
                (report.status === "PENDING" && s === "PENDING") ||
                (report.status === "ASSIGNED" &&
                  (s === "PENDING" || s === "ASSIGNED")) ||
                (report.status === "COLLECTED" &&
                  (s === "PENDING" || s === "ASSIGNED" || s === "COLLECTED")) ||
                report.status === "VERIFIED";

              return (
                <View key={s} className="mt-3 flex-row items-center gap-3">
                  <View
                    className={`h-7 w-7 items-center justify-center rounded-full ${
                      done ? "bg-neutral-900" : "bg-neutral-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${done ? "text-white" : "text-neutral-700"}`}
                    >
                      {done ? "✓" : "•"}
                    </Text>
                  </View>
                  <Text
                    className={`text-sm font-semibold ${done ? "text-neutral-900" : "text-neutral-500"}`}
                  >
                    {statusBadge(s).label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
