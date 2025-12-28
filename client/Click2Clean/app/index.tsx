import { ActivityIndicator, Text, View } from "react-native";
import "./../global.css";
import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";

export default function Index() {
  const { firebaseUser, profile, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  console.log("INDEX GATE:", {
    loading,
    firebaseUser: !!firebaseUser,
    uid: firebaseUser?.uid,
    role: profile?.role,
  });

  // Not logged in
  if (!firebaseUser) return <Redirect href="/(auth)/welcome" />;

  //Logged in but profile still fetching/creating → show loader
  if (!profile) return <LoadingScreen />;

  // Logged in but profile missing (edge case)
  if (!profile) return <Redirect href="/(auth)/login" />;

  // Role routing
  if (profile.role === "collector")
    return <Redirect href="/(collector)/home" />;
  if (profile.role === "citizen") return <Redirect href="/(citizen)/home" />;

  return <Redirect href="/(auth)/welcome" />;
}

const LoadingScreen = () => {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#000000" />
    </View>
  );
};
