import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Entypo from "@expo/vector-icons/Entypo";
import { useAuth } from "@/context/AuthContext";

export default function login() {
  const { login } = useAuth();

  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();

  const roleLabel = useMemo(() => {
    if (params?.role === "collector") return "Collector";
    return "Citizen";
  }, [params?.role]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="flex-1 px-6 pt-10">
          {/* Top */}
          <Pressable onPress={() => router.back()} className="mb-6">
            <Entypo name="chevron-left" size={24} color="black" />
          </Pressable>

          <Text className="text-3xl font-semibold text-neutral-900">
            Log in
          </Text>
          <Text className="mt-2 text-base text-neutral-600">
            Continue as <Text className="font-semibold">{roleLabel}</Text>
          </Text>

          {/* Form */}
          <View className="mt-8 gap-4">
            <View className="rounded-2xl border border-neutral-200 bg-white px-4 py-3">
              <Text className="mb-4 text-xs font-semibold text-neutral-600">
                Email
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
                className="text-base text-neutral-900"
                style={{
                  lineHeight: 16,
                  paddingVertical: 0,
                }}
              />
            </View>

            <View className="rounded-2xl border border-neutral-200 bg-white px-4 py-3">
              <Text className="mb-4 text-xs font-semibold text-neutral-600">
                Password
              </Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#9CA3AF"
                secureTextEntry
                className="text-base text-neutral-900"
                style={{
                  lineHeight: 16,
                  paddingVertical: 0,
                }}
              />
            </View>

            <Pressable
              onPress={async () => {
                try {
                  setLoading(true);
                  const res = await login(email, password);
                  console.log(res);
                  router.replace("/");
                  //index.ts will navigate to the appropriate screen after login
                } catch (e: any) {
                  Alert.alert("Login failed", e?.message ?? "Please try again");
                } finally {
                  setLoading(false);
                }
              }}
              className="mt-2 h-14 items-center justify-center rounded-2xl bg-neutral-900"
            >
              <Text className="text-base font-semibold text-white">
                {loading ? <ActivityIndicator color={"white"} /> : "Log in"}
              </Text>
            </Pressable>

            {params?.role === "citizen" ? (
              <Pressable
                onPress={() =>
                  router.push({ pathname: "/(auth)/signUp", params })
                }
                className="h-14 items-center justify-center rounded-2xl border border-neutral-200 bg-white"
              >
                <Text className="text-base font-semibold text-neutral-900">
                  Create account
                </Text>
              </Pressable>
            ) : (
              <View className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3">
                <Text className="text-sm font-medium text-neutral-800">
                  No signup for collectors
                </Text>
                <Text className="mt-1 text-xs text-neutral-600">
                  Please contact admin if you don’t have credentials.
                </Text>
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
