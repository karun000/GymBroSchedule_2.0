export const AndroidImportance = { DEFAULT: 3 };
export const AndroidStyle = { BIGTEXT: 1 };
export const AuthorizationStatus = { NOT_DETERMINED: 0, AUTHORIZED: 1 };
export const EventType = { PRESS: 1 };

export default {
  async getNotificationSettings() { return { authorizationStatus: AuthorizationStatus.AUTHORIZED }; },
  async requestPermission() {},
  async displayNotification({ title, body }) { await window.gymbro.notify(title, body); },
  onForegroundEvent() { return () => {}; },
};
