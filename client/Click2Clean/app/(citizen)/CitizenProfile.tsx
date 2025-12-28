import { View, Text, Alert, Pressable, ActivityIndicator } from "react-native";
import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "expo-router";
import Entypo from "@expo/vector-icons/Entypo";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import {
  collection,
  getCountFromServer,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/services/firebase";

type StatCardProps = { label: string; value: number | string };

const StatCard = ({ label, value }: StatCardProps) => {
  return (
    <View className="flex-1 rounded-2xl border border-neutral-200 bg-white p-4">
      <Text className="text-xs font-semibold text-neutral-500">{label}</Text>
      <Text className="mt-1 text-xl font-semibold text-neutral-900">
        {value}
      </Text>
    </View>
  );
};

const RowItem = ({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onPress?: () => void;
}) => {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between rounded-2xl border border-neutral-200 bg-white px-4 py-4"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-neutral-100">
          {icon}
        </View>
        <View>
          <Text className="text-sm font-semibold text-neutral-900">
            {title}
          </Text>
          {subtitle ? (
            <Text className="mt-0.5 text-xs text-neutral-600">{subtitle}</Text>
          ) : null}
        </View>
      </View>
      <Entypo name="chevron-right" size={18} color="#111827" />
    </Pressable>
  );
};

export default function CitizenProfile() {
  const { logout, firebaseUser, profile } = useAuth();
  const router = useRouter();

  const [loadingStats, setLoadingStats] = useState(true);
  const [totalReports, setTotalReports] = useState(0);
  const [pendingReports, setPendingReports] = useState(0);
  const [collectedReports, setCollectedReports] = useState(0);

  const displayName = profile?.name || "Citizen";
  const email = firebaseUser?.email || profile?.email || "";
  const role = profile?.role || "citizen";

  const initials = useMemo(() => {
    const parts = (displayName || "").trim().split(" ").filter(Boolean);
    const first = parts[0]?.[0] ?? "C";
    const second = parts.length > 1 ? parts[1]?.[0] : "";
    return (first + second).toUpperCase();
  }, [displayName]);

  const handleLogout = async () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/");
        },
      },
    ]);
  };

  // ✅ Fetch stats (server-side counts)
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid) {
      setLoadingStats(false);
      return;
    }

    const loadCounts = async () => {
      setLoadingStats(true);
      try {
        const base = query(
          collection(db, "reports"),
          where("reporterId", "==", uid)
        );
        const pending = query(
          collection(db, "reports"),
          where("reporterId", "==", uid),
          where("status", "==", "PENDING")
        );
        const collected = query(
          collection(db, "reports"),
          where("reporterId", "==", uid),
          where("status", "==", "COLLECTED")
        );

        const [totalSnap, pendingSnap, collectedSnap] = await Promise.all([
          getCountFromServer(base),
          getCountFromServer(pending),
          getCountFromServer(collected),
        ]);

        setTotalReports(totalSnap.data().count);
        setPendingReports(pendingSnap.data().count);
        setCollectedReports(collectedSnap.data().count);
      } catch (e) {
        // If rules/index cause issues, just keep stats at 0
        console.log("Profile stats error:", e);
      } finally {
        setLoadingStats(false);
      }
    };

    loadCounts();
  }, [firebaseUser?.uid]);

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
        <Text className="text-lg font-semibold text-neutral-900">Profile</Text>
        <View className="h-11 w-11" />
      </View>

      <View className="px-6 pt-6">
        {/* Profile card */}
        <View className="rounded-3xl border border-neutral-200 bg-white p-5">
          <View className="flex-row items-center gap-4">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-neutral-900">
              <Text className="text-white text-xl font-semibold">
                {initials}
              </Text>
            </View>

            <View className="flex-1">
              <Text className="text-lg font-semibold text-neutral-900">
                {displayName}
              </Text>
              <Text className="mt-1 text-sm text-neutral-600">{email}</Text>

              <View className="mt-3 self-start rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1">
                <Text className="text-xs font-semibold text-neutral-800">
                  {role.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>

          {/* Stats */}
          <View className="mt-5 flex-row gap-3">
            {loadingStats ? (
              <View className="flex-1 items-center justify-center py-6">
                <ActivityIndicator color="#000000" />
                <Text className="mt-2 text-xs text-neutral-600">
                  Loading stats…
                </Text>
              </View>
            ) : (
              <>
                <StatCard label="Total reports" value={totalReports} />
                <StatCard label="Pending" value={pendingReports} />
                <StatCard label="Collected" value={collectedReports} />
              </>
            )}
          </View>
        </View>

        {/* Actions */}
        <View className="mt-5 gap-3">
          <RowItem
            icon={<MaterialIcons name="edit" size={20} color="#111827" />}
            title="Edit profile"
            subtitle="Update your name (later)"
            onPress={() =>
              Alert.alert("Coming soon", "We will add edit profile next.")
            }
          />
          <RowItem
            icon={
              <MaterialIcons name="help-outline" size={20} color="#111827" />
            }
            title="Help & Support"
            subtitle="FAQ and contact"
            onPress={() =>
              Alert.alert("Coming soon", "Support page will be added.")
            }
          />
          <RowItem
            icon={
              <MaterialIcons name="info-outline" size={20} color="#111827" />
            }
            title="About Click2Clean"
            subtitle="Version and project info"
            onPress={() =>
              Alert.alert("Click2Clean", "Final year waste reporting MVP.")
            }
          />
        </View>

        {/* Logout */}
        <Pressable
          onPress={handleLogout}
          className="mt-6 h-14 items-center justify-center rounded-2xl bg-red-50 border border-red-200"
        >
          <Text className="text-base font-semibold text-red-600">Log out</Text>
        </Pressable>

        <Text className="mt-4 text-center text-xs text-neutral-400">
          Click2Clean • Citizen App
        </Text>
      </View>
    </SafeAreaView>
  );
}
