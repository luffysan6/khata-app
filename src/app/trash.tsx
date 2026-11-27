import { RecentlyDeletedScreen } from '@/modules/transactions';
import { AppLockGate } from '@/modules/settings';

export default function TrashRoute() {
  return (
    <AppLockGate>
      <RecentlyDeletedScreen />
    </AppLockGate>
  );
}
