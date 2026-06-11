import axios from "axios";

const API_URL = "https://mock-api.smartcar.com"; // 🔁 replace later

export const loginApi = async (email: string, password: string) => {
  try {
    const response = await axios.post(`${API_URL}/login`, {
      email,
      password,
    });

    return response.data; // { token, user }
  } catch (error: any) {
    throw error?.response?.data || { message: "Login failed" };
  }
};