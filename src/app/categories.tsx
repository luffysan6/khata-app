import { CategoriesScreen } from '@/modules/categories';
import { AppLockGate } from '@/modules/settings';

export default function CategoriesRoute() {
  return (
    <AppLockGate>
      <CategoriesScreen />
    </AppLockGate>
  );
}
