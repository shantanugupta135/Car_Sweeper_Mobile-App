import { LinearGradient } from "expo-linear-gradient"

export default function GradientBackground({children}:any){

return(

<LinearGradient
colors={["#020617","#020617","#020617","#020617"]}
style={{flex:1}}
>

{children}

</LinearGradient>

)

}