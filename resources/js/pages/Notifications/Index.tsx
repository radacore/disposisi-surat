import { router } from '@inertiajs/react';
import { ArrowUpRight, Bell, CheckCheck } from 'lucide-react';

import { AppLayout } from '../../layouts/AppLayout';
import { formatDateTimeID, type NotificationItem } from '../../types/app';

interface Props {
    notifications: NotificationItem[];
    unreadCount: number;
}

export default function NotificationsIndex({ notifications, unreadCount }: Props) {
    function openNotification(id: number) {
        router.post(`/notifikasi/${id}/baca`);
    }

    function markAllRead() {
        router.post('/notifikasi/baca-semua', {}, { preserveScroll: true });
    }

    return (
        <AppLayout
            heroEyebrow="Pemberitahuan Otomatis Sistem"
            heroTitle="Notifikasi Internal"
            heroActions={
                unreadCount > 0 ? (
                    <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0E4D45] shadow-sm hover:bg-[#ECF2F0]"
                    >
                        <CheckCheck className="h-4 w-4" />
                        <span>Tandai Semua Dibaca ({unreadCount})</span>
                    </button>
                ) : (
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-medium text-white">
                        <Bell className="h-3.5 w-3.5 text-white/80" />
                        <span>Semua Terbaca</span>
                    </div>
                )
            }
        >
            <div className="card-surface overflow-hidden">
                {notifications.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECF2F0] text-[#0E4D45]">
                            <Bell className="h-5 w-5" />
                        </span>
                        <p className="mt-3 text-sm font-semibold text-[#112420]">
                            Belum ada notifikasi internal.
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Notifikasi otomatis akan tampil di sini ketika ada draf masuk, revisi, persetujuan, atau
                            risalah final yang didistribusikan.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-[#F0F4F2]">
                        {notifications.map((n) => (
                            <button
                                key={n.id}
                                type="button"
                                onClick={() => openNotification(n.id)}
                                className={`flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#F5F6F1] ${
                                    !n.is_dibaca ? 'bg-[#ECF2F0]/55' : ''
                                }`}
                            >
                                <div className="flex min-w-0 items-start gap-3">
                                    <span
                                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                            !n.is_dibaca
                                                ? 'bg-[#0E4D45] text-white'
                                                : 'bg-[#ECF2F0] text-[#0E4D45]'
                                        }`}
                                    >
                                        <Bell className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="truncate text-sm font-semibold text-[#112420]">
                                                {n.risalah_judul}
                                            </p>
                                            {!n.is_dibaca && (
                                                <span className="rounded-full bg-[#F6D87A] px-2 py-0.5 text-[10px] font-bold text-[#3B2E06]">
                                                    Baru
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.pesan}</p>
                                    </div>
                                </div>
                                <div className="shrink-0 text-right">
                                    <span className="text-[11px] text-slate-400 tabular-nums">
                                        {formatDateTimeID(n.tgl_kirim)}
                                    </span>
                                    <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#ECF2F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0E4D45]">
                                        <span>Buka</span>
                                        <ArrowUpRight className="h-3 w-3" />
                                    </p>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
