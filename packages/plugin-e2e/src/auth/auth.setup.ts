import { test as setup } from '../';

// the login request, and the request that creates the user, send the password in the request body. A trace keeps
// request bodies, and projects often record one on retry and upload it from CI, so this file never records one
setup.use({ trace: 'off' });

setup('authenticate', async ({ login, createUser, user, grafanaAPICredentials }) => {
  if (user && (user.user !== grafanaAPICredentials.user || user.password !== grafanaAPICredentials.password)) {
    await createUser();
  }
  await login();
});
