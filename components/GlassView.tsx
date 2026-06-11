import { View, StyleSheet } from "react-native"
import { BlurView } from "expo-blur"
import { LinearGradient } from "expo-linear-gradient"

export default function GlassView({ children, style }: any) {

return (

<View style={[styles.wrapper, style]}>

<BlurView intensity={45} tint="dark" style={styles.blur}>

{children}

</BlurView>

{/* light reflection */}

<LinearGradient
pointerEvents="none"
colors={[
"rgba(255,255,255,0.15)",
"rgba(255,255,255,0.05)",
"transparent"
]}
start={{x:0,y:0}}
end={{x:1,y:1}}
style={styles.light}
/>

{/* glow corner */}

<View pointerEvents="none" style={styles.glow} />

</View>

)
}

const styles = StyleSheet.create({

wrapper:{
borderRadius:20,
overflow:"hidden",
borderWidth:1,
borderColor:"rgba(255,255,255,0.08)",
backgroundColor:"rgba(255,255,255,0.04)"
},

blur:{
padding:18
},

light:{
position:"absolute",
top:0,
left:0,
right:0,
height:120
},

glow:{
position:"absolute",
top:-40,
right:-40,
width:200,
height:200,
borderRadius:200,
backgroundColor:"rgba(6,182,212,0.15)"
}

})