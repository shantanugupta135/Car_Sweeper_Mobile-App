import {View,Text} from "react-native"

export default function ActivityCard({title,time,status}:any){

return(

<View
style={{
backgroundColor:"#0f172a",
padding:16,
borderRadius:14,
marginBottom:10
}}
>

<Text
style={{
color:"#fff",
fontWeight:"600"
}}
>

{title}

</Text>

<Text style={{color:"#64748b"}}>

{time}

</Text>

<Text style={{color:"#06b6d4"}}>

{status}

</Text>

</View>

)

}