import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const API_URL = "https://jsonplaceholder.typicode.com/posts";

export default function AddCarScreen() {
  const [step, setStep] = useState(0);

  const [selectedType, setSelectedType] = useState("");
  const [carNumber, setCarNumber] = useState("");
  const [carName, setCarName] = useState("");
  const [society, setSociety] = useState("");
  const [parking, setParking] = useState("");
  const [loading, setLoading] = useState(false);

  const vehicleTypes = [
    { id: "sedan", label: "Sedan", icon: "car" },
    { id: "suv", label: "SUV", icon: "car-estate" },
    { id: "hatch", label: "Hatch", icon: "car-hatchback" },
    { id: "bike", label: "Bike", icon: "motorbike" },
  ];

  const canNext =
    (step === 0 && selectedType) ||
    (step === 1 && carNumber.length > 4) ||
    (step === 2 && society && parking) ||
    step === 3;

  const submitVehicle = async () => {
    try {
      setLoading(true);

      const payload = {
        vehicleType: selectedType,
        carNumber,
        carName,
        society,
        parking,
      };

      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      await res.json();

      Alert.alert("Success", "Vehicle Added Successfully");
      router.replace("/(tabs)");
    } catch {
      Alert.alert("Error", "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const next = () => {
    if (step === 3) submitVehicle();
    else setStep(step + 1);
  };

  return (
    <LinearGradient colors={["#020617", "#031525"]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.container}>
            
            {/* HEADER */}
            <View style={styles.header}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() =>
                  step > 0 ? setStep(step - 1) : router.back()
                }
              >
                <MaterialCommunityIcons
                  name="arrow-left"
                  size={22}
                  color="#fff"
                />
              </TouchableOpacity>

              <Text style={styles.title}>Add Vehicle</Text>
            </View>

            {/* STEP INDICATOR */}
            <View style={styles.stepRow}>
              {[0, 1, 2, 3].map((i) => (
                <View key={i} style={styles.stepWrapper}>
                  <View
                    style={[
                      styles.stepCircle,
                      step >= i && styles.stepActive,
                    ]}
                  >
                    <Text style={styles.stepText}>{i + 1}</Text>
                  </View>
                  {i < 3 && <View style={styles.stepLine} />}
                </View>
              ))}
            </View>

            {/* STEP 0 */}
            {step === 0 && (
              <>
                <Text style={styles.subText}>Select vehicle type</Text>

                <View style={styles.grid}>
                  {vehicleTypes.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => setSelectedType(item.id)}
                      style={{ width: "48%" }}
                    >
                      <BlurView
                        intensity={40}
                        tint="dark"
                        style={[
                          styles.card,
                          selectedType === item.id && styles.selectedCard,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={item.icon}
                          size={40}
                          color={
                            selectedType === item.id
                              ? "#22d3ee"
                              : "#94a3b8"
                          }
                        />

                        <Text
                          style={[
                            styles.cardText,
                            selectedType === item.id && {
                              color: "#22d3ee",
                            },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </BlurView>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* STEP 1 */}
            {step === 1 && (
              <>
                <Text style={styles.subText}>Enter vehicle details</Text>

                <BlurView intensity={40} tint="dark" style={styles.glass}>
                  <Text style={styles.label}>REGISTRATION NUMBER</Text>
                  <TextInput
                    value={carNumber}
                    onChangeText={(v) =>
                      setCarNumber(v.toUpperCase())
                    }
                    placeholder="MH 02 AB 1234"
                    placeholderTextColor="#64748b"
                    style={styles.input}
                  />

                  <Text style={styles.label}>VEHICLE NAME</Text>
                  <TextInput
                    value={carName}
                    onChangeText={setCarName}
                    placeholder="My BMW 5 Series"
                    placeholderTextColor="#64748b"
                    style={styles.input}
                  />
                </BlurView>
              </>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <>
                <Text style={styles.subText}>Parking Details</Text>

                <TextInput
                  placeholder="Society"
                  placeholderTextColor="#64748b"
                  style={styles.input}
                  value={society}
                  onChangeText={setSociety}
                />

                <TextInput
                  placeholder="Parking Slot"
                  placeholderTextColor="#64748b"
                  style={styles.input}
                  value={parking}
                  onChangeText={setParking}
                />
              </>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <View style={styles.center}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={80}
                  color="#22d3ee"
                />
                <Text style={styles.doneTitle}>Confirm Details</Text>

                <BlurView intensity={40} tint="dark" style={styles.glass}>
                  <Text style={styles.summary}>Type: {selectedType}</Text>
                  <Text style={styles.summary}>Number: {carNumber}</Text>
                  <Text style={styles.summary}>Name: {carName}</Text>
                  <Text style={styles.summary}>Society: {society}</Text>
                  <Text style={styles.summary}>Parking: {parking}</Text>
                </BlurView>
              </View>
            )}

            {/* BUTTON */}
            <TouchableOpacity
              disabled={!canNext || loading}
              onPress={next}
              style={[styles.btn, (!canNext || loading) && { opacity: 0.5 }]}
            >
              <LinearGradient
                colors={["#22d3ee", "#06b6d4"]}
                style={styles.btnInner}
              >
                {loading ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text style={styles.btnText}>
                    {step === 3 ? "Submit" : "Continue"}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 120 },

  header: { flexDirection: "row", alignItems: "center", gap: 12 },

  backBtn: {
    height: 40,
    width: 40,
    borderRadius: 20,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center",
  },

  title: { color: "#fff", fontSize: 18, fontWeight: "bold" },

  subText: {
    color: "#94a3b8",
    textAlign: "center",
    marginTop: 20,
  },

  stepRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },

  stepWrapper: { flexDirection: "row", alignItems: "center" },

  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#1e293b",
    alignItems: "center",
    justifyContent: "center",
  },

  stepActive: { backgroundColor: "#22d3ee" },

  stepText: { color: "#fff", fontSize: 12 },

  stepLine: {
    width: 30,
    height: 2,
    backgroundColor: "#334155",
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 20,
  },

  card: {
    height: 130,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },

  selectedCard: {
    borderColor: "#22d3ee",
    shadowColor: "#22d3ee",
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 10,
  },

  cardText: { color: "#fff", marginTop: 10 },

  glass: {
    padding: 16,
    borderRadius: 20,
    marginTop: 16,
    overflow: "hidden",
  },

  label: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 10,
  },

  input: {
    backgroundColor: "#1e293b",
    padding: 14,
    borderRadius: 12,
    color: "#fff",
    marginTop: 8,
  },

  center: { alignItems: "center", marginTop: 40 },

  doneTitle: { color: "#fff", fontSize: 18, marginTop: 10 },

  summary: { color: "#94a3b8", marginBottom: 6 },

  btn: { marginTop: 30, borderRadius: 14, overflow: "hidden" },

  btnInner: { padding: 16, alignItems: "center" },

  btnText: { color: "#000", fontWeight: "bold" },
});