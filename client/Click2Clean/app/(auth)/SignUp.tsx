import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import Entypo from "@expo/vector-icons/Entypo";
import { useAuth } from "@/context/AuthContext";

export default function signup() {
  const { signupCitizen } = useAuth();

  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();

  if (params?.role === "collector") {
    return <Redirect href="/(auth)/login?role=collector" />;
  }

  const roleLabel = useMemo(() => {
    if (params?.role === "collector") return "Collector";
    return "Citizen";
  }, [params?.role]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="flex-1 px-6 pt-10">
          <Pressable onPress={() => router.back()} className="mb-6">
            <Entypo name="chevron-left" size={24} color="black" />
          </Pressable>

          <Text className="text-3xl font-semibold text-neutral-900">
            Create account
          </Text>
          <Text className="mt-2 text-base text-neutral-600">
            Signing up as <Text className="font-semibold">{roleLabel}</Text>
          </Text>

          <View className="mt-8 gap-4">
            <View className="rounded-2xl border border-neutral-200 bg-white px-4 py-3">
              <Text className="mb-4 text-xs font-semibold text-neutral-600">
                Full name
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor="#9CA3AF"
                className="text-base text-neutral-900"
                style={{
                  lineHeight: 16,
                  paddingVertical: 0,
                }}
              />
            </View>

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
                placeholder="Create a password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry
                className="text-base text-neutral-900"
                style={{
                  lineHeight: 16,
                  paddingVertical: 0,
                }}
              />
              <Text className="mt-4 text-xs text-neutral-500">
                Use 8+ chars with letters & numbers.
              </Text>
            </View>

            <Pressable
              onPress={async () => {
                try {
                  const res = await signupCitizen(name, email, password);
                  console.log(res);
                  // index.tsx will redirect to citizen home
                } catch (e: any) {
                  Alert.alert(
                    "Signup failed",
                    e?.message ?? "Please try again"
                  );
                  console.log("signup failed", e?.message);
                }
              }}
              className="mt-2 h-14 items-center justify-center rounded-2xl bg-neutral-900"
            >
              <Text className="text-base font-semibold text-white">
                Create account
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push({ pathname: "/(auth)/login", params })}
              className="h-14 items-center justify-center rounded-2xl border border-neutral-200 bg-white"
            >
              <Text className="text-base font-semibold text-neutral-900">
                I already have an account
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
