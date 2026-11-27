import { RulesScreen } from '@/modules/parser';
import { AppLockGate } from '@/modules/settings';

export default function RulesRoute() {
  return (
    <AppLockGate>
      <RulesScreen />
    </AppLockGate>
  );
}
