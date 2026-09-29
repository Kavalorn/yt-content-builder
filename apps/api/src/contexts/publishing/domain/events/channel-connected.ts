/** Канал підключено — новий чи наново: виробництво заводить йому теку, якщо її ще немає. */
export class ChannelConnected {
  constructor(readonly channelId: string) {}
}
