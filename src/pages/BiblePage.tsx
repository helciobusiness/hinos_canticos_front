import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Search,
  Download,
  Check,
  Copy,
  Share2,
  Sliders,
  Type,
  Book,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { bibliaApi, FALLBACK_BOOKS, FALLBACK_VERSIONS } from '../services/api/bibliaApi';
import {
  IBibleBook,
  IBibleChapterResponse,
  IBibleSearchResultItem,
  IBibleVersion,
} from '../types/biblia';
import { useToast } from '../components/Toast';

export const BiblePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  // Estados principais
  const [versions, setVersions] = useState<IBibleVersion[]>(FALLBACK_VERSIONS);
  const [books, setBooks] = useState<IBibleBook[]>(FALLBACK_BOOKS);
  const [selectedVersionId, setSelectedVersionId] = useState<string>(() => {
    return searchParams.get('v') || localStorage.getItem('hc_bible_version') || 'arc';
  });
  const [selectedBookId, setSelectedBookId] = useState<number>(() => {
    const b = searchParams.get('b');
    return b ? parseInt(b, 10) : 1; // 1 = Gênesis
  });
  const [selectedChapter, setSelectedChapter] = useState<number>(() => {
    const c = searchParams.get('c');
    return c ? parseInt(c, 10) : 1;
  });

  // Dados do capítulo atual
  const [chapterData, setChapterData] = useState<IBibleChapterResponse | null>(null);
  const [isLoadingChapter, setIsLoadingChapter] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal / Seletor de Livros e Capítulos
  const [isNavModalOpen, setIsNavModalOpen] = useState<boolean>(false);
  const [navTab, setNavTab] = useState<'VT' | 'NT'>('VT');
  const [tempBookForChapters, setTempBookForChapters] = useState<IBibleBook | null>(null);
  const [bookSearchFilter, setBookSearchFilter] = useState<string>('');

  // Modo de Pesquisa Textual
  const [isSearchMode, setIsSearchMode] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<IBibleSearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchTotal, setSearchTotal] = useState<number>(0);

  // Status Offline
  const [isOfflineDownloaded, setIsOfflineDownloaded] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Tamanho de Fonte
  const [fontSize, setFontSize] = useState<number>(() => {
    const saved = localStorage.getItem('hc_bible_font_size');
    return saved ? parseInt(saved, 10) : 18;
  });

  // Versículo destacado ou selecionado
  const [highlightedVerse, setHighlightedVerse] = useState<number | null>(null);

  const topRef = useRef<HTMLDivElement>(null);

  // Carrega lista de versões e livros da API
  useEffect(() => {
    async function init() {
      try {
        const [vers, bks] = await Promise.all([
          bibliaApi.getVersions(),
          bibliaApi.getBooks(),
        ]);
        if (vers.length > 0) setVersions(vers);
        if (bks.length > 0) setBooks(bks);
      } catch (err) {
        console.warn('Usando catálogo padrão local da Bíblia:', err);
      }
    }
    init();
  }, []);

  // Verifica status offline da versão selecionada
  useEffect(() => {
    async function checkOffline() {
      const downloaded = await bibliaApi.isVersionDownloaded(selectedVersionId);
      setIsOfflineDownloaded(downloaded);
    }
    checkOffline();
  }, [selectedVersionId]);

  // Carrega capítulo quando versão, livro ou capítulo mudam
  useEffect(() => {
    let isCancelled = false;

    async function load() {
      setIsLoadingChapter(true);
      setErrorMsg(null);
      try {
        const data = await bibliaApi.getChapter(selectedVersionId, selectedBookId, selectedChapter);
        if (!isCancelled) {
          setChapterData(data);
          setIsLoadingChapter(false);
          topRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.error('Erro ao buscar capítulo:', err);
          setErrorMsg(err.message || 'Não foi possível carregar o capítulo.');
          setIsLoadingChapter(false);
        }
      }
    }

    load();

    // Atualiza parâmetros da URL
    setSearchParams({ v: selectedVersionId, b: String(selectedBookId), c: String(selectedChapter) });
    localStorage.setItem('hc_bible_version', selectedVersionId);

    return () => {
      isCancelled = true;
    };
  }, [selectedVersionId, selectedBookId, selectedChapter, setSearchParams]);

  // Salva tamanho de fonte
  const changeFontSize = (delta: number) => {
    setFontSize((prev) => {
      const next = Math.min(28, Math.max(14, prev + delta));
      localStorage.setItem('hc_bible_font_size', String(next));
      return next;
    });
  };

  // Baixar versão para offline
  const handleDownloadOffline = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    showToast(`Baixando Bíblia (${selectedVersionId.toUpperCase()}) para uso 100% offline...`);

    const success = await bibliaApi.downloadVersionForOffline(selectedVersionId);
    setIsDownloading(false);

    if (success) {
      setIsOfflineDownloaded(true);
      showToast(`Bíblia ${selectedVersionId.toUpperCase()} pronta para leitura sem internet!`);
    } else {
      showToast('Não foi possível concluir o download offline. Verifique a conexão.', 'error');
    }
  };

  // Navegação
  const handlePrevChapter = () => {
    if (!chapterData?.prevChapter) return;
    setSelectedBookId(chapterData.prevChapter.bookId);
    setSelectedChapter(chapterData.prevChapter.chapter);
    setHighlightedVerse(null);
  };

  const handleNextChapter = () => {
    if (!chapterData?.nextChapter) return;
    setSelectedBookId(chapterData.nextChapter.bookId);
    setSelectedChapter(chapterData.nextChapter.chapter);
    setHighlightedVerse(null);
  };

  // Seleção de Livro e Capítulo
  const handleSelectBook = (book: IBibleBook) => {
    setTempBookForChapters(book);
  };

  const handleSelectChapterNumber = (chap: number) => {
    if (!tempBookForChapters) return;
    setSelectedBookId(tempBookForChapters.id);
    setSelectedChapter(chap);
    setTempBookForChapters(null);
    setIsNavModalOpen(false);
    setHighlightedVerse(null);
  };

  // Copiar versículo
  const handleCopyVerse = (verseNum: number, text: string) => {
    const currentBook = books.find((b) => b.id === selectedBookId);
    const cite = `${currentBook?.name || ''} ${selectedChapter}:${verseNum} (${selectedVersionId.toUpperCase()})\n"${text}"`;
    navigator.clipboard.writeText(cite);
    showToast(`Versículo ${selectedChapter}:${verseNum} copiado!`);
    setHighlightedVerse(verseNum);
  };

  // Copiar capítulo inteiro
  const handleCopyChapter = () => {
    if (!chapterData) return;
    const currentBook = books.find((b) => b.id === selectedBookId);
    const versesText = chapterData.verses.map((v) => `${v.verse}. ${v.text}`).join('\n');
    const fullText = `${currentBook?.name} ${selectedChapter} (${selectedVersionId.toUpperCase()})\n\n${versesText}`;
    navigator.clipboard.writeText(fullText);
    showToast(`Capítulo ${currentBook?.name} ${selectedChapter} copiado!`);
  };

  // Pesquisa
  const handleExecuteSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const res = await bibliaApi.search(selectedVersionId, searchQuery.trim());
      setSearchResults(res.results || []);
      setSearchTotal(res.total || 0);
    } catch (err) {
      console.error('Erro na pesquisa:', err);
      showToast('Erro ao realizar a busca bíblica.', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (item: IBibleSearchResultItem) => {
    setSelectedBookId(item.bookId);
    setSelectedChapter(item.chapter);
    setHighlightedVerse(item.verse);
    setIsSearchMode(false);
  };

  const currentBook = books.find((b) => b.id === selectedBookId) || books[0];
  const currentVersion = versions.find((v) => v.id === selectedVersionId) || versions[0];

  const filteredBooks = books.filter((b) => {
    if (bookSearchFilter) {
      return (
        b.name.toLowerCase().includes(bookSearchFilter.toLowerCase()) ||
        b.abbrev.toLowerCase().includes(bookSearchFilter.toLowerCase())
      );
    }
    return b.testament === navTab;
  });

  return (
    <div className="bible-container" style={{ padding: '16px 12px 60px 12px', maxWidth: '860px', margin: '0 auto' }}>
      <div ref={topRef} />

      {/* Barra Superior de Controles */}
      <div
        className="bible-header-card"
        style={{
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          padding: '14px 18px',
          boxShadow: 'var(--shadow-sm)',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          {/* Botão de Escolha do Livro / Capítulo */}
          <button
            onClick={() => {
              setTempBookForChapters(currentBook);
              setIsNavModalOpen(true);
            }}
            className="btn"
            style={{
              background: 'var(--red-tint)',
              color: 'var(--red-primary)',
              border: '1px solid rgba(200, 29, 37, 0.2)',
              borderRadius: 'var(--radius-full)',
              padding: '8px 18px',
              fontWeight: 750,
              fontSize: '1.05rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
            title="Clique para escolher Livro e Capítulo"
          >
            <Book size={18} />
            <span>
              {currentBook?.name} {selectedChapter}
            </span>
          </button>

          {/* Seleção de Versão e Controles de Leitura */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* Seletor de Versão */}
            <select
              value={selectedVersionId}
              onChange={(e) => setSelectedVersionId(e.target.value)}
              style={{
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-card)',
                borderRadius: 'var(--radius-md)',
                padding: '7px 10px',
                fontSize: '0.85rem',
                fontWeight: 650,
                cursor: 'pointer',
              }}
              title="Selecione a tradução da Bíblia"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.abbrev} ({v.language.toUpperCase()}) — {v.name}
                </option>
              ))}
            </select>

            {/* Alternar Modo Pesquisa */}
            <button
              onClick={() => setIsSearchMode(!isSearchMode)}
              className="btn btn-secondary"
              style={{
                padding: '7px 12px',
                borderRadius: 'var(--radius-md)',
                background: isSearchMode ? 'var(--red-primary)' : 'var(--bg-surface)',
                color: isSearchMode ? '#FFF' : 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
              title="Pesquisar versículos"
            >
              <Search size={15} />
              <span className="hide-on-mobile">{isSearchMode ? 'Texto' : 'Buscar'}</span>
            </button>

            {/* Ajuste de Fonte (A- / A+) */}
            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
              <button
                onClick={() => changeFontSize(-1)}
                style={{
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: 'none',
                  padding: '6px 10px',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                }}
                title="Diminuir tamanho da fonte"
              >
                A-
              </button>
              <button
                onClick={() => changeFontSize(1)}
                style={{
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: 'none',
                  borderLeft: '1px solid var(--border-card)',
                  padding: '6px 10px',
                  cursor: 'pointer',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                }}
                title="Aumentar tamanho da fonte"
              >
                A+
              </button>
            </div>

            {/* Botão de Download Offline */}
            <button
              onClick={handleDownloadOffline}
              disabled={isDownloading || isOfflineDownloaded}
              className="btn"
              style={{
                padding: '7px 12px',
                borderRadius: 'var(--radius-md)',
                background: isOfflineDownloaded ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-surface)',
                color: isOfflineDownloaded ? '#059669' : 'var(--text-secondary)',
                border: isOfflineDownloaded ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-card)',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.8rem',
                fontWeight: 650,
                cursor: isOfflineDownloaded ? 'default' : 'pointer',
              }}
              title={isOfflineDownloaded ? 'Versão disponível 100% offline' : 'Baixar versão para usar sem internet'}
            >
              {isOfflineDownloaded ? (
                <>
                  <Check size={14} color="#059669" />
                  <span className="hide-on-mobile">Offline</span>
                </>
              ) : (
                <>
                  <Download size={14} />
                  <span className="hide-on-mobile">{isDownloading ? 'Baixando...' : 'Offline'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MODO PESQUISA */}
      {isSearchMode ? (
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            padding: '20px',
            boxShadow: 'var(--shadow-sm)',
            marginBottom: '20px',
          }}
        >
          <form onSubmit={handleExecuteSearch} style={{ display: 'flex', gap: 10, marginBottom: '16px' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Pesquisar na Bíblia (${selectedVersionId.toUpperCase()})... Ex: amor, paz, princípio`}
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-card)',
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '0.95rem',
              }}
              autoFocus
            />
            <button
              type="submit"
              disabled={isSearching}
              className="btn btn-primary"
              style={{
                background: 'var(--red-primary)',
                color: '#FFF',
                border: 'none',
                padding: '10px 20px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 650,
                cursor: 'pointer',
              }}
            >
              {isSearching ? 'Buscando...' : 'Buscar'}
            </button>
          </form>

          {searchTotal > 0 && (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Encontrados <strong>{searchTotal}</strong> versículos na versão {selectedVersionId.toUpperCase()}:
            </p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {searchResults.map((r, i) => (
              <div
                key={i}
                onClick={() => handleSelectSearchResult(r)}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--red-primary)', fontSize: '0.9rem', marginBottom: 4 }}>
                  {r.bookName} {r.chapter}:{r.verse}
                </div>
                <div style={{ fontSize: '0.92rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                  {r.text}
                </div>
              </div>
            ))}
            {searchResults.length === 0 && !isSearching && searchQuery && (
              <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)' }}>
                Nenhum versículo encontrado para "{searchQuery}".
              </div>
            )}
          </div>
        </div>
      ) : (
        /* MODO LEITURA */
        <div
          className="bible-reading-card"
          style={{
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            padding: '24px 22px 30px 22px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          {/* Título do Capítulo e Ações Rápidas */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid var(--border-subtle)',
              paddingBottom: 14,
              marginBottom: 20,
            }}
          >
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em',
                }}
              >
                {currentBook?.name} {selectedChapter}
              </h1>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {currentVersion?.name} • {chapterData?.verses?.length || 0} versículos
              </span>
            </div>

            <button
              onClick={handleCopyChapter}
              className="btn btn-secondary"
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
              title="Copiar capítulo completo"
            >
              <Copy size={14} />
              <span>Copiar</span>
            </button>
          </div>

          {/* Conteúdo dos Versículos */}
          {isLoadingChapter ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              Carregando texto sagrado...
            </div>
          ) : errorMsg ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--red-primary)' }}>
              <p>{errorMsg}</p>
              <button
                onClick={() => setSelectedChapter(1)}
                className="btn btn-primary"
                style={{ padding: '8px 16px', borderRadius: 'var(--radius-md)' }}
              >
                Voltar para Capítulo 1
              </button>
            </div>
          ) : (
            <div
              className="bible-verses-body"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: 1.85,
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-serif)',
              }}
            >
              {chapterData?.verses.map((v) => {
                const isHighlighted = highlightedVerse === v.verse;
                return (
                  <div
                    key={v.verse}
                    onClick={() => handleCopyVerse(v.verse, v.text)}
                    style={{
                      padding: '4px 6px',
                      borderRadius: 'var(--radius-sm)',
                      background: isHighlighted ? 'rgba(200, 29, 37, 0.12)' : 'transparent',
                      transition: 'background 0.2s',
                      cursor: 'pointer',
                      display: 'inline',
                      marginRight: 6,
                    }}
                    title={`Clique para copiar versículo ${v.verse}`}
                  >
                    <sup
                      style={{
                        color: 'var(--red-primary)',
                        fontWeight: 750,
                        fontSize: '0.72em',
                        marginRight: 4,
                        fontFamily: 'var(--font-sans)',
                        userSelect: 'none',
                      }}
                    >
                      {v.verse}
                    </sup>
                    <span>{v.text} </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Rodapé de Navegação Anterior / Próximo */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 36,
              paddingTop: 20,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button
              onClick={handlePrevChapter}
              disabled={!chapterData?.prevChapter}
              className="btn btn-secondary"
              style={{
                padding: '9px 18px',
                borderRadius: 'var(--radius-full)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.88rem',
                fontWeight: 650,
                visibility: chapterData?.prevChapter ? 'visible' : 'hidden',
              }}
            >
              <ChevronLeft size={18} />
              <span>Anterior</span>
            </button>

            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Cap. {selectedChapter} de {currentBook?.chaptersCount}
            </span>

            <button
              onClick={handleNextChapter}
              disabled={!chapterData?.nextChapter}
              className="btn btn-primary"
              style={{
                background: 'var(--red-primary)',
                color: '#FFF',
                padding: '9px 18px',
                borderRadius: 'var(--radius-full)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.88rem',
                fontWeight: 650,
                border: 'none',
                visibility: chapterData?.nextChapter ? 'visible' : 'hidden',
              }}
            >
              <span>Próximo</span>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE SELEÇÃO DE LIVRO E CAPÍTULO */}
      {isNavModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(3px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setIsNavModalOpen(false)}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: 'var(--radius-lg)',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: 'var(--shadow-lg)',
              border: '1px solid var(--border-subtle)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabeçalho do Modal */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {tempBookForChapters ? `Capítulos de ${tempBookForChapters.name}` : 'Escolher Livro da Bíblia'}
                </h2>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {tempBookForChapters ? 'Selecione o número do capítulo' : 'Selecione o livro para ler'}
                </span>
              </div>

              {tempBookForChapters && (
                <button
                  onClick={() => setTempBookForChapters(null)}
                  className="btn btn-secondary"
                  style={{ padding: '5px 12px', fontSize: '0.78rem', borderRadius: 'var(--radius-full)' }}
                >
                  <ChevronLeft size={14} /> Trocar Livro
                </button>
              )}
            </div>

            {/* Conteúdo: Seletor de Livros ou Seletor de Capítulos */}
            {!tempBookForChapters ? (
              <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
                {/* Abas e Busca */}
                <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', padding: 3, border: '1px solid var(--border-card)' }}>
                    <button
                      onClick={() => { setNavTab('VT'); setBookSearchFilter(''); }}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 'var(--radius-sm)',
                        border: 'none',
                        background: navTab === 'VT' && !bookSearchFilter ? 'var(--red-primary)' : 'transparent',
                        color: navTab === 'VT' && !bookSearchFilter ? '#FFF' : 'var(--text-secondary)',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      Antigo Testamento (39)
                    </button>
                    <button
                      onClick={() => { setNavTab('NT'); setBookSearchFilter(''); }}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 'var(--radius-sm)',
                        border: 'none',
                        background: navTab === 'NT' && !bookSearchFilter ? 'var(--red-primary)' : 'transparent',
                        color: navTab === 'NT' && !bookSearchFilter ? '#FFF' : 'var(--text-secondary)',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      Novo Testamento (27)
                    </button>
                  </div>

                  <input
                    type="text"
                    value={bookSearchFilter}
                    onChange={(e) => setBookSearchFilter(e.target.value)}
                    placeholder="Filtrar livro..."
                    style={{
                      flex: 1,
                      minWidth: '150px',
                      padding: '6px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-card)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                    }}
                  />
                </div>

                {/* Grade de Livros */}
                <div
                  style={{
                    padding: '16px',
                    overflowY: 'auto',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                    gap: 8,
                  }}
                >
                  {filteredBooks.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => handleSelectBook(b)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        border: b.id === selectedBookId ? '2px solid var(--red-primary)' : '1px solid var(--border-card)',
                        background: b.id === selectedBookId ? 'var(--red-tint)' : 'var(--bg-surface)',
                        color: b.id === selectedBookId ? 'var(--red-primary)' : 'var(--text-primary)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontWeight: 650,
                        fontSize: '0.86rem',
                        display: 'flex',
                        flexDirection: 'column',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span>{b.name}</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        {b.chaptersCount} cap.
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Grade de Capítulos do Livro Escolhido */
              <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(52px, 1fr))',
                    gap: 8,
                  }}
                >
                  {Array.from({ length: tempBookForChapters.chaptersCount }, (_, i) => i + 1).map((num) => {
                    const isCurrent =
                      tempBookForChapters.id === selectedBookId && num === selectedChapter;
                    return (
                      <button
                        key={num}
                        onClick={() => handleSelectChapterNumber(num)}
                        style={{
                          height: '46px',
                          borderRadius: 'var(--radius-md)',
                          border: isCurrent ? '2px solid var(--red-primary)' : '1px solid var(--border-card)',
                          background: isCurrent ? 'var(--red-primary)' : 'var(--bg-surface)',
                          color: isCurrent ? '#FFF' : 'var(--text-primary)',
                          fontWeight: 750,
                          fontSize: '1rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default BiblePage;
