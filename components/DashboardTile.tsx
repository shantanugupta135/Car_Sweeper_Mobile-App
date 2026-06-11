import {View,Text} from "react-native";
import {colors} from "../constants/colors";
import { Ionicons } from "@expo/vector-icons";

export default function DashboardTile({label,value,sub}:any){

return(

<View
style={{
width:"48%",
backgroundColor:"#0f172a",
padding:18,
borderRadius:16,
borderWidth:1,
borderColor:"rgba(255,255,255,0.05)",
marginBottom:12
}}
>

<Ionicons name="time-outline" size={18} color="#06b6d4"/>

<Text style={{color:"#94a3b8",fontSize:12,marginTop:8}}>
{label}
</Text>

<Text
style={{
color:"#fff",
fontSize:18,
fontWeight:"bold"
}}
>
{value}
</Text>

<Text style={{color:"#64748b"}}>
{sub}
</Text>

</View>

)

}