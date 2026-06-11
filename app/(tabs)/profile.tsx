import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import GradientBackground from "../../components/GradientBackground";
import GlassView from "../../components/GlassView";

const userCar = {
  name: "BMW 5 Series",
  number: "MH 02 AB 1234",
  parkingSlot: "B2-045",
};

const subscriptionPlan = {
  name: "Premium Shield",
};

export default function Profile() {

  const menuSections = [
    {
      title: "VEHICLE",
      items: [
        {
          icon: "car-outline",
          label: "My Vehicles",
          value: "1 vehicle",
          route: "/add-car",
        },
        {
          icon: "flash-outline",
          label: "Subscription",
          value: subscriptionPlan.name,
          route: "/subscription",
        },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        {
          icon: "card-outline",
          label: "Payment Methods",
          value: "Visa ****4829",
          route: "/payments",
        },
        {
          icon: "notifications-outline",
          label: "Notifications",
          value: "Enabled",
          route: "/notifications",
        },
        {
          icon: "shield-outline",
          label: "Complaints",
          value: "",
          route: "/complaint",
        },
      ],
    },
    {
      title: "SUPPORT",
      items: [
        {
          icon: "help-circle-outline",
          label: "Help Center",
          value: "",
          route: "/help",
        },
        {
          icon: "log-out-outline",
          label: "Sign Out",
          value: "",
          route: "/login",
        },
      ],
    },
  ];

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

            <Text style={styles.headerTitle}>
              Profile
            </Text>

          </View>


          {/* USER CARD */}

          <GlassView>

            <View style={styles.userRow}>

              <View style={styles.avatar}>
                <Text style={styles.avatarText}>AK</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>
                  Arjun Kapoor
                </Text>

                <Text style={styles.userPhone}>
                  +91 98765 43210
                </Text>
              </View>

              <View style={styles.premiumBadge}>
                <Text style={styles.premiumText}>
                  PREMIUM
                </Text>
              </View>

            </View>

          </GlassView>


          {/* VEHICLE CARD */}

          <GlassView style={{ marginTop: 14 }}>

            <View style={styles.vehicleRow}>

              <View style={styles.carIconBox}>
                <Ionicons name="car-outline" size={22} color="#06b6d4" />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.carName}>
                  {userCar.name}
                </Text>

                <Text style={styles.carNumber}>
                  {userCar.number}
                </Text>
              </View>

              <Text style={styles.slotText}>
                {userCar.parkingSlot}
              </Text>

            </View>

          </GlassView>


          {/* MENU SECTIONS */}

          {menuSections.map((section, index) => (

            <View key={index} style={{ marginTop: 22 }}>

              <Text style={styles.sectionTitle}>
                {section.title}
              </Text>

              <View style={{ marginTop: 6 }}>

                {section.items.map((item, i) => (

                  <TouchableOpacity
                    key={i}
                    style={styles.menuItem}
                    onPress={() => router.push(item.route)}
                  >

                    <View style={styles.menuIcon}>
                      <Ionicons name={item.icon} size={18} color="#94a3b8" />
                    </View>

                    <Text style={styles.menuLabel}>
                      {item.label}
                    </Text>

                    {item.value !== "" && (
                      <Text style={styles.menuValue}>
                        {item.value}
                      </Text>
                    )}

                    <Ionicons name="chevron-forward" size={18} color="#64748b" />

                  </TouchableOpacity>

                ))}

              </View>

            </View>

          ))}


          {/* APP VERSION */}

          <Text style={styles.versionText}>
            SmartCar Care v1.0.0
          </Text>

        </ScrollView>

      </SafeAreaView>

    </GradientBackground>

  );
}

const styles = StyleSheet.create({

  container: {
    padding: 20,
    paddingBottom: 120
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
    fontSize: 18,
    color: "#fff",
    fontWeight: "bold"
  },

  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },

  avatar: {
    height: 56,
    width: 56,
    borderRadius: 28,
    backgroundColor: "#0ea5e9",
    justifyContent: "center",
    alignItems: "center"
  },

  avatarText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold"
  },

  userName: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16
  },

  userPhone: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 2
  },

  premiumBadge: {
    backgroundColor: "rgba(6,182,212,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20
  },

  premiumText: {
    fontSize: 10,
    color: "#06b6d4",
    fontWeight: "700"
  },

  vehicleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },

  carIconBox: {
    height: 42,
    width: 42,
    borderRadius: 10,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center"
  },

  carName: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14
  },

  carNumber: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 2
  },

  slotText: {
    color: "#64748b",
    fontSize: 12
  },

  sectionTitle: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "600",
    letterSpacing: 1
  },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12
  },

  menuIcon: {
    height: 32,
    width: 32,
    borderRadius: 8,
    backgroundColor: "#1e293b",
    justifyContent: "center",
    alignItems: "center"
  },

  menuLabel: {
    flex: 1,
    color: "#fff",
    fontSize: 14
  },

  menuValue: {
    color: "#64748b",
    fontSize: 12,
    marginRight: 6
  },

  versionText: {
    textAlign: "center",
    marginTop: 30,
    color: "#475569",
    fontSize: 11
  }

});