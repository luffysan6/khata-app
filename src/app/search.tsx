import { AppLockGate } from '@/modules/settings';
import { SearchScreen } from '@/modules/transactions';

export default function SearchRoute() {
  return (
    <AppLockGate>
      <SearchScreen />
    </AppLockGate>
  );
}
