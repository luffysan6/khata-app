import { ImporterScreen } from '@/modules/importer';
import { AppLockGate } from '@/modules/settings';

export default function ImportRoute() {
  return (
    <AppLockGate>
      <ImporterScreen />
    </AppLockGate>
  );
}
