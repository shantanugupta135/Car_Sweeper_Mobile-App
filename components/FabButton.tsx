import Animated,
{ useSharedValue,
useAnimatedStyle,
withSpring } from "react-native-reanimated";
import { TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function FabButton(){

const scale = useSharedValue(1);

const style = useAnimatedStyle(()=>({
transform:[{scale:scale.value}]
}));

return(

<TouchableOpacity
onPressIn={()=> scale.value = withSpring(0.85)}
onPressOut={()=> scale.value = withSpring(1)}
style={{
position:"absolute",
bottom:110,
right:20
}}
>

<Animated.View
style={[{
height:60,
width:60,
borderRadius:30,
backgroundColor:"#06b6d4",
justifyContent:"center",
alignItems:"center",
shadowColor:"#06b6d4",
shadowOpacity:0.8,
shadowRadius:10
},style]}
>

<Ionicons name="add" size={28} color="white"/>

</Animated.View>

</TouchableOpacity>

)

}