import { connect } from "mongoose"
import { DB_URI } from "../config/config"

const connectionDB = async ()=>{
    try {
        await connect(DB_URI,{
            serverSelectionTimeoutMS:30000
        })

        console.log(`DB connected successfully`);
        
    } catch (error) {
        console.log(`Fail to connect on DB...${error}`);
        
    }
}

export default connectionDB