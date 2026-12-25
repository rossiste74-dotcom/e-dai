import { BatteryHeroCard } from '../components/dash/BatteryHeroCard';
import { BiometricsGrid } from '../components/charts/BiometricsGrid';
import { ActivityFeed } from '../components/dash/ActivityFeed';

export function DashScreen() {
  return (
    <div className="space-y-5">
      <BatteryHeroCard />
      <BiometricsGrid />
      <ActivityFeed />
    </div>
  );
}
