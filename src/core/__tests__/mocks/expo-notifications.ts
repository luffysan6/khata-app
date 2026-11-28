export const AndroidImportance = { LOW: 2, DEFAULT: 3 };
export const AndroidNotificationVisibility = { PUBLIC: 1, SECRET: -1 };
export const AndroidNotificationPriority = { LOW: 'low' };
export const SchedulableTriggerInputTypes = { TIME_INTERVAL: 'timeInterval', DATE: 'date' };
export const DEFAULT_ACTION_IDENTIFIER = 'expo.modules.notifications.actions.DEFAULT';

export async function getPermissionsAsync() {
  return { granted: false };
}
export async function requestPermissionsAsync() {
  return { granted: false };
}
export async function setNotificationChannelAsync() {
  return null;
}
export async function setNotificationCategoryAsync() {
  return null;
}
export async function getAllScheduledNotificationsAsync() {
  return [];
}
export async function cancelScheduledNotificationAsync() {
  return undefined;
}
export async function scheduleNotificationAsync() {
  return 'notif-id';
}
