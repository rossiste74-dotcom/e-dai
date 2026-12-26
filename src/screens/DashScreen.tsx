import { BatteryHeroCard } from '../components/dash/BatteryHeroCard';
import { BiologicalAgeCard } from '../components/dash/BiologicalAgeCard';
import { StressProfileCard } from '../components/charts/StressProfileCard';
import { WeightTrendCard } from '../components/charts/WeightTrendCard';
import { BiometricsGrid } from '../components/charts/BiometricsGrid';
import { ActivityFeed } from '../components/dash/ActivityFeed';

export function DashScreen() {
  return (
    <div className="space-y-5">
      <BatteryHeroCard />
      <BiologicalAgeCard />
      <StressProfileCard />
      <WeightTrendCard />
      <BiometricsGrid />
      <ActivityFeed />
    </div>
  );
}
