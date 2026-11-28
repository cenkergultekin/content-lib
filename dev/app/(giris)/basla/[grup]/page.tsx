import { notFound } from "next/navigation";
import { grupAl } from "@/lib/akis";
import { konular } from "@/lib/talepler";
import Adimlar from "./Adimlar";

export const dynamic = "force-dynamic";

export default async function Basla({ params }: { params: Promise<{ grup: string }> }) {
  const grup = grupAl((await params).grup);
  if (grup === "genel") notFound();
  return <Adimlar grup={grup} konular={konular()} />;
}
