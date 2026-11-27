import {
  IBibleBook,
  IBibleChapterResponse,
  IBibleSearchResponse,
  IBibleSearchResultItem,
  IBibleVersion,
} from '../../types/biblia';

const DB_NAME = 'biblia_canticos_db';
const DB_VERSION = 1;
const STORE_CHAPTERS = 'cached_chapters';
const STORE_VERSIONS = 'offline_versions';

interface RawBook {
  abbrev: string;
  name: string;
  chapters: string[][];
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return reject(new Error('IndexedDB não suportado neste navegador'));
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_CHAPTERS)) {
        db.createObjectStore(STORE_CHAPTERS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_VERSIONS)) {
        db.createObjectStore(STORE_VERSIONS, { keyPath: 'versionId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Salva um capítulo lido no cache offline (IndexedDB)
 */
export async function cacheChapter(chapterData: IBibleChapterResponse): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CHAPTERS, 'readwrite');
    const store = tx.objectStore(STORE_CHAPTERS);
    const key = `${chapterData.version.id}_${chapterData.book.id}_${chapterData.chapter}`;

    await new Promise<void>((resolve, reject) => {
      const req = store.put({ key, data: chapterData, timestamp: Date.now() });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Erro ao salvar capítulo em cache:', err);
  }
}

/**
 * Obtém um capítulo do cache offline
 */
export async function getCachedChapter(
  versionId: string,
  bookId: number,
  chapter: number
): Promise<IBibleChapterResponse | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CHAPTERS, 'readonly');
    const store = tx.objectStore(STORE_CHAPTERS);
    const key = `${versionId.toLowerCase()}_${bookId}_${chapter}`;

    return new Promise((resolve) => {
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result ? (req.result.data as IBibleChapterResponse) : null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/**
 * Salva uma versão bíblica completa no IndexedDB para uso 100% offline
 */
export async function saveOfflineVersion(versionId: string, books: RawBook[]): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_VERSIONS, 'readwrite');
  const store = tx.objectStore(STORE_VERSIONS);

  return new Promise((resolve, reject) => {
    const req = store.put({
      versionId: versionId.toLowerCase(),
      books,
      savedAt: Date.now(),
    });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Verifica se a versão completa foi baixada offline
 */
export async function isVersionDownloaded(versionId: string): Promise<boolean> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_VERSIONS, 'readonly');
    const store = tx.objectStore(STORE_VERSIONS);

    return new Promise((resolve) => {
      const req = store.get(versionId.toLowerCase());
      req.onsuccess = () => resolve(!!req.result);
      req.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

/**
 * Obtém a lista de IDs de versões baixadas para uso offline
 */
export async function getDownloadedVersions(): Promise<string[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_VERSIONS, 'readonly');
    const store = tx.objectStore(STORE_VERSIONS);

    return new Promise((resolve) => {
      const req = store.getAllKeys();
      req.onsuccess = () => resolve((req.result as string[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

/**
 * Lê um capítulo a partir da versão completa armazenada offline
 */
export async function getChapterFromOfflineVersion(
  version: IBibleVersion,
  booksMeta: IBibleBook[],
  bookId: number,
  chapter: number
): Promise<IBibleChapterResponse | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_VERSIONS, 'readonly');
    const store = tx.objectStore(STORE_VERSIONS);

    const record = await new Promise<any>((resolve) => {
      const req = store.get(version.id.toLowerCase());
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });

    if (!record || !record.books) return null;

    const rawBooks: RawBook[] = record.books;
    const rawBook = rawBooks[bookId - 1];
    if (!rawBook || !rawBook.chapters) return null;

    const chapterIdx = chapter - 1;
    if (chapterIdx < 0 || chapterIdx >= rawBook.chapters.length) return null;

    const verses = (rawBook.chapters[chapterIdx] || []).map((text, idx) => ({
      verse: idx + 1,
      text,
    }));

    const bookMeta = booksMeta.find((b) => b.id === bookId) || {
      id: bookId,
      name: rawBook.name,
      abbrev: rawBook.abbrev,
      testament: bookId <= 39 ? 'VT' : 'NT',
      chaptersCount: rawBook.chapters.length,
    };

    let prevChapter: { bookId: number; chapter: number } | null = null;
    let nextChapter: { bookId: number; chapter: number } | null = null;

    if (chapter > 1) {
      prevChapter = { bookId, chapter: chapter - 1 };
    } else if (bookId > 1) {
      const prevMeta = booksMeta.find((b) => b.id === bookId - 1);
      prevChapter = { bookId: bookId - 1, chapter: prevMeta ? prevMeta.chaptersCount : 1 };
    }

    if (chapter < rawBook.chapters.length) {
      nextChapter = { bookId, chapter: chapter + 1 };
    } else if (bookId < 66) {
      nextChapter = { bookId: bookId + 1, chapter: 1 };
    }

    return {
      version,
      book: bookMeta,
      chapter,
      totalChapters: rawBook.chapters.length,
      verses,
      prevChapter,
      nextChapter,
    };
  } catch (err) {
    console.warn('Erro ao carregar capítulo de versão offline:', err);
    return null;
  }
}

/**
 * Pesquisa offline na versão baixada
 */
export async function searchOfflineVersion(
  version: IBibleVersion,
  booksMeta: IBibleBook[],
  query: string,
  bookId?: number,
  page: number = 1,
  limit: number = 20
): Promise<IBibleSearchResponse | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_VERSIONS, 'readonly');
    const store = tx.objectStore(STORE_VERSIONS);

    const record = await new Promise<any>((resolve) => {
      const req = store.get(version.id.toLowerCase());
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });

    if (!record || !record.books) return null;

    const rawBooks: RawBook[] = record.books;
    const normQ = normalizeText(query);
    const matches: IBibleSearchResultItem[] = [];

    const startIdx = bookId ? bookId - 1 : 0;
    const endIdx = bookId ? bookId : rawBooks.length;

    for (let bIdx = startIdx; bIdx < endIdx; bIdx++) {
      const rawBook = rawBooks[bIdx];
      if (!rawBook) continue;
      const bMeta = booksMeta.find((b) => b.id === bIdx + 1);
      const bName = bMeta ? bMeta.name : rawBook.name;
      const bAbbrev = bMeta ? bMeta.abbrev : rawBook.abbrev;

      for (let cIdx = 0; cIdx < rawBook.chapters.length; cIdx++) {
        const chapNum = cIdx + 1;
        const chapVerses = rawBook.chapters[cIdx];
        for (let vIdx = 0; vIdx < chapVerses.length; vIdx++) {
          const verseText = chapVerses[vIdx];
          if (normalizeText(verseText).includes(normQ)) {
            matches.push({
              bookId: bIdx + 1,
              bookName: bName,
              bookAbbrev: bAbbrev,
              chapter: chapNum,
              verse: vIdx + 1,
              text: verseText,
            });
          }
        }
      }
    }

    const total = matches.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const offset = (page - 1) * limit;

    return {
      version,
      query,
      total,
      page,
      limit,
      totalPages,
      results: matches.slice(offset, offset + limit),
    };
  } catch {
    return null;
  }
}
