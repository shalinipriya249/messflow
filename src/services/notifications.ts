export type NotificationPermissionState = 'unsupported' | NotificationPermission

export const browserNotifications = {
  async requestPermission(): Promise<NotificationPermissionState> {
    if (!('Notification' in window)) return 'unsupported'
    return Notification.requestPermission()
  },

  send(title: string, body: string) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    new Notification(title, { body, icon: '/favicon.svg', tag: 'messflow-update' })
  },
}
