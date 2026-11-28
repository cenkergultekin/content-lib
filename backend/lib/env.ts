import "../config.mjs";

export const anahtar = (ad: "FAL_KEY" | "ANTHROPIC_API_KEY" | "VIDIQ_KEY" | "SC_KEY") => process.env[ad] || null;
