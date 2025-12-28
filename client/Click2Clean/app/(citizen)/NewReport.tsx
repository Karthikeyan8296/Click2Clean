import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Alert,
  Image,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Entypo from "@expo/vector-icons/Entypo";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { createReport, AmountType, WasteType } from "@/services/ReportService";
import { useAuth } from "@/context/AuthContext";

const WASTE_TYPES: WasteType[] = [
  "Plastic",
  "Organic",
  "E-Waste",
  "Mixed",
  "Other",
];
const AMOUNTS: AmountType[] = ["Small", "Medium", "Large"];

const NewReport = () => {
  const router = useRouter();
  const { firebaseUser } = useAuth();

  const [imageAsset, setImageAsset] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [addressText, setAddressText] = useState<string>("");

  const [wasteType, setWasteType] = useState<WasteType>("Plastic");
  const [amount, setAmount] = useState<AmountType>("Small");

  const [loading, setLoading] = useState(false);

  const canSubmit = useMemo(() => {
    return (
      !!firebaseUser?.uid &&
      !!imageAsset &&
      !!coords &&
      !!wasteType &&
      !!amount &&
      !loading
    );
  }, [firebaseUser?.uid, imageAsset, coords, wasteType, amount, loading]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission required",
        "Please allow photo access to upload an image."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled) {
      setImageAsset(result.assets[0]);
    }
  };

  const captureImage = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission required",
        "Please allow camera access to take a photo."
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled) {
      setImageAsset(result.assets[0]);
    }
  };

  const fetchLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission required",
        "Please allow location access to attach your location."
      );
      return;
    }

    setLoading(true);
    try {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setCoords({ lat, lng });

      // Optional: reverse geocode to show readable address
      const rev = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });
      if (rev?.length) {
        const a = rev[0];
        const pretty = [a.name, a.street, a.city, a.region, a.postalCode]
          .filter(Boolean)
          .join(", ");
        setAddressText(pretty);
      }
    } catch (e: any) {
      Alert.alert("Location failed", e?.message ?? "Try again");
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    if (!firebaseUser?.uid) {
      Alert.alert("Not logged in", "Please log in again.");
      router.replace("/");
      return;
    }
    if (!imageAsset || !coords) {
      Alert.alert("Missing info", "Please add photo and location.");
      return;
    }

    setLoading(true);
    try {
      const id = await createReport({
        reporterId: firebaseUser.uid,
        imageAsset,
        location: coords,
        addressText,
        wasteType,
        amount,
      });

      Alert.alert(
        "Report submitted",
        "Thanks! Your report has been submitted."
      );
      // Go to details screen (create this route)
      router.replace({
        pathname: "/(citizen)/reportDetails/[id]",
        params: { id },
      });
    } catch (e: any) {
      Alert.alert("Submit failed", e?.message ?? "Please try again");
      console.log("Submit failed", e?.message);
    } finally {
      setLoading(false);
    }
  };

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
          New Report
        </Text>
        <View className="h-11 w-11" />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        <View className="flex-1 px-6 pt-4">
          {/* Photo */}
          <Text className="text-sm font-semibold text-neutral-800 mb-2">
            Photo
          </Text>

          <View className="rounded-2xl border border-neutral-200 bg-neutral-50 overflow-hidden">
            {imageAsset ? (
              <Image
                source={{ uri: imageAsset.uri }}
                style={{ width: "100%", height: 220 }}
                resizeMode="cover"
              />
            ) : (
              <View className="h-[220px] items-center justify-center">
                <Entypo name="camera" size={28} color="#111827" />
                <Text className="mt-2 text-sm font-medium text-neutral-700">
                  Add a photo of the waste
                </Text>
                <Text className="mt-1 text-xs text-neutral-500">
                  Clear image helps collectors
                </Text>
              </View>
            )}
          </View>

          <View className="mt-3 flex-row gap-3">
            <Pressable
              onPress={captureImage}
              className="flex-1 h-12 rounded-2xl bg-neutral-900 items-center justify-center"
            >
              <Text className="text-white font-semibold">Camera</Text>
            </Pressable>
            <Pressable
              onPress={pickImage}
              className="flex-1 h-12 rounded-2xl border border-neutral-200 bg-white items-center justify-center"
            >
              <Text className="text-neutral-900 font-semibold">Gallery</Text>
            </Pressable>
          </View>

          {/* Location */}
          <Text className="text-sm font-semibold text-neutral-800 mt-6 mb-2">
            Location
          </Text>
          <View className="rounded-2xl border border-neutral-200 bg-white p-4">
            {coords ? (
              <>
                <Text className="text-sm font-semibold text-neutral-900">
                  Location captured
                </Text>
                <Text className="mt-1 text-xs text-neutral-600">
                  {addressText
                    ? addressText
                    : `Lat ${coords.lat.toFixed(5)}, Lng ${coords.lng.toFixed(5)}`}
                </Text>
              </>
            ) : (
              <>
                <Text className="text-sm font-semibold text-neutral-900">
                  Not added yet
                </Text>
                <Text className="mt-1 text-xs text-neutral-600">
                  Tap below to attach your current location.
                </Text>
              </>
            )}

            <Pressable
              onPress={fetchLocation}
              className="mt-3 h-12 rounded-2xl border border-neutral-200 bg-neutral-50 items-center justify-center"
            >
              <Text className="text-neutral-900 font-semibold">
                {coords ? "Update location" : "Use current location"}
              </Text>
            </Pressable>
          </View>

          {/* Waste type */}
          <Text className="text-sm font-semibold text-neutral-800 mt-6 mb-2">
            Waste type
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {WASTE_TYPES.map((t) => {
              const active = t === wasteType;
              return (
                <Pressable
                  key={t}
                  onPress={() => setWasteType(t)}
                  className={`rounded-full border px-4 py-2 ${active ? "bg-neutral-900 border-neutral-900" : "bg-white border-neutral-200"}`}
                >
                  <Text
                    className={`${active ? "text-white" : "text-neutral-800"} font-semibold text-sm`}
                  >
                    {t}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Amount */}
          <Text className="text-sm font-semibold text-neutral-800 mt-6 mb-2">
            Amount
          </Text>
          <View className="flex-row gap-2">
            {AMOUNTS.map((a) => {
              const active = a === amount;
              return (
                <Pressable
                  key={a}
                  onPress={() => setAmount(a)}
                  className={`flex-1 h-12 rounded-2xl border items-center justify-center ${active ? "bg-neutral-900 border-neutral-900" : "bg-white border-neutral-200"}`}
                >
                  <Text
                    className={`${active ? "text-white" : "text-neutral-800"} font-semibold`}
                  >
                    {a}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Submit */}
      <View className="px-6 pb-6 pt-3 border-t border-neutral-100 bg-white">
        <Pressable
          disabled={!canSubmit}
          onPress={submit}
          className={`h-14 rounded-2xl items-center justify-center ${
            canSubmit ? "bg-neutral-900" : "bg-neutral-300"
          }`}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-semibold text-base">
              Submit Report
            </Text>
          )}
        </Pressable>
        <Text className="mt-2 text-center text-xs text-neutral-500">
          Your report will be visible to collectors after submission.
        </Text>
      </View>
    </SafeAreaView>
  );
};

export default NewReport;
