export interface IBibleVersion {
  id: string;
  name: string;
  language: string;
  abbrev: string;
}

export interface IBibleBook {
  id: number;
  name: string;
  abbrev: string;
  testament: 'VT' | 'NT';
  chaptersCount: number;
}

export interface IBibleVerseItem {
  verse: number;
  text: string;
}

export interface IBibleChapterResponse {
  version: IBibleVersion;
  book: IBibleBook;
  chapter: number;
  totalChapters: number;
  verses: IBibleVerseItem[];
  prevChapter: { bookId: number; chapter: number } | null;
  nextChapter: { bookId: number; chapter: number } | null;
}

export interface IBibleSearchResultItem {
  bookId: number;
  bookName: string;
  bookAbbrev: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface IBibleSearchResponse {
  version: IBibleVersion;
  query: string;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  results: IBibleSearchResultItem[];
}
