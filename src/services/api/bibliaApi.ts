import { request } from './apiClient';
import {
  IBibleBook,
  IBibleChapterResponse,
  IBibleSearchResponse,
  IBibleVersion,
} from '../../types/biblia';
import {
  cacheChapter,
  getCachedChapter,
  getChapterFromOfflineVersion,
  isVersionDownloaded,
  saveOfflineVersion,
  searchOfflineVersion,
} from '../offline/offlineBibleDatabase';

export const FALLBACK_VERSIONS: IBibleVersion[] = [
  { id: 'arc', name: 'Almeida Revista e Corrigida', language: 'pt', abbrev: 'ARC' },
  { id: 'ara', name: 'Almeida Revista e Atualizada', language: 'pt', abbrev: 'ARA' },
  { id: 'acf', name: 'Almeida Corrigida Fiel', language: 'pt', abbrev: 'ACF' },
  { id: 'nvi', name: 'Nova Versão Internacional', language: 'pt', abbrev: 'NVI' },
  { id: 'kjv', name: 'King James Version', language: 'en', abbrev: 'KJV' },
  { id: 'rvr', name: 'Reina-Valera 1960', language: 'es', abbrev: 'RVR' },
  { id: 'fr', name: "Bible de l'Épée", language: 'fr', abbrev: 'FR' },
];

export const FALLBACK_BOOKS: IBibleBook[] = [
  { id: 1, name: 'Gênesis', abbrev: 'gn', testament: 'VT', chaptersCount: 50 },
  { id: 2, name: 'Êxodo', abbrev: 'ex', testament: 'VT', chaptersCount: 40 },
  { id: 3, name: 'Levítico', abbrev: 'lv', testament: 'VT', chaptersCount: 27 },
  { id: 4, name: 'Números', abbrev: 'nm', testament: 'VT', chaptersCount: 36 },
  { id: 5, name: 'Deuteronômio', abbrev: 'dt', testament: 'VT', chaptersCount: 34 },
  { id: 6, name: 'Josué', abbrev: 'js', testament: 'VT', chaptersCount: 24 },
  { id: 7, name: 'Juízes', abbrev: 'jz', testament: 'VT', chaptersCount: 21 },
  { id: 8, name: 'Rute', abbrev: 'rt', testament: 'VT', chaptersCount: 4 },
  { id: 9, name: '1 Samuel', abbrev: '1sm', testament: 'VT', chaptersCount: 31 },
  { id: 10, name: '2 Samuel', abbrev: '2sm', testament: 'VT', chaptersCount: 24 },
  { id: 11, name: '1 Reis', abbrev: '1rs', testament: 'VT', chaptersCount: 22 },
  { id: 12, name: '2 Reis', abbrev: '2rs', testament: 'VT', chaptersCount: 25 },
  { id: 13, name: '1 Crônicas', abbrev: '1cr', testament: 'VT', chaptersCount: 29 },
  { id: 14, name: '2 Crônicas', abbrev: '2cr', testament: 'VT', chaptersCount: 36 },
  { id: 15, name: 'Esdras', abbrev: 'ed', testament: 'VT', chaptersCount: 10 },
  { id: 16, name: 'Neemias', abbrev: 'ne', testament: 'VT', chaptersCount: 13 },
  { id: 17, name: 'Ester', abbrev: 'et', testament: 'VT', chaptersCount: 10 },
  { id: 18, name: 'Jó', abbrev: 'jb', testament: 'VT', chaptersCount: 42 },
  { id: 19, name: 'Salmos', abbrev: 'sl', testament: 'VT', chaptersCount: 150 },
  { id: 20, name: 'Provérbios', abbrev: 'pv', testament: 'VT', chaptersCount: 31 },
  { id: 21, name: 'Eclesiastes', abbrev: 'ec', testament: 'VT', chaptersCount: 12 },
  { id: 22, name: 'Cantares', abbrev: 'ct', testament: 'VT', chaptersCount: 8 },
  { id: 23, name: 'Isaías', abbrev: 'is', testament: 'VT', chaptersCount: 66 },
  { id: 24, name: 'Jeremias', abbrev: 'jr', testament: 'VT', chaptersCount: 52 },
  { id: 25, name: 'Lamentações', abbrev: 'lm', testament: 'VT', chaptersCount: 5 },
  { id: 26, name: 'Ezequiel', abbrev: 'ez', testament: 'VT', chaptersCount: 48 },
  { id: 27, name: 'Daniel', abbrev: 'dn', testament: 'VT', chaptersCount: 12 },
  { id: 28, name: 'Oseias', abbrev: 'os', testament: 'VT', chaptersCount: 14 },
  { id: 29, name: 'Joel', abbrev: 'jl', testament: 'VT', chaptersCount: 3 },
  { id: 30, name: 'Amós', abbrev: 'am', testament: 'VT', chaptersCount: 9 },
  { id: 31, name: 'Obadias', abbrev: 'ob', testament: 'VT', chaptersCount: 1 },
  { id: 32, name: 'Jonas', abbrev: 'jn', testament: 'VT', chaptersCount: 4 },
  { id: 33, name: 'Miqueias', abbrev: 'mq', testament: 'VT', chaptersCount: 7 },
  { id: 34, name: 'Naum', abbrev: 'na', testament: 'VT', chaptersCount: 3 },
  { id: 35, name: 'Habacuque', abbrev: 'hc', testament: 'VT', chaptersCount: 3 },
  { id: 36, name: 'Sofonias', abbrev: 'sf', testament: 'VT', chaptersCount: 3 },
  { id: 37, name: 'Ageu', abbrev: 'ag', testament: 'VT', chaptersCount: 2 },
  { id: 38, name: 'Zacarias', abbrev: 'zc', testament: 'VT', chaptersCount: 14 },
  { id: 39, name: 'Malaquias', abbrev: 'ml', testament: 'VT', chaptersCount: 4 },
  { id: 40, name: 'Mateus', abbrev: 'mt', testament: 'NT', chaptersCount: 28 },
  { id: 41, name: 'Marcos', abbrev: 'mc', testament: 'NT', chaptersCount: 16 },
  { id: 42, name: 'Lucas', abbrev: 'lc', testament: 'NT', chaptersCount: 24 },
  { id: 43, name: 'João', abbrev: 'jo', testament: 'NT', chaptersCount: 21 },
  { id: 44, name: 'Atos', abbrev: 'at', testament: 'NT', chaptersCount: 28 },
  { id: 45, name: 'Romanos', abbrev: 'rm', testament: 'NT', chaptersCount: 16 },
  { id: 46, name: '1 Coríntios', abbrev: '1co', testament: 'NT', chaptersCount: 16 },
  { id: 47, name: '2 Coríntios', abbrev: '2co', testament: 'NT', chaptersCount: 13 },
  { id: 48, name: 'Gálatas', abbrev: 'gl', testament: 'NT', chaptersCount: 6 },
  { id: 49, name: 'Efésios', abbrev: 'ef', testament: 'NT', chaptersCount: 6 },
  { id: 50, name: 'Filipenses', abbrev: 'fp', testament: 'NT', chaptersCount: 4 },
  { id: 51, name: 'Colossenses', abbrev: 'cl', testament: 'NT', chaptersCount: 4 },
  { id: 52, name: '1 Tessalonicenses', abbrev: '1ts', testament: 'NT', chaptersCount: 5 },
  { id: 53, name: '2 Tessalonicenses', abbrev: '2ts', testament: 'NT', chaptersCount: 3 },
  { id: 54, name: '1 Timóteo', abbrev: '1tm', testament: 'NT', chaptersCount: 6 },
  { id: 55, name: '2 Timóteo', abbrev: '2tm', testament: 'NT', chaptersCount: 4 },
  { id: 56, name: 'Tito', abbrev: 'tt', testament: 'NT', chaptersCount: 3 },
  { id: 57, name: 'Filemom', abbrev: 'fm', testament: 'NT', chaptersCount: 1 },
  { id: 58, name: 'Hebreus', abbrev: 'hb', testament: 'NT', chaptersCount: 13 },
  { id: 59, name: 'Tiago', abbrev: 'tg', testament: 'NT', chaptersCount: 5 },
  { id: 60, name: '1 Pedro', abbrev: '1pe', testament: 'NT', chaptersCount: 5 },
  { id: 61, name: '2 Pedro', abbrev: '2pe', testament: 'NT', chaptersCount: 3 },
  { id: 62, name: '1 João', abbrev: '1jo', testament: 'NT', chaptersCount: 5 },
  { id: 63, name: '2 João', abbrev: '2jo', testament: 'NT', chaptersCount: 1 },
  { id: 64, name: '3 João', abbrev: '3jo', testament: 'NT', chaptersCount: 1 },
  { id: 65, name: 'Judas', abbrev: 'jd', testament: 'NT', chaptersCount: 1 },
  { id: 66, name: 'Apocalipse', abbrev: 'ap', testament: 'NT', chaptersCount: 22 },
];

export const bibliaApi = {
  async getVersions(): Promise<IBibleVersion[]> {
    try {
      const res = await request<{ data: IBibleVersion[] }>('/biblia/versoes');
      return res.data;
    } catch {
      return FALLBACK_VERSIONS;
    }
  },

  async getBooks(): Promise<IBibleBook[]> {
    try {
      const res = await request<{ data: IBibleBook[] }>('/biblia/livros');
      return res.data;
    } catch {
      return FALLBACK_BOOKS;
    }
  },

  async getChapter(
    versionId: string,
    bookId: number,
    chapter: number
  ): Promise<IBibleChapterResponse> {
    const version = FALLBACK_VERSIONS.find((v) => v.id === versionId.toLowerCase()) || {
      id: versionId,
      name: versionId.toUpperCase(),
      language: 'pt',
      abbrev: versionId.toUpperCase(),
    };

    // 1. Tenta carregar do cache de capítulos ou da versão baixada offline
    const isDownloaded = await isVersionDownloaded(versionId);
    if (isDownloaded) {
      const fromFull = await getChapterFromOfflineVersion(version, FALLBACK_BOOKS, bookId, chapter);
      if (fromFull) return fromFull;
    }

    const cached = await getCachedChapter(versionId, bookId, chapter);
    if (cached) return cached;

    // 2. Se tiver rede, busca na API
    try {
      const res = await request<IBibleChapterResponse>(`/biblia/${versionId}/${bookId}/${chapter}`);
      // Salva no cache local para nunca mais precisar de rede para esse capítulo
      cacheChapter(res).catch(() => {});
      return res;
    } catch (err) {
      // Se a requisição de rede falhou, tenta mais uma vez o cache
      if (cached) return cached;
      throw err;
    }
  },

  async search(
    versionId: string,
    query: string,
    bookId?: number,
    page: number = 1
  ): Promise<IBibleSearchResponse> {
    const version = FALLBACK_VERSIONS.find((v) => v.id === versionId.toLowerCase()) || {
      id: versionId,
      name: versionId.toUpperCase(),
      language: 'pt',
      abbrev: versionId.toUpperCase(),
    };

    const isDownloaded = await isVersionDownloaded(versionId);
    if (isDownloaded) {
      const offlineSearch = await searchOfflineVersion(version, FALLBACK_BOOKS, query, bookId, page);
      if (offlineSearch) return offlineSearch;
    }

    const url = `/biblia/${versionId}/pesquisar?q=${encodeURIComponent(query)}${
      bookId ? `&livroId=${bookId}` : ''
    }&page=${page}`;

    return request<IBibleSearchResponse>(url);
  },

  async downloadVersionForOffline(versionId: string): Promise<boolean> {
    try {
      const booksData = await request<any[]>(`/biblia/${versionId}/download`);
      await saveOfflineVersion(versionId, booksData);
      return true;
    } catch (err) {
      console.error(`Erro ao baixar versão ${versionId} offline:`, err);
      return false;
    }
  },

  async isVersionDownloaded(versionId: string): Promise<boolean> {
    return isVersionDownloaded(versionId);
  },
};
