import { Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Bell,
    BookOpenCheck,
    Calendar,
    CheckCircle2,
    Clock,
    FileCheck2,
    FilePlus2,
    FileSearch,
    FileText,
    MoreHorizontal,
    RotateCcw,
    UserPlus,
} from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '../components/StatusBadge';
import { AppLayout } from '../layouts/AppLayout';
import { formatDateID, formatDateTimeID, type SharedPageProps } from '../types/app';

interface SummaryItem {
    id: number;
    judul: string;
    tanggal_rapat: string;
    status: string;
    tgl_upload: string;
    updated_at: string;
    uploader_nama: string;
    is_dibaca: boolean | null;
}

interface StatusCount {
    status: string;
    total: number;
}

interface RecentTracking {
    id: number;
    risalah_id: number;
    risalah_judul: string;
    status: string;
    actor_nama: string;
    tgl_update: string;
}

interface Props {
    stats: {
        total_risalah: number;
        pending: number;
        revisi: number;
        selesai: number;
        total_users: number;
        unread_notif: number;
        total_distribusi: number;
        total_dibaca: number;
    };
    actionQueue: SummaryItem[];
    recentRisalah: SummaryItem[];
    statusBreakdown: StatusCount[];
    recentTrackings: RecentTracking[];
}

const TEAL_SHADES = ['#0E4D45', '#276A61', '#4A8980', '#73ABA3', '#9EC7C1', '#C8E0DC', '#E1EEEC'];

function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'DR';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function Dashboard({
    stats,
    actionQueue,
    recentRisalah,
    statusBreakdown,
    recentTrackings,
}: Props) {
    const { auth } = usePage<SharedPageProps>().props;
    const user = auth.user;
    const role = user?.role ?? '';
    const isPenerima = role === 'penerima';

    const [queuePage, setQueuePage] = useState(0);
    const [recentPage, setRecentPage] = useState(0);
    const pageSize = 4;

    const queueItems = role === 'admin' ? recentRisalah : actionQueue;
    const queueMaxPage = Math.max(0, Math.ceil(queueItems.length / pageSize) - 1);
    const visibleQueue = queueItems.slice(queuePage * pageSize, (queuePage + 1) * pageSize);

    const recentMaxPage = Math.max(0, Math.ceil(recentRisalah.length / pageSize) - 1);
    const visibleRecent = recentRisalah.slice(recentPage * pageSize, (recentPage + 1) * pageSize);

    const allStatusOrder = isPenerima
        ? ['Dibaca', 'Terkirim']
        : [
              'Draft Dikirim',
              'Review Fasilitasi',
              'Review Persidangan',
              'Menunggu Persetujuan Sekwan',
              'Terkirim',
              'Dibaca',
              'Revisi',
          ];

    const statusCountMap = new Map(statusBreakdown.map((s) => [s.status, s.total]));
    const statusRows = allStatusOrder.map((st, idx) => ({
        status: st,
        total: statusCountMap.get(st) ?? 0,
        color: TEAL_SHADES[idx % TEAL_SHADES.length],
    }));
    const totalForBar = statusRows.reduce((acc, r) => acc + r.total, 0);

    const readRate =
        stats.total_distribusi > 0
            ? Math.round((stats.total_dibaca / stats.total_distribusi) * 10000) / 100
            : 0;
    const inVerificationCount = Math.max(0, stats.total_risalah - stats.selesai - stats.revisi);

    const primaryAction =
        role === 'notulis'
            ? { label: 'Unggah Draf Baru', href: '/risalah/create', icon: FilePlus2 }
            : role === 'admin'
              ? { label: 'Tambah Pengguna', href: '/users/create', icon: UserPlus }
              : { label: 'Lihat Semua Risalah', href: '/risalah', icon: FileText };

    const PrimaryActionIcon = primaryAction.icon;

    return (
        <AppLayout
            heroEyebrow="Selamat Datang,"
            heroTitle={user?.nama_lengkap ?? 'Pengguna'}
            heroActions={
                <>
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-medium text-white">
                        <Calendar className="h-3.5 w-3.5 text-white/80" />
                        <span>Periode 2026</span>
                    </div>
                    <Link
                        href={primaryAction.href}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0E4D45] shadow-sm transition-colors hover:bg-[#ECF2F0]"
                    >
                        <PrimaryActionIcon className="h-3.5 w-3.5" />
                        <span>{primaryAction.label}</span>
                    </Link>
                </>
            }
        >
            {/* Row 1: 5 Floating KPI + Quick Action Cards (Overlapping Hero Band) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {/* KPI 1 */}
                <Link
                    href="/risalah"
                    className="card-surface animate-card stagger-1 group flex flex-col justify-between p-5 transition-transform hover:-translate-y-0.5"
                >
                    <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF2F0] text-[#0E4D45]">
                            <FileText className="h-[18px] w-[18px]" />
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 transition-colors group-hover:border-[#0E4D45] group-hover:text-[#0E4D45]">
                            <ArrowUpRight className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-4">
                        <div className="flex items-center gap-2">
                            <span className="text-[28px] leading-none font-bold tracking-tight text-[#112420] tabular-nums">
                                {stats.total_risalah}
                            </span>
                            <span className="rounded-full bg-[#0E4D45] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                Aktif
                            </span>
                        </div>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                            {isPenerima ? 'Total Risalah Diterima' : 'Total Risalah Rapat'}
                        </p>
                    </div>
                </Link>

                {/* KPI 2 */}
                <Link
                    href="/risalah"
                    className="card-surface animate-card stagger-2 group flex flex-col justify-between p-5 transition-transform hover:-translate-y-0.5"
                >
                    <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF2F0] text-[#0E4D45]">
                            <Clock className="h-[18px] w-[18px]" />
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 transition-colors group-hover:border-[#0E4D45] group-hover:text-[#0E4D45]">
                            <ArrowUpRight className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-4">
                        <div className="flex items-center gap-2">
                            <span className="text-[28px] leading-none font-bold tracking-tight text-[#112420] tabular-nums">
                                {role === 'admin' ? stats.total_users : stats.pending}
                            </span>
                            <span className="rounded-full bg-[#0E4D45] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                {role === 'admin' ? '6 Role' : 'Antrean'}
                            </span>
                        </div>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                            {isPenerima
                                ? 'Belum Dibaca'
                                : role === 'admin'
                                  ? 'Total Akun Pengguna'
                                  : 'Perlu Tindak Lanjut'}
                        </p>
                    </div>
                </Link>

                {/* KPI 3 */}
                <Link
                    href="/risalah?status=Terkirim"
                    className="card-surface animate-card stagger-3 group flex flex-col justify-between p-5 transition-transform hover:-translate-y-0.5"
                >
                    <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF2F0] text-[#0E4D45]">
                            <FileCheck2 className="h-[18px] w-[18px]" />
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 transition-colors group-hover:border-[#0E4D45] group-hover:text-[#0E4D45]">
                            <ArrowUpRight className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-4">
                        <div className="flex items-center gap-2">
                            <span className="text-[28px] leading-none font-bold tracking-tight text-[#112420] tabular-nums">
                                {stats.selesai}
                            </span>
                            <span className="rounded-full bg-[#ECF2F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0E4D45]">
                                Final
                            </span>
                        </div>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                            {isPenerima ? 'Sudah Dibaca' : 'Risalah Terdistribusi'}
                        </p>
                    </div>
                </Link>

                {/* KPI 4 */}
                <Link
                    href={isPenerima ? '/notifikasi' : '/risalah?status=Revisi'}
                    className="card-surface animate-card stagger-4 group flex flex-col justify-between p-5 transition-transform hover:-translate-y-0.5"
                >
                    <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF2F0] text-[#0E4D45]">
                            {isPenerima ? (
                                <Bell className="h-[18px] w-[18px]" />
                            ) : (
                                <RotateCcw className="h-[18px] w-[18px]" />
                            )}
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 transition-colors group-hover:border-[#0E4D45] group-hover:text-[#0E4D45]">
                            <ArrowUpRight className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-4">
                        <div className="flex items-center gap-2">
                            <span className="text-[28px] leading-none font-bold tracking-tight text-[#112420] tabular-nums">
                                {isPenerima ? stats.unread_notif : stats.revisi}
                            </span>
                            <span className="rounded-full bg-[#F6D87A] px-2.5 py-0.5 text-[11px] font-semibold text-[#3B2E06]">
                                {isPenerima ? 'Baru' : 'Revisi'}
                            </span>
                        </div>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                            {isPenerima ? 'Notifikasi Belum Dibaca' : 'Dokumen Perlu Revisi'}
                        </p>
                    </div>
                </Link>

                {/* Card 5: Informative KPI Card (Dalam Verifikasi / Progres Baca) */}
                <Link
                    href={isPenerima ? '/risalah?status=Dibaca' : '/risalah'}
                    className="card-surface animate-card stagger-5 group flex flex-col justify-between p-5 transition-transform hover:-translate-y-0.5"
                >
                    <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF2F0] text-[#0E4D45]">
                            {isPenerima ? (
                                <BookOpenCheck className="h-[18px] w-[18px]" />
                            ) : (
                                <FileSearch className="h-[18px] w-[18px]" />
                            )}
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 transition-colors group-hover:border-[#0E4D45] group-hover:text-[#0E4D45]">
                            <ArrowUpRight className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-4">
                        <div className="flex items-center gap-2">
                            <span className="text-[28px] leading-none font-bold tracking-tight text-[#112420] tabular-nums">
                                {isPenerima ? `${Math.round(readRate)}%` : inVerificationCount}
                            </span>
                            <span className="rounded-full bg-[#ECF2F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0E4D45] tabular-nums">
                                {isPenerima
                                    ? `${stats.total_dibaca}/${stats.total_distribusi}`
                                    : 'Berjalan'}
                            </span>
                        </div>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                            {isPenerima ? 'Progres Baca Anda' : 'Sedang Diverifikasi'}
                        </p>
                    </div>
                </Link>
            </div>

            {/* Row 2: 3-Column Bento Grid (Active Queue | Recent Risalah | Status Breakdown) */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Col 1: Antrean Tindakan (Matching "Active Jobs") */}
                <section className="card-surface animate-card stagger-3 flex flex-col p-5 lg:col-span-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold text-[#112420]">
                            {role === 'admin' ? 'Risalah Aktif' : 'Perlu Tindakan'}
                        </h2>
                        <Link
                            href="/risalah"
                            aria-label="Buka semua risalah"
                            className="text-slate-400 hover:text-[#0E4D45]"
                        >
                            <ArrowUpRight className="h-4 w-4" />
                        </Link>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-2xl font-bold text-[#112420] tabular-nums">
                                {queueItems.length}
                            </span>
                            <span className="text-xs font-medium text-slate-500">Dokumen</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={queuePage === 0}
                                onClick={() => setQueuePage((p) => Math.max(0, p - 1))}
                                aria-label="Halaman sebelumnya"
                                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 hover:border-[#0E4D45] hover:text-[#0E4D45] disabled:opacity-35"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                disabled={queuePage >= queueMaxPage}
                                onClick={() => setQueuePage((p) => Math.min(queueMaxPage, p + 1))}
                                aria-label="Halaman berikutnya"
                                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 hover:border-[#0E4D45] hover:text-[#0E4D45] disabled:opacity-35"
                            >
                                <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="mt-4 flex-1 space-y-2.5">
                        {visibleQueue.length === 0 ? (
                            <div className="rounded-2xl bg-[#F5F6F1] px-4 py-8 text-center text-xs text-slate-500">
                                Tidak ada dokumen yang menunggu tindakan Anda saat ini.
                            </div>
                        ) : (
                            visibleQueue.map((item) => (
                                <Link
                                    key={item.id}
                                    href={`/risalah/${item.id}`}
                                    className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-[#F5F6F1]"
                                >
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECF2F0] text-[#0E4D45]">
                                        <FileText className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[13px] font-semibold text-[#112420]">
                                            {item.judul}
                                        </p>
                                        <p className="truncate text-[11px] text-slate-500">
                                            {item.status} · {formatDateID(item.tanggal_rapat)}
                                        </p>
                                    </div>
                                </Link>
                            ))
                        )}
                    </div>
                </section>

                {/* Col 2: Risalah Terbaru (Matching "Upcoming Interviews") */}
                <section className="card-surface animate-card stagger-4 flex flex-col p-5 lg:col-span-5">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold text-[#112420]">
                            Risalah Rapat Terbaru
                        </h2>
                        <Link
                            href="/risalah"
                            aria-label="Lihat semua risalah"
                            className="text-slate-400 hover:text-[#0E4D45]"
                        >
                            <MoreHorizontal className="h-4 w-4" />
                        </Link>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-2xl font-bold text-[#112420] tabular-nums">
                                {recentRisalah.length}
                            </span>
                            <span className="text-xs font-medium text-slate-500">Risalah</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={recentPage === 0}
                                onClick={() => setRecentPage((p) => Math.max(0, p - 1))}
                                aria-label="Halaman sebelumnya"
                                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 hover:border-[#0E4D45] hover:text-[#0E4D45] disabled:opacity-35"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                disabled={recentPage >= recentMaxPage}
                                onClick={() => setRecentPage((p) => Math.min(recentMaxPage, p + 1))}
                                aria-label="Halaman berikutnya"
                                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E7ECE9] text-slate-500 hover:border-[#0E4D45] hover:text-[#0E4D45] disabled:opacity-35"
                            >
                                <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="mt-4 flex-1 space-y-2.5">
                        {visibleRecent.length === 0 ? (
                            <div className="rounded-2xl bg-[#F5F6F1] px-4 py-8 text-center text-xs text-slate-500">
                                Belum ada risalah rapat yang tercatat di sistem.
                            </div>
                        ) : (
                            visibleRecent.map((item) => (
                                <Link
                                    key={item.id}
                                    href={`/risalah/${item.id}`}
                                    className="flex items-center justify-between gap-3 rounded-2xl p-2 transition-colors hover:bg-[#F5F6F1]"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0E4D45]/10 text-xs font-bold text-[#0E4D45]">
                                            {initials(item.uploader_nama)}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-[13px] font-semibold text-[#112420]">
                                                {item.judul}
                                            </p>
                                            <p className="truncate text-[11px] text-slate-500">
                                                {item.uploader_nama} · {item.status}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-[#ECF2F0] px-3 py-1.5 text-[11px] font-medium text-[#0E4D45] tabular-nums">
                                        {formatDateID(item.tanggal_rapat)}
                                    </span>
                                </Link>
                            ))
                        )}
                    </div>
                </section>

                {/* Col 3: Status Distribusi Risalah (Matching "Employment Status" with Segmented Teal Bar) */}
                <section className="card-surface animate-card stagger-5 flex flex-col p-5 lg:col-span-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold text-[#112420]">
                            Status Distribusi Risalah
                        </h2>
                        <Link href="/risalah" className="text-slate-400 hover:text-[#0E4D45]">
                            <MoreHorizontal className="h-4 w-4" />
                        </Link>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between">
                        <span className="text-xs font-medium text-slate-500">Total Dokumen</span>
                        <span className="text-xl font-bold text-[#112420] tabular-nums">
                            {stats.total_risalah}
                        </span>
                    </div>

                    {/* Horizontal Segmented Monochrome-Teal Progress Bar */}
                    <div className="mt-3 flex h-6 w-full gap-1 overflow-hidden rounded-lg bg-[#ECF2F0] p-0.5">
                        {totalForBar === 0 ? (
                            <div className="h-full w-full rounded bg-[#D5E6E3]" />
                        ) : (
                            statusRows
                                .filter((r) => r.total > 0)
                                .map((r) => (
                                    <div
                                        key={r.status}
                                        title={`${r.status}: ${r.total}`}
                                        style={{
                                            width: `${Math.max((r.total / totalForBar) * 100, 6)}%`,
                                            backgroundColor: r.color,
                                        }}
                                        className="h-full rounded-[5px] transition-all"
                                    />
                                ))
                        )}
                    </div>

                    <ul className="mt-4 space-y-2.5 text-xs">
                        {statusRows.map((row) => (
                            <li
                                key={row.status}
                                className="flex items-center justify-between gap-2"
                            >
                                <span className="flex items-center gap-2.5 text-slate-600">
                                    <span
                                        className="h-2 w-2 shrink-0 rounded-full"
                                        style={{ backgroundColor: row.color }}
                                    />
                                    <span className="truncate">{row.status}</span>
                                </span>
                                <span className="font-semibold text-[#112420] tabular-nums">
                                    {row.total}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>

            {/* Row 3: Bottom 2-Column Insights (Matching "Average Team KPI" + "Attendance Overview") */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left: Tingkat Keterbacaan Risalah */}
                <section className="card-surface animate-card stagger-5 p-5 lg:col-span-7">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold text-[#112420]">
                            Tingkat Keterbacaan Distribusi
                        </h2>
                        <span className="rounded-full bg-[#ECF2F0] px-3 py-1 text-[11px] font-semibold text-[#0E4D45] tabular-nums">
                            {stats.total_dibaca} / {stats.total_distribusi} penerima
                        </span>
                    </div>

                    <div className="mt-3 flex items-baseline gap-3">
                        <span className="text-[32px] font-bold tracking-tight text-[#112420] tabular-nums">
                            {readRate.toFixed(1).replace('.', ',')}%
                        </span>
                        <span className="text-xs text-slate-500">
                            rasio risalah final yang telah dibuka/diunduh oleh Pimpinan & Anggota DPRD
                        </span>
                    </div>

                    <div className="mt-5">
                        <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#ECF2F0]">
                            <div
                                className="h-full rounded-full bg-[#0E4D45] transition-all duration-500"
                                style={{ width: `${Math.min(100, readRate)}%` }}
                            />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                            <span>0%</span>
                            <span>50%</span>
                            <span>100%</span>
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-xs">
                        <div>
                            <p className="text-slate-500">Total Distribusi</p>
                            <p className="mt-0.5 text-base font-bold text-[#112420] tabular-nums">
                                {stats.total_distribusi}
                            </p>
                        </div>
                        <div>
                            <p className="text-slate-500">Sudah Dibaca</p>
                            <p className="mt-0.5 text-base font-bold text-[#0E4D45] tabular-nums">
                                {stats.total_dibaca}
                            </p>
                        </div>
                        <div>
                            <p className="text-slate-500">Belum Dibaca</p>
                            <p className="mt-0.5 text-base font-bold text-slate-700 tabular-nums">
                                {Math.max(0, stats.total_distribusi - stats.total_dibaca)}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Right: Aktivitas Tracking Terkini */}
                <section className="card-surface animate-card stagger-6 p-5 lg:col-span-5">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold text-[#112420]">
                            Aktivitas Tracking Terkini
                        </h2>
                        <Link
                            href="/notifikasi"
                            className="text-xs font-semibold text-[#0E4D45] hover:underline"
                        >
                            Notifikasi
                        </Link>
                    </div>

                    <div className="mt-4 space-y-2.5">
                        {recentTrackings.length === 0 ? (
                            <div className="rounded-2xl bg-[#F5F6F1] px-4 py-8 text-center text-xs text-slate-500">
                                Belum ada catatan aktivitas tracking status dokumen.
                            </div>
                        ) : (
                            recentTrackings.slice(0, 4).map((tr) => (
                                <Link
                                    key={tr.id}
                                    href={`/risalah/${tr.risalah_id}`}
                                    className="flex items-center justify-between gap-3 rounded-2xl px-2.5 py-2 transition-colors hover:bg-[#F5F6F1]"
                                >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ECF2F0] text-[#0E4D45]">
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-semibold text-[#112420]">
                                                {tr.risalah_judul}
                                            </p>
                                            <p className="truncate text-[11px] text-slate-500">
                                                {tr.actor_nama} · {formatDateTimeID(tr.tgl_update)}
                                            </p>
                                        </div>
                                    </div>
                                    <StatusBadge status={tr.status} />
                                </Link>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
