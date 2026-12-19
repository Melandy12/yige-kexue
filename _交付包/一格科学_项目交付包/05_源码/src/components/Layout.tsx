import { NavLink, Outlet } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { Toaster } from 'sonner';
import { cn } from '@/lib/utils';

const NAV = [
  { path: '/', label: '课程' },
  { path: '/lesson', label: '这一课' },
  { path: '/wall', label: '作品墙' },
  { path: '/teacher', label: '教师端' },
];

const GRID_STYLE = {
  backgroundImage:
    'linear-gradient(to right, color-mix(in oklab, var(--border) 55%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--border) 55%, transparent) 1px, transparent 1px)',
  backgroundSize: '28px 28px',
};

export function Layout() {
  return (
    <div className="min-h-screen bg-background text-foreground" style={GRID_STYLE}>
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/88 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5">
          <NavLink to="/" end className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Leaf className="size-5" strokeWidth={2.2} />
            </span>
            <span className="leading-tight">
              <span className="block text-[19.5px] font-semibold tracking-tight">一格科学</span>
              <span className="block text-[12.5px] text-muted-foreground">一格科学 · 小学科学</span>
            </span>
          </NavLink>

          <nav className="ml-auto flex items-center gap-1 overflow-x-auto">
            {NAV.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  cn(
                    'shrink-0 rounded-full px-3.5 py-1.5 text-[15.5px] transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-border/70 py-8">
        <div className="mx-auto max-w-6xl px-5 text-[13.5px] leading-relaxed text-muted-foreground">
          <p>内容按 2026 教科版小学科学教材章节编排；页面里的光路、能量曲线都是按公式实时算出来的示意，不是测量数据。</p>
          <p className="mt-1">当前为演示版本，学习记录与点赞存在这台电脑的浏览器里，换设备不会同步。</p>
        </div>
      </footer>

      <Toaster position="top-center" />
    </div>
  );
}
