import Svg, { Circle } from "react-native-svg";
import { View, Text, StyleSheet } from "react-native";

export default function StatusRing({ progress = 68 }) {

  const radius = 42;
  const strokeWidth = 8;

  const circumference = 2 * Math.PI * radius;

  const offset = circumference - (progress / 100) * circumference;

  return (
    <View style={styles.container}>

      <Svg width={110} height={110}>

        <Circle
          stroke="#1e293b"
          fill="none"
          cx="55"
          cy="55"
          r={radius}
          strokeWidth={strokeWidth}
        />

        <Circle
          stroke="#06b6d4"
          fill="none"
          cx="55"
          cy="55"
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />

      </Svg>

      <Text style={styles.percent}>{progress}%</Text>

    </View>
  );
}

const styles = StyleSheet.create({

container:{
justifyContent:"center",
alignItems:"center"
},

percent:{
position:"absolute",
color:"#fff",
fontWeight:"bold",
fontSize:20
}

});