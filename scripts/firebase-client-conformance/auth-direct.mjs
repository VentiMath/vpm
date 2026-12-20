import { renderGoogleButton, prepareAppleSignIn } from "vfirebase-auth/browser";

export async function checkDirect(api, app, verify) {
  // No popup resolver for the direct tests. The fixture provides only the
  // browser SDK surfaces and the loopback Identity Toolkit endpoint.
  const auth = api.initializeAuth(app, {
    persistence: api.inMemoryPersistence,
  });
  api.connectAuthEmulator(auth, location.origin);
  await auth.authStateReady();
  const host = document.createElement("div");
  document.body.append(host);
  let gis;
  window.google = {
    accounts: {
      id: {
        initialize(config) {
          verify(
            !gis &&
              config.ux_mode === "popup" &&
              config.use_fedcm_for_button === true,
            "Google initialization",
          );
          gis = config;
        },
        renderButton(mount, options) {
          const element = document.createElement("button");
          mount.append(element);
          element.onclick = () => {
            options.click_listener();
            gis.callback({
              credential: "google.browser",
              state: options.state,
            });
          };
        },
      },
    },
  };
  window.AppleID = {
    auth: {
      async signIn(config) {
        verify(
          config.usePopup && config.scope === "name email",
          "Apple popup and scopes",
        );
        return {
          authorization: {
            state: config.state,
            id_token: "apple." + config.nonce,
          },
        };
      },
    },
  };
  async function google(linkTo) {
    const result = Promise.withResolvers();
    const dispose = renderGoogleButton(auth, host, {
      clientId: "web",
      useFedCMForButton: true,
      ...linkTo,
      onSuccess: result.resolve,
      onError: result.reject,
    });
    host.querySelector("button").click();
    try {
      return await result.promise;
    } finally {
      dispose();
      verify(!host.childElementCount, "Google mount cleanup");
    }
  }
  async function apple(linkTo) {
    const action = await prepareAppleSignIn(auth, {
      clientId: "web.service",
      redirectURI: "https://example.test/sign-in",
      ...linkTo,
    });
    const button = document.createElement("button");
    host.append(button);
    let pending;
    button.onclick = () => {
      pending = action.start();
    };
    button.click();
    button.remove();
    return pending;
  }
  for (const [login, link] of [
    [google, apple],
    [apple, google],
  ]) {
    const first = await login();
    const result = await link({ linkTo: first.user });
    verify(
      first.operationType === "signIn" && result.operationType === "link",
      "explicit direct operation",
    );
    verify(
      first.user === result.user && result.user === auth.currentUser,
      "preserve account",
    );
    verify(
      result.user.providerData
        .map((p) => p.providerId)
        .sort()
        .join(",") === "apple.com,google.com",
      "linked both providers",
    );
    await auth.signOut();
  }
  host.remove();
}
