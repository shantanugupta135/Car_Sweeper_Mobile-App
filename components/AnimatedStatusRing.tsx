import Svg,{Circle} from "react-native-svg"
import Animated,
{
useSharedValue,
useAnimatedProps,
withTiming
}
from "react-native-reanimated"

import {useEffect} from "react"
import {View,Text} from "react-native"

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

export default function AnimatedStatusRing({progress=68}:any){

const radius = 70
const circumference = 2*Math.PI*radius

const animated = useSharedValue(0)

useEffect(()=>{

animated.value = withTiming(progress,{duration:1200})

},[])

const animatedProps = useAnimatedProps(()=>{

const offset = circumference - (animated.value/100)*circumference

return { strokeDashoffset:offset }

})

return(

<View style={{justifyContent:"center",alignItems:"center",shadowColor:"#06b6d4",
shadowOpacity:0.5,
shadowRadius:20,
elevation:10}}>

<Svg width={180} height={180}>

{/* background ring */}
<Circle
stroke="#1e293b"
fill="none"
cx="90"
cy="90"
r={70}
strokeWidth={10}
/>

{/* glow layer 1 */}
<Circle
stroke="rgba(6,182,212,0.25)"
fill="none"
cx="90"
cy="90"
r={70}
strokeWidth={18}
/>

{/* glow layer 2 */}
<Circle
stroke="rgba(6,182,212,0.15)"
fill="none"
cx="90"
cy="90"
r={70}
strokeWidth={28}
/>

{/* animated progress ring */}
<AnimatedCircle
stroke="#06b6d4"
fill="none"
cx="90"
cy="90"
r={70}
strokeWidth={10}
strokeDasharray={circumference}
animatedProps={animatedProps}
strokeLinecap="round"
/>

</Svg>

<Text
style={{
position:"absolute",
color:"#fff",
fontSize:20,
fontWeight:"bold"
}}
>

{progress}%

</Text>

</View>

)

}