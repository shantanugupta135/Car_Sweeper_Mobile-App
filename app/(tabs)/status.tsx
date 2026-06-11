import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import GlassView from "../../components/GlassView";
import AnimatedStatusRing from "../../components/AnimatedStatusRing";
import GradientBackground from "../../components/GradientBackground";

const cleaningStatus = {
  progress: 68,
  cleanerName: "Rajesh Kumar",
  cleanerRating: 4.8,
  estimatedEnd: "07:45 AM",
  services: ["Exterior Wash", "Tire Shine", "Window Clean"]
};

const userCar = {
  name: "BMW 5 Series",
  number: "MH 02 AB 1234"
};

const steps = [
  { label: "Assigned", time: "07:10 AM", done: true },
  { label: "Arrived", time: "07:15 AM", done: true },
  { label: "Cleaning", time: "07:18 AM", done: true },
  { label: "Finishing", time: "~07:40 AM", done: false },
  { label: "Completed", time: "~07:45 AM", done: false }
];

export default function StatusScreen() {
  return (
    <GradientBackground>
      <SafeAreaView style={{ flex: 1 }}>

        <ScrollView contentContainerStyle={styles.container}>

          {/* HEADER */}

          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={20} color="#fff" />
            </TouchableOpacity>

            <View>
              <Text style={styles.headerTitle}>Live Status</Text>
              <Text style={styles.headerSub}>
                {userCar.name} - {userCar.number}
              </Text>
            </View>
          </View>


          {/* PROGRESS RING */}

          <View style={styles.ringSection}>

            <AnimatedStatusRing progress={cleaningStatus.progress} />

            <Text style={styles.estimateText}>
              Estimated completion:
              <Text style={styles.estimateTime}> {cleaningStatus.estimatedEnd}</Text>
            </Text>

          </View>


          {/* CLEANER CARD */}
          <View style={{ marginTop: 20 }}>
          <GlassView>

            <View style={styles.cleanerRow}>

              <View style={styles.avatar}>
                <Text style={styles.avatarText}>RK</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.cleanerName}>
                  {cleaningStatus.cleanerName}
                </Text>

                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={14} color="#f59e0b" />
                  <Text style={styles.ratingText}>
                    {cleaningStatus.cleanerRating} rating
                  </Text>
                </View>
              </View>

              <View style={styles.iconRow}>
                <TouchableOpacity style={styles.iconBtn}>
                  <Ionicons name="call-outline" size={18} color="#94a3b8" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.iconBtn}>
                  <Ionicons name="chatbubble-outline" size={18} color="#94a3b8" />
                </TouchableOpacity>
              </View>

            </View>

          </GlassView>
          </View>


          {/* TIMELINE */}

          <View style={{ marginTop: 20 }}>

            <Text style={styles.sectionTitle}>
              Progress Timeline
            </Text>

            {steps.map((step, i) => (

              <View key={i} style={styles.timelineRow}>

                <View style={styles.timelineLeft}>

                  <View
                    style={[
                      styles.circle,
                      step.done ? styles.circleDone : styles.circlePending
                    ]}
                  />

                  {i < steps.length - 1 && (
                    <View
                      style={[
                        styles.line,
                        step.done ? styles.lineDone : styles.linePending
                      ]}
                    />
                  )}

                </View>

                <View style={{ paddingBottom: 16 }}>

                  <Text
                    style={[
                      styles.stepLabel,
                      step.done ? styles.textActive : styles.textMuted
                    ]}
                  >
                    {step.label}
                  </Text>

                  <Text style={styles.stepTime}>
                    {step.time}
                  </Text>

                </View>

              </View>

            ))}

          </View>


          {/* SERVICES */}

          <View style={{ marginTop: 20 }}>

            <Text style={styles.sectionTitle}>
              Services Today
            </Text>

            <View style={styles.servicesRow}>

              {cleaningStatus.services.map((service, i) => (
                <View key={i} style={styles.serviceChip}>
                  <Text style={styles.serviceText}>
                    {service}
                  </Text>
                </View>
              ))}

            </View>

          </View>


          {/* PHOTOS */}

          <View style={{ marginTop: 20 }}>

            <Text style={styles.sectionTitle}>
              Photos
            </Text>

            <View style={styles.photosRow}>

              <GlassView>
                <View style={styles.photoCard}>
                  <Ionicons name="camera-outline" size={20} color="#94a3b8" />
                  <Text style={styles.photoTitle}>Before</Text>
                  <Text style={styles.photoSub}>Photo available soon</Text>
                </View>
              </GlassView>

              <GlassView>
                <View style={styles.photoCard}>
                  <Ionicons name="camera-outline" size={20} color="#94a3b8" />
                  <Text style={styles.photoTitle}>After</Text>
                  <Text style={styles.photoSub}>In progress</Text>
                </View>
              </GlassView>

            </View>

          </View>


          {/* ACTION BUTTONS */}

          <View style={styles.actionRow}>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => router.push("/complaint")}
            >
              <Text style={styles.secondaryText}>
                Report Issue
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => router.push("/rating")}
            >
              <Text style={styles.primaryText}>
                Rate Service
              </Text>
            </TouchableOpacity>

          </View>

        </ScrollView>

      </SafeAreaView>
    </GradientBackground>
  );
}


const styles = StyleSheet.create({

  container: {
    padding: 20
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },

  backBtn: {
    height: 36,
    width: 36,
    borderRadius: 18,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center"
  },

  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold"
  },

  headerSub: {
    color: "#94a3b8",
    fontSize: 12
  },

  ringSection: {
    alignItems: "center",
    marginTop: 25
  },

  estimateText: {
    color: "#94a3b8",
    marginTop: 12
  },

  estimateTime: {
    color: "#fff",
    fontWeight: "600"
  },

  cleanerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15
  },

  avatar: {
    height: 48,
    width: 48,
    borderRadius: 24,
    backgroundColor: "#06b6d4",
    justifyContent: "center",
    alignItems: "center"
  },

  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16
  },

  cleanerName: {
    color: "#fff",
    fontWeight: "600"
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },

  ratingText: {
    color: "#94a3b8",
    fontSize: 12
  },

  iconRow: {
    flexDirection: "row",
    gap: 10
  },

  iconBtn: {
    height: 36,
    width: 36,
    borderRadius: 18,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center"
  },

  sectionTitle: {
    color: "#fff",
    fontWeight: "600",
    marginBottom: 12
  },

  timelineRow: {
    flexDirection: "row",
    gap: 12
  },

  timelineLeft: {
    alignItems: "center"
  },

  circle: {
    height: 18,
    width: 18,
    borderRadius: 9
  },

  circleDone: {
    backgroundColor: "#06b6d4"
  },

  circlePending: {
    backgroundColor: "#334155"
  },

  line: {
    width: 2,
    height: 30
  },

  lineDone: {
    backgroundColor: "#06b6d4"
  },

  linePending: {
    backgroundColor: "#334155"
  },

  stepLabel: {
    fontSize: 14
  },

  stepTime: {
    fontSize: 12,
    color: "#94a3b8"
  },

  textActive: {
    color: "#fff"
  },

  textMuted: {
    color: "#64748b"
  },

  servicesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },

  serviceChip: {
    backgroundColor: "rgba(6,182,212,0.15)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20
  },

  serviceText: {
    color: "#06b6d4",
    fontSize: 12
  },

photosRow:{
flexDirection:"row",
gap:10
},

photoCard:{
alignItems:"center",
width:100
},

  photoTitle: {
    color: "#94a3b8",
    marginTop: 8
  },

  photoSub: {
    color: "#64748b",
    fontSize: 10
  },

  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 24
  },

  secondaryBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    padding: 14,
    borderRadius: 12,
    alignItems: "center"
  },

  secondaryText: {
    color: "#fff"
  },

  primaryBtn: {
    flex: 1,
    backgroundColor: "#06b6d4",
    padding: 14,
    borderRadius: 12,
    alignItems: "center"
  },

  primaryText: {
    color: "#000",
    fontWeight: "bold"
  }

});