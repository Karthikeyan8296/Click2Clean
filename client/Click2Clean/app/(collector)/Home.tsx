import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Entypo from "@expo/vector-icons/Entypo";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import { useAuth } from "@/context/AuthContext";
import FontAwesome from "@expo/vector-icons/FontAwesome";

type ReportStatus = "PENDING" | "ASSIGNED" | "COLLECTED" | "VERIFIED";

type Report = {
  id: string;
  wasteType: string;
  amount: "Small" | "Medium" | "Large";
  addressText: string;
  createdAt: string;
  status: ReportStatus;
  assignedCollectorId?: string | null;
};

const TABS: Array<{
  key: "PENDING" | "MY_ASSIGNED" | "COLLECTED";
  label: string;
}> = [
  { key: "PENDING", label: "Pending" },
  { key: "MY_ASSIGNED", label: "Assigned to me" },
  { key: "COLLECTED", label: "Collected" },
];

function chipStyle(active: boolean) {
  return active
    ? "bg-neutral-900 border-neutral-900"
    : "bg-white border-neutral-200";
}
function chipText(active: boolean) {
  return active ? "text-white" : "text-neutral-800";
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

export default function Home() {
  const router = useRouter();
  const { firebaseUser, profile } = useAuth();

  const [tab, setTab] = useState<"PENDING" | "MY_ASSIGNED" | "COLLECTED">(
    "PENDING"
  );
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Guard: only collectors
    if (!firebaseUser?.uid) {
      setLoading(false);
      return;
    }

    // Base query: get latest reports
    const q = query(collection(db, "reports"), orderBy("createdAt", "desc"));

    setLoading(true);
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Report[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            wasteType: data.wasteType ?? "Unknown",
            amount: (data.amount ?? "Small") as Report["amount"],
            addressText: data.addressText ?? "Location not available",
            createdAt: formatTimestamp(data.createdAt) || "Just now",
            status: (data.status ?? "PENDING") as ReportStatus,
            assignedCollectorId: data.assignedCollectorId ?? null,
          };
        });
        setReports(list);
        setLoading(false);
      },
      (err) => {
        console.log("Collector reports error:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [firebaseUser?.uid]);

  const filtered = useMemo(() => {
    const uid = firebaseUser?.uid;
    if (!uid) return [];

    if (tab === "PENDING") return reports.filter((r) => r.status === "PENDING");
    if (tab === "COLLECTED")
      return reports.filter((r) => r.status === "COLLECTED");
    // MY_ASSIGNED
    return reports.filter(
      (r) => r.status === "ASSIGNED" && r.assignedCollectorId === uid
    );
  }, [tab, reports, firebaseUser?.uid]);

  if (profile?.role !== "collector") {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <Text className="text-neutral-900 font-semibold">
          Not a collector account
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 pt-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-semibold text-neutral-900">
              Collector
            </Text>
            <Text className="mt-1 text-sm text-neutral-600">
              Pick jobs and update status
            </Text>
          </View>
          <Pressable
            onPress={() => {
              router.push("/(collector)/collectorProfile");
            }}
            className="h-12 w-12 items-center justify-center rounded-full border border-neutral-200"
          >
            <FontAwesome name="user" size={24} color="black" />
          </Pressable>
        </View>

        {/* Tabs */}
        <View className="mt-4">
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={TABS}
            keyExtractor={(i) => i.key}
            renderItem={({ item }) => {
              const active = tab === item.key;
              return (
                <Pressable
                  onPress={() => setTab(item.key)}
                  className={`mr-2 rounded-full border px-4 py-2 ${chipStyle(active)}`}
                >
                  <Text className={`text-sm font-semibold ${chipText(active)}`}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      </View>

      {/* List */}
      <View className="flex-1 px-6 pt-4">
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#000" />
            <Text className="mt-2 text-sm text-neutral-600">Loading…</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100">
              <MaterialIcons name="inbox" size={30} color="#111827" />
            </View>
            <Text className="mt-4 text-lg font-semibold text-neutral-900">
              No jobs here
            </Text>
            <Text className="mt-1 text-sm text-neutral-600 text-center">
              Try another tab or wait for new reports.
            </Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
            renderItem={({ item }) => {
              return (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/(collector)/jobDetails/[id]",
                      params: { id: item.id },
                    })
                  }
                  className="mb-4 rounded-2xl border border-neutral-200 bg-white p-4"
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-3">
                      <Text className="text-base font-semibold text-neutral-900">
                        {item.wasteType} • {item.amount}
                      </Text>
                      <Text
                        className="mt-1 text-sm text-neutral-600"
                        numberOfLines={2}
                      >
                        {item.addressText}
                      </Text>
                      <Text className="mt-2 text-xs text-neutral-500">
                        {item.createdAt}
                      </Text>
                    </View>
                    <View className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-2 flex-row items-center gap-1">
                      <Entypo name="dot-single" size={18} color="#111827" />
                      <Text className="text-xs font-semibold text-neutral-800">
                        {item.status}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
