import { Fragment } from 'react';

import { moduleRegistry, type ModuleBannerSlot } from '../registry';

export function RegistryBannerSlot({ slot }: { slot: ModuleBannerSlot }) {
  const contributors = moduleRegistry.getBannerContributors(slot);
  if (contributors.length === 0) {
    return null;
  }

  return (
    <>
      {contributors.map((contributor) => (
        <Fragment key={contributor.id}>{contributor.render()}</Fragment>
      ))}
    </>
  );
}
