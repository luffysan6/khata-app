import { RecurringScreen } from '@/modules/recurring';
import { AppLockGate } from '@/modules/settings';

export default function RecurringRoute() {
  return (
    <AppLockGate>
      <RecurringScreen />
    </AppLockGate>
  );
}
