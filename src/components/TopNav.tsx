import { Check, ChevronDown, Palette, Sprout, User, UserCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BACKGROUND_SCENES, DARK_THEMES } from '../data/themes';
import type { ActiveTab, BackgroundSceneId, DarkThemePreset, SafeUser, ThemeMode } from '../types';

interface TopNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  user: SafeUser | null;
  theme: ThemeMode;
  darkTheme: DarkThemePreset;
  backgroundScene: BackgroundSceneId;
  activeSceneName: string | null;
  onSelectLight: () => void;
  onSelectDarkTheme: (preset: DarkThemePreset) => void;
  onSelectBackgroundScene: (sceneId: BackgroundSceneId) => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'oral', label: '口算练习' },
  { id: 'olympiad', label: '奥数思维' },
  { id: 'mistakes', label: '错题本' },
  { id: 'profile', label: '档案与记录' },
];

export function TopNav({
  activeTab,
  onSelectTab,
  user,
  theme,
  darkTheme,
  backgroundScene,
  activeSceneName,
  onSelectLight,
  onSelectDarkTheme,
  onSelectBackgroundScene,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const activeDarkOption = DARK_THEMES.find((t) => t.id === darkTheme) ?? DARK_THEMES[0];

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const triggerLabel = activeSceneName
    ? activeSceneName
    : theme === 'dark'
      ? activeDarkOption.name
      : '纯色浅色';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--tw-border)] bg-[var(--tw-bg-glass)] backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 sm:gap-8 px-4 sm:px-6 lg:px-8 h-14">
        <button
          type="button"
          onClick={() => onSelectTab('oral')}
          className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-bold tracking-tight text-[var(--tw-text)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tw-accent)] rounded-lg py-1"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]"
          >
            <Sprout className="h-4 w-4" />
          </span>
          <span>小芽数学</span>
        </button>

        <nav
          aria-label="主导航"
          className="flex items-center gap-1 rounded-xl border border-[var(--tw-border)] bg-[var(--tw-elevated)] p-1 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`rounded-lg px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tw-accent)] ${
                  isActive
                    ? 'bg-[var(--tw-surface)] text-[var(--tw-accent-text)] shadow-xs ring-1 ring-[var(--tw-border)]'
                    : 'text-[var(--tw-text-muted)] hover:bg-[var(--tw-hover)] hover:text-[var(--tw-text)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            title={
              user
                ? `${user.displayName}（@${user.username}），已连接服务端数据库`
                : '当前为访客体验模式，点击登录学生账号以同步服务端记录'
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tw-accent)] ${
              user
                ? 'border-[var(--tw-accent)]/35 bg-[var(--tw-accent-soft)]/70 text-[var(--tw-accent-text)] hover:bg-[var(--tw-accent-soft)]'
                : 'border-[var(--tw-border)] bg-[var(--tw-surface)] text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
            }`}
          >
            {user ? (
              <>
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="max-w-[84px] truncate">{user.displayName}</span>
              </>
            ) : (
              <>
                <User className="h-3.5 w-3.5 text-[var(--tw-text-muted)] shrink-0" />
                <span className="hidden md:inline">访客模式 · 登录</span>
                <span className="md:hidden">登录</span>
              </>
            )}
          </button>

          <div ref={menuRef} className="relative flex items-center shrink-0">
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--tw-border)] bg-[var(--tw-surface)] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tw-accent)]"
            >
              <Palette className="h-3.5 w-3.5 text-[var(--tw-accent-text)] shrink-0" />
              <span className="hidden sm:inline">{triggerLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--tw-text-muted)] shrink-0" />
            </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl border border-[var(--tw-border)] bg-[var(--tw-surface)] p-3.5 shadow-xl space-y-3 z-50"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold text-[var(--tw-text-muted)]">
                    绘本水彩场景
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectBackgroundScene('auto')}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        backgroundScene === 'auto'
                          ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                          : 'text-[var(--tw-text-muted)] hover:bg-[var(--tw-hover)]'
                      }`}
                    >
                      跟随明暗
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectBackgroundScene('pure')}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        backgroundScene === 'pure'
                          ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                          : 'text-[var(--tw-text-muted)] hover:bg-[var(--tw-hover)]'
                      }`}
                    >
                      纯色简约
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {BACKGROUND_SCENES.map((scene) => {
                    const isActive = backgroundScene === scene.id;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => onSelectBackgroundScene(scene.id)}
                        className={`group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                          isActive
                            ? 'border-[var(--tw-accent)] ring-2 ring-[var(--tw-accent)]/30'
                            : 'border-[var(--tw-border)] hover:border-[var(--tw-accent)]/60'
                        }`}
                      >
                        <div
                          className="relative h-16 w-full"
                          style={{ background: scene.fallbackGradient }}
                        >
                          <img
                            src={scene.imageUrl}
                            alt={scene.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                          <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-white truncate">
                              {scene.name}
                            </span>
                            {isActive && (
                              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white/90 text-slate-900 shrink-0">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[var(--tw-border-subtle)] pt-2.5 space-y-1">
                <div className="px-1 pb-1 text-[11px] font-semibold text-[var(--tw-text-muted)]">
                  卡片与文字配色
                </div>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={theme === 'light'}
                  onClick={onSelectLight}
                  className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                    theme === 'light'
                      ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                      : 'text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-[#F6F7F4] p-1"
                    >
                      <span className="h-2.5 w-2.5 rounded-xs bg-white border border-slate-200" />
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#1B7F6E]" />
                    </span>
                    <span className="text-xs font-medium">纸感浅色（日光护眼）</span>
                  </div>
                  {theme === 'light' && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>

                <div className="grid grid-cols-1 gap-0.5">
                  {DARK_THEMES.map((preset) => {
                    const isSelected = theme === 'dark' && darkTheme === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isSelected}
                        onClick={() => onSelectDarkTheme(preset.id)}
                        className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--tw-accent-soft)] text-[var(--tw-accent-text)]'
                            : 'text-[var(--tw-text-secondary)] hover:bg-[var(--tw-hover)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className="inline-flex items-center gap-0.5 rounded-md border border-white/15 p-1 shrink-0"
                            style={{ backgroundColor: preset.swatches[0] }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-xs"
                              style={{ backgroundColor: preset.swatches[1] }}
                            />
                            <span
                              className="h-2.5 w-2.5 rounded-xs"
                              style={{ backgroundColor: preset.swatches[2] }}
                            />
                          </span>
                          <span className="text-xs font-medium truncate">{preset.name}</span>
                        </div>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    </header>
  );
}
