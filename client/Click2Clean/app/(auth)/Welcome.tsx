import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

type Role = "citizen" | "collector";

export default function welcome() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("citizen");

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 px-6 pt-10">
        {/* Header */}
        <View className="mb-10">
          <Text className="text-3xl font-bold text-neutral-900">
            Click2Clean
          </Text>
          <Text className="mt-1 text-base text-neutral-600">
            Report waste. Get it collected. Keep your city clean.
          </Text>
        </View>

        {/* Role cards */}
        <Text className="mb-3 text-sm font-medium text-neutral-700">
          Continue as
        </Text>

        <View className="gap-4">
          <Pressable
            onPress={() => setRole("citizen")}
            className={`rounded-2xl border p-5 ${
              role === "citizen"
                ? "border-neutral-900 bg-neutral-50"
                : "border-neutral-200 bg-white"
            }`}
          >
            <Text className="text-lg font-semibold text-neutral-900">
              Citizen
            </Text>
            <Text className="mt-1 text-sm text-neutral-600">
              Report waste with photo and location.
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setRole("collector")}
            className={`rounded-2xl border p-5 ${
              role === "collector"
                ? "border-neutral-900 bg-neutral-50"
                : "border-neutral-200 bg-white"
            }`}
          >
            <Text className="text-lg font-semibold text-neutral-900">
              Collector
            </Text>
            <Text className="mt-1 text-sm text-neutral-600">
              Accept jobs and mark waste as collected.
            </Text>
          </Pressable>
        </View>

        {/* Actions */}
        {/* Actions */}
        <View className="mt-8 gap-3">
          <Pressable
            onPress={() =>
              router.push({ pathname: "/(auth)/login", params: { role } })
            }
            className="h-14 items-center justify-center rounded-2xl bg-neutral-900"
          >
            <Text className="text-base font-semibold text-white">Log in</Text>
          </Pressable>

          {role === "citizen" ? (
            <Pressable
              onPress={() =>
                router.push({ pathname: "/(auth)/signUp", params: { role } })
              }
              className="h-14 items-center justify-center rounded-2xl border border-neutral-200 bg-white"
            >
              <Text className="text-base font-semibold text-neutral-900">
                Create account
              </Text>
            </Pressable>
          ) : (
            <></>
          )}
        </View>

        {/* Footer */}
        <Text className="mt-6 text-center text-xs text-neutral-500">
          By continuing, you agree to our Terms & Privacy Policy.
        </Text>
      </View>
    </SafeAreaView>
  );
}
