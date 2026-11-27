import { InsightsScreen } from '@/modules/insights';
import { AppLockGate } from '@/modules/settings';

export default function InsightsRoute() {
  return (
    <AppLockGate>
      <InsightsScreen />
    </AppLockGate>
  );
}
