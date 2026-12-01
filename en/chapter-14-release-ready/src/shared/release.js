// release.js — Release information: the app's GitHub repository.
//
// Used in two places: forge.config.mjs uploads each new version to this
// repository, and the updater in the main process (updater.js) asks it
// for new versions. When you create your own repository, these two lines
// are all you need to change.

export const GITHUB_REPO = {
  owner: 'your-username',
  name: 'stationery-shop',
};
