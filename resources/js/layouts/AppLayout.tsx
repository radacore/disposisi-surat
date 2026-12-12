import { Link, router, usePage } from '@inertiajs/react';
import { Bell, FileText, LayoutDashboard, LogOut, Menu, Users, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { formatDateTimeID, type SharedPageProps } from '../types/app';

interface AppLayoutProps {
    heroEyebrow?: string;
    heroTitle: string;
    heroActions?: ReactNode;
    overlapHeader?: boolean;
    children: ReactNode;
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'DR';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function AppLayout({
    heroEyebrow,
    heroTitle,
    heroActions,
    overlapHeader = true,
    children,
}: AppLayoutProps) {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth?.user ?? null;
    const headerNotifs = page.props.headerNotifications;
    const unreadCount = headerNotifs?.unread_count ?? 0;
    const recent = Array.isArray(headerNotifs?.recent) ? headerNotifs.recent : [];
    const flash = (page.flash ?? {}) as Record<string, unknown>;
    const successMsg = typeof flash.success === 'string' ? flash.success : null;
    const errorMsg = typeof flash.error === 'string' ? flash.error : null;

    const [notifOpen, setNotifOpen] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const notifRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
                setNotifOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const currentUrl = page.url;
    const isActive = (prefix: string) =>
        currentUrl === prefix ||
        currentUrl.startsWith(prefix + '/') ||
        currentUrl.startsWith(prefix + '?');

    const navItems = [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, show: true },
        { label: 'Risalah Rapat', href: '/risalah', icon: FileText, show: true },
        { label: 'Pengguna', href: '/users', icon: Users, show: user?.role === 'admin' },
    ].filter((item) => item.show);

    function handleLogout() {
        router.post('/logout');
    }

    function handleOpenNotif(id: number) {
        setNotifOpen(false);
        router.post(`/notifikasi/${id}/baca`);
    }

    function handleMarkAllRead() {
        router.post('/notifikasi/baca-semua', {}, { preserveScroll: true });
    }

    return (
        <div className="flex min-h-screen flex-col bg-[#F5F6F1] text-[#112420]">
            {/* Deep Forest Teal Header + Hero Band (Identical to Reference) */}
            <div className="bg-gradient-to-br from-[#0E4D45] via-[#0F534A] to-[#0B3F39] text-white">
                {/* Top Navigation Bar */}
                <header className="border-b border-white/10">
                    <div className="mx-auto flex h-[74px] max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8">
                        {/* Brand Mark matching TalentaSync dual-parallelogram icon */}
                        <Link href="/dashboard" className="flex items-center gap-2.5">
                            <svg
                                width="28"
                                height="28"
                                viewBox="0 0 28 28"
                                fill="none"
                                aria-hidden="true"
                                className="shrink-0"
                            >
                                <path d="M4 17.5L10.5 6H17L10.5 17.5H4Z" fill="#B5DFD7" />
                                <path d="M11 22L17.5 10.5H24L17.5 22H11Z" fill="#FFFFFF" />
                            </svg>
                            <span className="text-[17px] font-semibold tracking-tight text-white">
                                RisalahSync
                            </span>
                        </Link>

                        {/* Center Nav Links with Frosted Pill Active State */}
                        <nav className="hidden items-center gap-1.5 md:flex" aria-label="Navigasi utama">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-all ${
                                            active
                                                ? 'bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                                                : 'text-white/70 hover:bg-white/8 hover:text-white'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4 opacity-90" />
                                        <span>{item.label}</span>
                                        {item.href === '/notifikasi' && unreadCount > 0 && (
                                            <span className="rounded-full bg-[#F6D87A] px-1.5 py-0.5 text-[10px] font-bold text-[#112420] tabular-nums">
                                                {unreadCount}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </nav>

                        {/* Right Controls: Circular Icon Buttons + User Profile Pill */}
                        <div className="flex items-center gap-2.5">
                            {/* Notification Bell Circle */}
                            <div className="relative" ref={notifRef}>
                                <button
                                    type="button"
                                    onClick={() => setNotifOpen((v) => !v)}
                                    aria-label="Notifikasi internal"
                                    className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/10 text-white transition-colors hover:bg-white/18"
                                >
                                    <Bell className="h-[18px] w-[18px]" />
                                    {unreadCount > 0 && (
                                        <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F6D87A] px-1 text-[10px] font-bold text-[#112420] tabular-nums">
                                            {unreadCount > 99 ? '99+' : unreadCount}
                                        </span>
                                    )}
                                </button>

                                {notifOpen && (
                                    <div className="animate-dropdown absolute right-0 z-50 mt-2.5 w-80 overflow-hidden rounded-[20px] border border-[#E7ECE9] bg-white text-[#112420] shadow-xl sm:w-96">
                                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                                            <span className="text-sm font-semibold text-[#112420]">
                                                Notifikasi Internal
                                            </span>
                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleMarkAllRead}
                                                    className="text-xs font-semibold text-[#0E4D45] hover:underline"
                                                >
                                                    Tandai semua dibaca
                                                </button>
                                            )}
                                        </div>
                                        <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                                            {recent.length === 0 ? (
                                                <div className="px-5 py-8 text-center text-xs text-slate-500">
                                                    Belum ada notifikasi internal untuk akun Anda.
                                                </div>
                                            ) : (
                                                recent.map((n) => (
                                                    <button
                                                        key={n.id}
                                                        type="button"
                                                        onClick={() => handleOpenNotif(n.id)}
                                                        className={`block w-full px-5 py-3.5 text-left transition-colors hover:bg-[#F5F6F1] ${
                                                            !n.is_dibaca ? 'bg-[#ECF2F0]/60' : ''
                                                        }`}
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className="text-xs font-semibold text-[#112420] line-clamp-1">
                                                                {n.risalah_judul}
                                                            </p>
                                                            {!n.is_dibaca && (
                                                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0E4D45]" />
                                                            )}
                                                        </div>
                                                        <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                                                            {n.pesan}
                                                        </p>
                                                        <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                                                            {formatDateTimeID(n.tgl_kirim)}
                                                        </p>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                        <div className="border-t border-slate-100 px-5 py-3 text-center">
                                            <Link
                                                href="/notifikasi"
                                                onClick={() => setNotifOpen(false)}
                                                className="text-xs font-semibold text-[#0E4D45] hover:underline"
                                            >
                                                Lihat semua notifikasi
                                            </Link>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Logout Circle */}
                            <button
                                type="button"
                                onClick={handleLogout}
                                title="Keluar"
                                aria-label="Keluar dari akun"
                                className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/10 text-white transition-colors hover:bg-white/18 sm:flex"
                            >
                                <LogOut className="h-[17px] w-[17px]" />
                            </button>

                            {/* User Avatar + Name + Role */}
                            {user && (
                                <div className="hidden items-center gap-2.5 pl-1 sm:flex">
                                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9EBE6] text-xs font-bold text-[#0E4D45] ring-2 ring-white/20">
                                        {getInitials(user.nama_lengkap)}
                                        <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full bg-[#38D399] ring-2 ring-[#0E4D45]" />
                                    </div>
                                    <div className="max-w-[165px] leading-tight">
                                        <div className="truncate text-[13px] font-semibold text-white">
                                            {user.nama_lengkap}
                                        </div>
                                        <div className="truncate text-[11px] text-white/65">
                                            {user.role_label}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Mobile Menu Toggle */}
                            <button
                                type="button"
                                onClick={() => setMobileOpen((v) => !v)}
                                aria-label="Buka menu navigasi"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white md:hidden"
                            >
                                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Mobile Navigation Drawer */}
                    {mobileOpen && (
                        <div className="border-t border-white/10 bg-[#0B3E38] px-5 py-4 md:hidden">
                            <div className="space-y-1.5">
                                {navItems.map((item) => {
                                    const Icon = item.icon;
                                    const active = isActive(item.href);
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() => setMobileOpen(false)}
                                            className={`flex items-center justify-between rounded-full px-4 py-2.5 text-sm font-medium ${
                                                active ? 'bg-white/15 text-white' : 'text-white/75'
                                            }`}
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <Icon className="h-4 w-4" />
                                                {item.label}
                                            </span>
                                            {item.href === '/notifikasi' && unreadCount > 0 && (
                                                <span className="rounded-full bg-[#F6D87A] px-2 py-0.5 text-xs font-bold text-[#112420]">
                                                    {unreadCount}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                            {user && (
                                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                                    <div>
                                        <div className="text-xs font-semibold text-white">
                                            {user.nama_lengkap}
                                        </div>
                                        <div className="text-[11px] text-white/65">{user.role_label}</div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-medium text-white"
                                    >
                                        <LogOut className="h-3.5 w-3.5" />
                                        Keluar
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </header>

                {/* Hero Greeting / Title Band */}
                <div
                    key={`hero-${currentUrl}`}
                    className={`animate-hero mx-auto max-w-[1320px] px-5 pt-7 sm:px-8 ${
                        overlapHeader ? 'pb-24' : 'pb-9'
                    }`}
                >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            {heroEyebrow && (
                                <p className="text-[13px] font-normal text-white/70">{heroEyebrow}</p>
                            )}
                            <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-white sm:text-[32px]">
                                {heroTitle}
                            </h1>
                        </div>
                        {heroActions && (
                            <div className="flex flex-wrap items-center gap-2.5">{heroActions}</div>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content Canvas overlapping the Dark Teal Band */}
            <main
                key={`main-${currentUrl}`}
                className={`animate-page mx-auto w-full max-w-[1320px] flex-1 px-5 pb-10 sm:px-8 ${
                    overlapHeader ? '-mt-16' : 'pt-6'
                }`}
            >
                {successMsg && (
                    <div
                        role="status"
                        className="mb-4 rounded-2xl border border-emerald-200 bg-white px-5 py-3.5 text-sm font-medium text-[#0E4D45] shadow-sm"
                    >
                        {successMsg}
                    </div>
                )}

                {errorMsg && (
                    <div
                        role="alert"
                        className="mb-4 rounded-2xl border border-red-200 bg-white px-5 py-3.5 text-sm font-medium text-red-700 shadow-sm"
                    >
                        {errorMsg}
                    </div>
                )}

                {children}
            </main>

            <footer className="border-t border-[#E7ECE9] bg-white/70 py-4">
                <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-1 px-5 text-xs text-slate-500 sm:flex-row sm:px-8">
                    <span>RisalahSync · Sistem Digitalisasi Distribusi Risalah Rapat</span>
                    <span>Sekretariat DPRD Provinsi Sulawesi Selatan</span>
                </div>
            </footer>
        </div>
    );
}
