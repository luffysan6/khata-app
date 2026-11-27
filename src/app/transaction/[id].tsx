import { AppLockGate } from '@/modules/settings';
import { TransactionDetailScreen } from '@/modules/transactions';

export default function TransactionDetailRoute() {
  return (
    <AppLockGate>
      <TransactionDetailScreen />
    </AppLockGate>
  );
}
