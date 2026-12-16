const element = (id) => document.getElementById(id);

export function renderAppInfo({ title, subtitle, logo }) {
  document.title = title;

  const appLogo = element("app-logo");
  appLogo.heading = title;
  appLogo.label = title;
  if (subtitle) {
    appLogo.description = subtitle;
  }
  if (logo) {
    appLogo.thumbnail = logo;
  }
}

export function renderSession({ user, signIn, signOut }) {
  if (user) {
    const userButton = element("user");
    userButton.fullName = user.fullName;
    userButton.username = user.username;
    userButton.thumbnail = user.thumbnailUrl ?? undefined;
    userButton.label = `Menú de ${user.fullName}`;
    userButton.hidden = false;

    element("user-menu-group").groupTitle = user.fullName;
    const userMenu = element("user-menu");
    userMenu.referenceElement = userButton;
    userMenu.hidden = false;
    element("sign-out").addEventListener("calciteDropdownItemSelect", signOut);
  } else if (signIn) {
    const signInButton = element("sign-in");
    signInButton.hidden = false;
    signInButton.addEventListener("click", signIn);
  }
}
