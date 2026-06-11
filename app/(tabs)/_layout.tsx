import { Tabs } from "expo-router";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { BlurView } from "expo-blur";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarShowLabel: true,

        tabBarStyle: {
          position: "absolute",
          bottom: 20,
          left: 20,
          right: 20,
          elevation: 0,
          backgroundColor: "transparent",
          borderTopWidth: 0,
          height: 70,
        },

        tabBarActiveTintColor: "#22d3ee",
        tabBarInactiveTintColor: "#64748b",

        tabBarLabelStyle: {
          fontSize: 11,
          marginTop: -4,
        },

        tabBarBackground: () => (
          <BlurView
            intensity={50}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        ),
      }}
    >
      {/* HOME */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? "home" : "home-outline"}
              size={size}
              color={color}
            />
          ),
        }}
      />

      {/* STATUS */}
      <Tabs.Screen
        name="status"
        options={{
          title: "Status",
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? "progress-clock" : "progress-clock"}
              size={size}
              color={color}
            />
          ),
        }}
      />

      {/* ADD CAR (CENTER FLOATING BUTTON) */}
      <Tabs.Screen
        name="add-car"
        options={{
          title: "",
          tabBarIcon: () => null,
          tabBarButton: (props) => (
            <View style={styles.centerWrapper}>
              <TouchableOpacity
                {...props}
                style={styles.centerButton}
                activeOpacity={0.85}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={28}
                  color="#000"
                />
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      {/* PROFILE */}
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? "account" : "account-outline"}
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  centerWrapper: {
    position: "absolute",
    top: -25,
    alignItems: "center",
    justifyContent: "center",
  },

  centerButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#22d3ee",
    alignItems: "center",
    justifyContent: "center",

    shadowColor: "#22d3ee",
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 10,
  },
});