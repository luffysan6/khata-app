import { AppLockGate } from '@/modules/settings';
import { TagsScreen } from '@/modules/tags';

export default function TagsRoute() {
  return (
    <AppLockGate>
      <TagsScreen />
    </AppLockGate>
  );
}
