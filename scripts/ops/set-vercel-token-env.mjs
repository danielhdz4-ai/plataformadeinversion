import { execSync } from "node:child_process";

const value = execSync(
  `node -e "const fs=require('fs');const c=JSON.parse(fs.readFileSync(process.env.USERPROFILE+'/AppData/Roaming/com.vercel.cli/Data/auth.json','utf8'));process.stdout.write(c.token)"`
).toString().trim();
execSync(`vercel env add VERCEL_TOKEN production --force --value "${value}"`, { stdio: "ignore" });
console.log("VERCEL_TOKEN en Vercel:", value.length, "chars");
