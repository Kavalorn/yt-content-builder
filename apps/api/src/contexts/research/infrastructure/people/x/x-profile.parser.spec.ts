import { describe, expect, it } from "vitest";
import { X_PAGES } from "./x-profile.fixture";
import { XProfileParser } from "./x-profile.parser";

/**
 * Парсер читає справжні сторінки (урізані, див. фікстуру), а дрібні випадки,
 * яких у знятих сторінках не трапилось, — зі сторінки, складеної тут у тій
 * самій формі.
 */

describe("справжні сторінки", () => {
  it("karpathy: профіль, довгий пост цілком, цитата, медіа, сутності", () => {
    const page = XProfileParser.parse(X_PAGES.karpathy);
    expect(page.timeline).toBe(true);
    expect(page.profile).toMatchObject({ handle: "karpathy", name: "Andrej Karpathy", protected: false });
    expect(page.profile!.followers).toBeGreaterThan(4_000_000);
    expect(page.profile!.avatar).toMatch(/_bigger\.jpg$/);
    expect(page.posts.map((p) => p.id)).toEqual(["2109361546505966046", "2105909609487872075", "2105819303471976479"]);

    const [note, quoting, withPhoto] = page.posts;
    // Довгий пост: у full_text обрізано на 278 знаках, повний — у note_tweet.
    expect(note!.text.length).toBeGreaterThan(600);
    expect(note!.text).toContain("~75% of the population");
    expect(note!.url).toBe("https://x.com/karpathy/status/2109361546505966046");
    expect(note!.quote).toMatchObject({ handle: "karpathy", url: "https://x.com/karpathy/status/2042334451611693415" });
    expect(note!.publishedAt).toBe(1791745957000);
    expect(note!.likes).toBe(43309);
    expect(note!.views).toBeGreaterThan(6_000_000);

    expect(quoting!.quote?.handle).toBe("celestepoasts");
    expect(withPhoto!.text).toContain("tips & tricks");
    expect(withPhoto!.text).not.toMatch(/https:\/\/t\.co\//);
    expect(withPhoto!.media).toEqual([{ kind: "photo", thumb: expect.stringMatching(/^https:\/\/pbs\.twimg\.com\/media\//) }]);
  });

  it("simonw: t.co розгорнуто, посилання на медіа відрізано", () => {
    const page = XProfileParser.parse(X_PAGES.simonw);
    const [ft, epicycles, python] = page.posts;
    expect(ft!.text).toMatch(/https:\/\/www\.ft\.com\/content\/\S+$/);
    expect(ft!.text).not.toMatch(/https:\/\/t\.co\//);
    expect(ft!.media).toHaveLength(1);
    expect(epicycles!.text).toBe('OK, "using Fourier epicycles" is a new twist');
    expect(epicycles!.quote).toMatchObject({ name: expect.any(String), handle: "fofrAI" });
    expect(python!.text).toMatch(/https:\/\/simonwillison\.net\/2026\/Oct\/12\/python-3-15\/$/);
  });

  it("fchollet: закріплений позначено, пости для підписників пропущено", () => {
    const page = XProfileParser.parse(X_PAGES.fchollet);
    expect(page.posts.map((p) => [p.id, p.pinned])).toEqual([
      ["2051370269445615965", true],
      ["2111507711653564543", false],
    ]);
  });
});

/** Сторінка в тій самій формі, що в X: відповідь — JS-рядком у потоці. */
function pageOf(response: unknown, escape: (literal: string) => string = (s) => s): string {
  const literal = escape(JSON.stringify(JSON.stringify(response)));
  return `<html><body><script>($R=>$R[1].next($R[2]={kind:"GraphQLRequestStream.Completed",requestId:1,key:"q",result:$R[3]={kind:"Result.Ok",value:${literal}}}))($R["tsr"])</script></body></html>`;
}

const user = (handle: string) => ({ __typename: "User", core: { name: handle.toUpperCase(), screen_name: handle } });

const tweet = (id: string, extra: Record<string, unknown> = {}) => ({
  __typename: "Tweet",
  rest_id: id,
  core: { user_results: { result: user("someone") } },
  counts: { favorite_count: 5 },
  details: { created_at_ms: 1_790_000_000_000, full_text: `post ${id}` },
  ...extra,
});

const timeline = (instructions: unknown[]) => ({
  data: {
    user_result_by_screen_name: {
      result: { ...user("someone"), profile_user_originals_timeline: { timeline: { instructions } } },
    },
  },
});

const item = (result: unknown) => ({ content: { __typename: "TimelineTimelineItem", content: { tweet_results: { result } } } });

describe("складені сторінки", () => {
  it("межі тексту — по сирому тексту, сутності розкодовуються після", () => {
    // `&amp;` — п'ять знаків у межах; медіа-посилання стоїть одразу за ними.
    const full = "R&amp;D notes https://t.co/media1";
    const page = XProfileParser.parse(
      pageOf(timeline([{ __typename: "TimelineAddEntries", entries: [item(tweet("1", { details: { created_at_ms: 1, full_text: full, display_text_range: [0, 13] } }))] }])),
    );
    expect(page.posts[0]!.text).toBe("R&D notes");
  });

  it("пост з обмеженнями показу розгортається, модуль гілки читається, курсори — повз", () => {
    const page = XProfileParser.parse(
      pageOf(
        timeline([
          {
            __typename: "TimelineAddEntries",
            entries: [
              item({ __typename: "TweetWithVisibilityResults", tweet: tweet("10") }),
              {
                content: {
                  __typename: "TimelineTimelineModule",
                  items: [{ item: { content: { tweet_results: { result: tweet("11") } } } }, { item: { content: { tweet_results: { result: tweet("12") } } } }],
                },
              },
              item({ __typename: "TweetTombstone" }),
              { content: { __typename: "TimelineTimelineCursor", value: "abc", cursor_type: "Bottom" } },
            ],
          },
        ]),
      ),
    );
    expect(page.posts.map((p) => p.id)).toEqual(["10", "11", "12"]);
  });

  it("екранування \\x у рядку не ламає розбір", () => {
    const page = XProfileParser.parse(
      pageOf(timeline([{ __typename: "TimelineAddEntries", entries: [item(tweet("7", { details: { created_at_ms: 1, full_text: "a <b> c" } }))] }]), (s) =>
        s.replace(/</g, "\\x3C").replace(/>/g, "\\x3E"),
      ),
    );
    expect(page.posts[0]!.text).toBe("a <b> c");
  });

  it("опис профілю: t.co розгорнуто, порожній — null", () => {
    const withBio = {
      ...user("simonw"),
      profile_bio: {
        description: "Creator of Datasette &amp; more: https://t.co/abc",
        entities: { description: { urls: [{ url: "https://t.co/abc", expanded_url: "https://simonwillison.net" }] } },
      },
    };
    const page = XProfileParser.parse(pageOf({ data: { user_result_by_screen_name: { result: withBio } } }));
    expect(page.profile?.bio).toBe("Creator of Datasette & more: https://simonwillison.net");
    // У karpathy опис порожній.
    expect(XProfileParser.parse(X_PAGES.karpathy).profile?.bio).toBeNull();
  });

  it("профіль без таймлайна — так і кажемо, а не «постів нема»", () => {
    const page = XProfileParser.parse(pageOf({ data: { user_result_by_screen_name: { result: user("quiet") } } }));
    expect(page.profile?.handle).toBe("quiet");
    expect(page.timeline).toBe(false);
    expect(page.posts).toEqual([]);
  });

  it("сторінка без вбудованих відповідей — порожньо", () => {
    expect(XProfileParser.parse("<html><body>Something went wrong</body></html>")).toEqual({
      profile: null,
      timeline: false,
      posts: [],
    });
  });
});
