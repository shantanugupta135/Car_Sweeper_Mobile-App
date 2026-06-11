import { useEffect } from "react";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Index() {

  useEffect(() => {

    const checkLogin = async () => {

      const token = await AsyncStorage.getItem("userToken");

      if (token) {
        router.replace("/(tabs)");
      } else {
        router.replace("/(auth)/login");
      }
    };

    checkLogin();

  }, []);

  return null;
}