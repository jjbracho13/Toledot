import type { Bible } from "./bible";
import { versesForCitation } from "./bible";
import { events } from "./data";

export function getEventsWithVerses(bible: Bible | null) {
  return events.map((event) => ({
    ...event,
    verses:
      bible && event.book
        ? versesForCitation(bible, {
            book: event.book,
            chapter: event.chapter ?? 1,
            verseStart: event.verseStart ?? 1,
            verseEnd: event.verseEnd ?? event.verseStart ?? 1,
          })
        : [],
  }));
}
