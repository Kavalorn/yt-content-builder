export class YouTubeUrls {
  static video(id: string): string {
    return `https://www.youtube.com/watch?v=${id}`;
  }

  static studio(id: string): string {
    return `https://studio.youtube.com/video/${id}/edit`;
  }

  /** Вкладка монетизації відео: перемикач реклами й анкета придатності для неї. */
  static monetization(id: string): string {
    return `https://studio.youtube.com/video/${id}/monetization`;
  }

  static channel(id: string): string {
    return `https://www.youtube.com/channel/${id}`;
  }
}
