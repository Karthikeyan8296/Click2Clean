import {
  View,
  Text,
  Pressable,
  Alert,
  FlatList,
  ActivityIndicator,
} from "react-native";
import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Entypo from "@expo/vector-icons/Entypo";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";
import { useAuth } from "@/context/AuthContext";

const Home = () => {
  const router = useRouter();

  type ReportStatus = "PENDING" | "ASSIGNED" | "COLLECTED" | "VERIFIED";

  type Report = {
    id: string;
    wasteType: string;
    amount: "Small" | "Medium" | "Large";
    locationText: string;
    createdAt: string; // for UI only
    status: ReportStatus;
  };

  const STATUS_TABS: Array<{ key: "ALL" | ReportStatus; label: string }> = [
    { key: "ALL", label: "All" },
    { key: "PENDING", label: "Pending" },
    { key: "ASSIGNED", label: "Assigned" },
    { key: "COLLECTED", label: "Collected" },
    { key: "VERIFIED", label: "Verified" },
  ];

  const MOCK_REPORTS: Report[] = [
    {
      id: "rpt_01",
      wasteType: "Plastic",
      amount: "Medium",
      locationText: "Near Bus Stand, Anna Nagar",
      createdAt: "Dec 27, 2025 • 2:35 PM",
      status: "PENDING",
    },
    {
      id: "rpt_02",
      wasteType: "Organic",
      amount: "Small",
      locationText: "Behind Temple Street",
      createdAt: "Dec 26, 2025 • 11:10 AM",
      status: "ASSIGNED",
    },
    {
      id: "rpt_03",
      wasteType: "E-Waste",
      amount: "Large",
      locationText: "Street 3, T Nagar",
      createdAt: "Dec 25, 2025 • 6:05 PM",
      status: "COLLECTED",
    },
    {
      id: "rpt_04",
      wasteType: "Mixed",
      amount: "Small",
      locationText: "Near Park Gate",
      createdAt: "Dec 24, 2025 • 9:20 AM",
      status: "VERIFIED",
    },
  ];

  function statusChipStyle(active: boolean) {
    return active
      ? "bg-neutral-900 border-neutral-900"
      : "bg-white border-neutral-200";
  }

  function statusChipTextStyle(active: boolean) {
    return active ? "text-white" : "text-neutral-800";
  }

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
      return d.toLocaleString(); // quick UI format
    } catch {
      return "";
    }
  }

  const { firebaseUser } = useAuth();
  const [filter, setFilter] = useState<"ALL" | ReportStatus>("ALL");
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  // Real-time Firestore listener
  useEffect(() => {
    if (!firebaseUser?.uid) {
      setReports([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const q = query(
      collection(db, "reports"),
      where("reporterId", "==", firebaseUser.uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Report[] = snap.docs.map((d) => {
          const data = d.data() as any;

          return {
            id: d.id,
            wasteType: data.wasteType ?? "Unknown",
            amount: (data.amount ?? "Small") as Report["amount"],
            locationText: data.addressText ?? "Location not available",
            createdAt: formatTimestamp(data.createdAt) || "Just now",
            status: (data.status ?? "PENDING") as ReportStatus,
            beforePhotoUrl: data.beforePhotoUrl,
          };
        });

        setReports(list);
        setLoading(false);
      },
      (err) => {
        console.log("Reports listener error:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [firebaseUser?.uid]);

  const filtered = useMemo(() => {
    if (filter === "ALL") return reports;
    return reports.filter((r) => r.status === filter);
  }, [filter, reports]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 pt-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-semibold text-neutral-900">
              My Reports
            </Text>
            <Text className="mt-1 text-sm text-neutral-600">
              Track waste reports and collection status
            </Text>
          </View>

          <Pressable
            onPress={() => {
              router.push("/(citizen)/citizenProfile");
            }}
            className="h-12 w-12 items-center justify-center rounded-full border border-neutral-200"
          >
            <FontAwesome name="user" size={24} color="black" />
          </Pressable>
        </View>

        {/* Status chips */}
        <View className="mt-5 flex-row gap-2">
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={STATUS_TABS}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => {
              const active = filter === item.key;
              return (
                <Pressable
                  onPress={() => setFilter(item.key)}
                  className={`mr-2 rounded-full border px-4 py-2 ${statusChipStyle(
                    active
                  )}`}
                >
                  <Text
                    className={`text-sm font-semibold ${statusChipTextStyle(
                      active
                    )}`}
                  >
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
            <ActivityIndicator size="large" color="#000000" />
            <Text className="mt-2 text-sm text-neutral-600">
              Fetching your reports…
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100">
              <MaterialIcons name="delete-outline" size={30} color="#111827" />
            </View>
            <Text className="mt-4 text-lg font-semibold text-neutral-900">
              No reports found
            </Text>
            <Text className="mt-1 text-sm text-neutral-600 text-center">
              Tap the + button to create your first waste report.
            </Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 120 }}
            renderItem={({ item }) => {
              const badge = statusBadge(item.status);

              return (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/(citizen)/reportDetails/[id]",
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
                      <Text className="mt-1 text-sm text-neutral-600">
                        {item.locationText}
                      </Text>
                      <Text className="mt-2 text-xs text-neutral-500">
                        {item.createdAt}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-2">
                      <MaterialIcons
                        name={badge.icon}
                        size={16}
                        color="#111827"
                      />
                      <Text className="text-xs font-semibold text-neutral-800">
                        {badge.label}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>

      {/* FAB */}
      <Pressable
        onPress={() => router.push("/(citizen)/newReport")}
        className="absolute bottom-8 right-6 h-14 w-14 items-center justify-center rounded-full bg-neutral-900"
        style={{
          shadowColor: "#000",
          shadowOpacity: 0.2,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        }}
      >
        <Entypo name="plus" size={26} color="white" />
      </Pressable>
    </SafeAreaView>
  );
};

export default Home;
