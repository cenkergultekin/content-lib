import "./config.mjs";
import { createFalClient } from "@fal-ai/client";
const agent = createFalClient().agent;
const skills = await agent.skills.list({});
console.log(skills.length, "skill");
for (const s of skills) console.log(`${s.origin ?? ""}\t${s.name}\t${s.disabled ? "kapali" : ""}\t${(s.description ?? "").slice(0, 90)}`);
