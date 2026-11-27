import { AppLockGate } from '@/modules/settings';
import { NeedsReviewTriageScreen } from '@/modules/transactions';

export default function TriageRoute() {
  return (
    <AppLockGate>
      <NeedsReviewTriageScreen />
    </AppLockGate>
  );
}
