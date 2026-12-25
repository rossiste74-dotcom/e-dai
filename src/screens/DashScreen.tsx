import { BatteryHeroCard } from '../components/dash/BatteryHeroCard';
import { StressProfileCard } from '../components/charts/StressProfileCard';
import { BiometricsGrid } from '../components/charts/BiometricsGrid';
import { ActivityFeed } from '../components/dash/ActivityFeed';

export function DashScreen() {
  return (
    <div className="space-y-5">
      <BatteryHeroCard />
      <StressProfileCard />
      <BiometricsGrid />
      <ActivityFeed />
    </div>
  );
}
