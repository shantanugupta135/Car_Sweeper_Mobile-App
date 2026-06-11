import {ScrollView,View,Text,Image} from "react-native"

import GradientBackground from "../../components/GradientBackground"
import GlassView from "../../components/GlassView"
import AnimatedStatusRing from "../../components/AnimatedStatusRing"
import DashboardTile from "../../components/DashboardTile"
import ActivityCard from "../../components/ActivityCard"
import FabButton from "../../components/FabButton"
import { LinearGradient } from "expo-linear-gradient"
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { TouchableOpacity } from "react-native";
import { Link } from "expo-router";

export default function Home(){

const car = {

name:"BMW 5 Series",
number:"MH 02 AB 1234",
image:"https://images.pexels.com/photos/261986/pexels-photo-261986.jpeg"

}

return(

<GradientBackground>

<SafeAreaView style={{flex:1}}>

<ScrollView
contentContainerStyle={{
padding:20,
paddingBottom:120
}}
>
<StatusBar style="light" />

<View
style={{
flexDirection:"row",
justifyContent:"space-between",
alignItems:"center",
marginBottom:25
}}
>

<View>

<Text style={{color:"#64748b",fontSize:20}}>
Auto Glow
</Text>

<Text
style={{
color:"#fff",
fontSize:26,
fontWeight:"bold"
}}
>
Good Morning
</Text>

</View>
<Link href="/(tabs)/profile" asChild>
<TouchableOpacity
style={{
height:40,
width:40,
borderRadius:20,
backgroundColor:"#1e293b",
justifyContent:"center",
alignItems:"center"
}}
>

<Text style={{color:"#fff",fontWeight:"bold"}}>
AK
</Text>

</TouchableOpacity>
</Link>
</View>

<GlassView>

<View
style={{
flexDirection:"row",
justifyContent:"space-between"
}}
>

<View>

<View
style={{
backgroundColor:"rgba(6,182,212,0.15)",
paddingHorizontal:10,
paddingVertical:4,
borderRadius:20,
alignSelf:"flex-start",
marginBottom:6
}}
>
<Text style={{color:"#06b6d4",fontSize:12}}>
● IN PROGRESS
</Text>
</View>

<Text
style={{
color:"#fff",
fontSize:20,
fontWeight:"bold"
}}
>

{car.name}

</Text>

<Text style={{color:"#94a3b8"}}>

{car.number}

</Text>

</View>

<AnimatedStatusRing progress={68}/>

</View>

<View style={{marginTop:14}}>

<Image
source={{uri:car.image}}
style={{
height:150,
borderRadius:16
}}
/>

<LinearGradient
colors={["transparent","#020617"]}
style={{
position:"absolute",
bottom:0,
left:0,
right:0,
height:80,
borderBottomLeftRadius:16,
borderBottomRightRadius:16
}}
/>

<View
style={{
position:"absolute",
bottom:12,
left:12,
backgroundColor:"rgba(6,182,212,0.2)",
paddingHorizontal:12,
paddingVertical:6,
borderRadius:20
}}
>
<Text style={{color:"#06b6d4",fontSize:12}}>
Health Score: 92%
</Text>
</View>

</View>


<View
style={{
flexDirection:"row",
justifyContent:"space-between",
marginTop:10
}}
>

<Text style={{color:"#94a3b8"}}>

Cleaner: Rajesh Kumar

</Text>

<Text style={{color:"#94a3b8"}}>

ETA: 07:45 AM

</Text>

</View>

</GlassView>

<View
style={{
flexDirection:"row",
flexWrap:"wrap",
justifyContent:"space-between"
}}
>

<DashboardTile label="Next Clean" value="07:15 AM" sub="Tomorrow"/>
<DashboardTile label="Plan" value="Premium Shield" sub="18 days left"/>
<DashboardTile label="This Month" value="22 Washes" sub="3 missed"/>
<DashboardTile label="Rating" value="4.8" sub="Avg rating"/>

</View>

<View style={{marginTop:20}}>

<Text
style={{
color:"#fff",
fontWeight:"bold",
marginBottom:10
}}
>

Recent Activity

</Text>

<ActivityCard
title="Exterior Wash"
time="Today 07:15 AM"
status="Cleaning"
/>

<ActivityCard
title="Full Service"
time="Yesterday"
status="Completed"
/>

</View>

</ScrollView>
</SafeAreaView>


</GradientBackground>

)

}