import { AppHeader } from "@/components/app-header";
import { ClientExperience } from "@/components/client-experience";
import { WELLNESS_THEMES } from "@/data/themes";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <AppHeader />
      <ClientExperience themes={WELLNESS_THEMES} />
    </div>
  );
}
