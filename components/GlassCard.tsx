import { BlurView } from "expo-blur";
import { StyleSheet, View } from "react-native";

export default function GlassCard({ children }: any) {
  return (
    <BlurView intensity={40} tint="dark" style={styles.card}>
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
});