import VillageShell from "@/components/VillageShell";
import { hasResume } from "@/content/resume";

export default function Home() {
  return <VillageShell hasResume={hasResume()} />;
}
