import { Injectable } from "@nestjs/common";
import type { PersonRef } from "../../domain/people/handle";
import { PersonHandle } from "../../domain/people/handle";
import type { Post } from "./people.repository";
import { XProfilePage } from "./x/x-profile.page";

/** Що майданчик каже про людину й що вона написала останнім. */
export type PersonRead = {
  handle: string;
  name: string;
  avatar: string | null;
  followers: number | null;
  bio: string | null;
  posts: Post[];
};

/**
 * Читання людей — один вхід на всі майданчики. Поки майданчик один, X; новий
 * додається своїм читачем поруч і гілкою тут, решта коду його не помічає.
 */
@Injectable()
export class PeoplePlatforms {
  constructor(private readonly x: XProfilePage) {}

  async read(ref: PersonRef, signal?: AbortSignal): Promise<PersonRead> {
    switch (ref.platform) {
      case "x": {
        const { profile, posts } = await this.x.read(ref.handle, signal);
        const accountId = PersonHandle.id(ref);
        return {
          handle: profile.handle,
          name: profile.name,
          avatar: profile.avatar,
          followers: profile.followers,
          bio: profile.bio,
          posts: posts.map((p) => ({ ...p, id: `x:${p.id}`, accountId })),
        };
      }
      default:
        throw new Error(`невідомий майданчик: ${String((ref as { platform: unknown }).platform)}`);
    }
  }
}
