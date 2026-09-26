/** Які відео каналу вийшли з наших задач: id відео → id задачі. */
export abstract class PublishedJobs {
  abstract byVideo(): Map<string, string>;
}
