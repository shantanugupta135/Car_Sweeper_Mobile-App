import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { legacyColors as colors, spacing, radius } from "../constants/theme"
import Animated,
{
useSharedValue,
useAnimatedStyle,
withSpring
}
from "react-native-reanimated";

import { Pressable } from "react-native";

export default function AnimatedGlassCard({children}:any){

const scale = useSharedValue(1)

const style = useAnimatedStyle(()=>({

transform:[{scale:scale.value}]

}))

return(

<Pressable
onPressIn={()=> scale.value = withSpring(0.96)}
onPressOut={()=> scale.value = withSpring(1)}
>

<Animated.View style={style}>

<BlurView
intensity={40}
tint="dark"
style={{
padding:18,
borderRadius:radius.lg,
backgroundColor:colors.secondary,
borderWidth:1,
borderColor:colors.cardBorder,
overflow:"hidden"
}}
>

{children}
<LinearGradient
colors={["rgba(6,182,212,0.15)","transparent"]}
style={{
position:"absolute",
top:-40,
right:-40,
width:200,
height:200,
borderRadius:200
}}
/>

</BlurView>

</Animated.View>

</Pressable>

)

}