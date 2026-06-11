import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { router } from "expo-router";

const { width, height } = Dimensions.get("window");

export default function LoginScreen() {
  const { login, loading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // 🚗 Car animation
  const carX = useRef(new Animated.Value(-120)).current;

  // ✨ particles
  const particles = Array.from({ length: 6 }).map(() =>
    useRef(new Animated.Value(0)).current
  );

  // 🌊 glow pulse
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 🚗 Car loop animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(carX, {
          toValue: width + 100,
          duration: 6000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(carX, {
          toValue: -120,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // ✨ Floating particles
    particles.forEach((p, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(p, {
            toValue: 1,
            duration: 3000 + i * 500,
            useNativeDriver: true,
          }),
          Animated.timing(p, {
            toValue: 0,
            duration: 3000 + i * 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    });

    // 🌊 glow breathing
    Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: false,
        }),
        Animated.timing(glow, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, []);

  const handleLogin = async () => {
    await login(email, password);
    router.replace("/(tabs)");
  };

  return (
    <LinearGradient
      colors={["#020617", "#020617", "#031525"]}
      style={styles.container}
    >
      {/* 🌊 Background Glow */}
      <Animated.View
        style={[
          styles.bigGlow,
          {
            opacity: glow.interpolate({
              inputRange: [0, 1],
              outputRange: [0.3, 0.7],
            }),
          },
        ]}
      />

      {/* ✨ Particles */}
      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            styles.particle,
            {
              left: Math.random() * width,
              transform: [
                {
                  translateY: p.interpolate({
                    inputRange: [0, 1],
                    outputRange: [height, -50],
                  }),
                },
              ],
              opacity: p,
            },
          ]}
        />
      ))}

      {/* 🚗 Road glow */}
      <View style={styles.road} />

      {/* 🚗 Moving Car */}
      <Animated.View
        style={[
          styles.car,
          {
            transform: [{ translateX: carX }],
          },
        ]}
      >
        <MaterialCommunityIcons
          name="car-sports"
          size={52}
          color="#22d3ee"
        />
      </Animated.View>

      {/* 🔥 MAIN CONTENT */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.content}
      >
        <Text style={styles.title}>See Your Car Shine</Text>
        <Text style={styles.subtitle}>
          SmartCar transforms your vehicle
        </Text>

        {/* 💎 Glass Card */}
        <BlurView intensity={40} tint="dark" style={styles.card}>
          <TextInput
            placeholder="Email"
            placeholderTextColor="#94a3b8"
            style={styles.input}
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            placeholder="Password"
            placeholderTextColor="#94a3b8"
            secureTextEntry
            style={styles.input}
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={styles.button}
            onPress={handleLogin}
            disabled={loading}
          >
            <LinearGradient
              colors={["#22d3ee", "#06b6d4"]}
              style={styles.buttonInner}
            >
              <Text style={styles.buttonText}>
                {loading ? "Loading..." : "Sign In"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </BlurView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },

  title: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 6,
  },

  subtitle: {
    color: "#94a3b8",
    marginBottom: 20,
  },

  card: {
    borderRadius: 20,
    padding: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },

  input: {
    backgroundColor: "#0f172a",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    color: "#fff",
  },

  button: {
    marginTop: 10,
    borderRadius: 14,
    overflow: "hidden",
  },

  buttonInner: {
    padding: 14,
    alignItems: "center",
  },

  buttonText: {
    color: "#000",
    fontWeight: "600",
  },

  bigGlow: {
    position: "absolute",
    width: 300,
    height: 300,
    backgroundColor: "#22d3ee",
    borderRadius: 200,
    top: 80,
    right: -80,
  },

  particle: {
    position: "absolute",
    width: 4,
    height: 4,
    borderRadius: 4,
    backgroundColor: "#22d3ee",
  },

  road: {
    position: "absolute",
    bottom: 140,
    width: "100%",
    height: 2,
    backgroundColor: "rgba(34,211,238,0.2)",
  },

  car: {
    position: "absolute",
    bottom: 120,
  },
});