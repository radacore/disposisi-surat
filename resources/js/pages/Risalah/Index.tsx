import { Link, router, usePage } from '@inertiajs/react';
import { ArrowUpRight, FilePlus2, FileText, Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { StatusBadge } from '../../components/StatusBadge';
import { AppLayout } from '../../layouts/AppLayout';
import { formatDateID, formatDateTimeID, type SharedPageProps } from '../../types/app';

interface RisalahRow {
    id: number;
    judul: string;
    tanggal_rapat: string;
    status: string;
    tgl_upload: string;
    updated_at: string;
    uploader_nama: string;
    total_penerima: number;
    sudah_dibaca: number;
    is_dibaca_saya: boolean | null;
}

interface Props {
    risalah: RisalahRow[];
    filters: {
        q: string;
        status: string;
        dari: string;
        sampai: string;
    };
    statuses: string[];
}

export default function RisalahIndex({ risalah, filters, statuses }: Props) {
    const { auth } = usePage<SharedPageProps>().props;
    const role = auth.user?.role ?? '';
    const isPenerima = role === 'penerima';

    const [q, setQ] = useState(filters.q ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [dari, setDari] = useState(filters.dari ?? '');
    const [sampai, setSampai] = useState(filters.sampai ?? '');

    function applyFilters(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/risalah',
            {
                q: q || undefined,
                status: status || undefined,
                dari: dari || undefined,
                sampai: sampai || undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function resetFilters() {
        setQ('');
        setStatus('');
        setDari('');
        setSampai('');
        router.get('/risalah', {}, { preserveState: true, replace: true });
    }

    const hasFilters = Boolean(filters.q || filters.status || filters.dari || filters.sampai);

    return (
        <AppLayout
            heroEyebrow="Arsip & Alur Distribusi"
            heroTitle={isPenerima ? 'Risalah Rapat Diterima' : 'Daftar Risalah Rapat'}
            heroActions={
                <>
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-medium text-white tabular-nums">
                        <FileText className="h-3.5 w-3.5 text-white/80" />
                        <span>{risalah.length} Dokumen</span>
                    </div>
                    {role === 'notulis' && (
                        <Link
                            href="/risalah/create"
                            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0E4D45] shadow-sm transition-colors hover:bg-[#ECF2F0]"
                        >
                            <FilePlus2 className="h-3.5 w-3.5" />
                            <span>Unggah Draf Baru</span>
                        </Link>
                    )}
                </>
            }
        >
            {/* Overlapping Filter Card */}
            <form
                onSubmit={applyFilters}
                className="card-surface mb-5 grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 lg:grid-cols-6"
            >
                <div className="lg:col-span-2">
                    <label htmlFor="q" className="block text-[11px] font-semibold text-slate-600">
                        Pencarian Judul / Pengunggah
                    </label>
                    <div className="relative mt-1.5">
                        <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                        <input
                            id="q"
                            type="text"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Cari judul risalah rapat..."
                            className="block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] py-2 pr-3 pl-9 text-sm text-[#112420] focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor="status" className="block text-[11px] font-semibold text-slate-600">
                        Status Tracking
                    </label>
                    <select
                        id="status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3 py-2 text-sm text-[#112420] focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                    >
                        <option value="">Semua Status</option>
                        {(isPenerima ? ['Terkirim', 'Dibaca'] : statuses).map((st) => (
                            <option key={st} value={st}>
                                {st}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="dari" className="block text-[11px] font-semibold text-slate-600">
                        Dari Tanggal Rapat
                    </label>
                    <input
                        id="dari"
                        type="date"
                        value={dari}
                        onChange={(e) => setDari(e.target.value)}
                        className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3 py-2 text-sm text-[#112420] focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                    />
                </div>

                <div>
                    <label htmlFor="sampai" className="block text-[11px] font-semibold text-slate-600">
                        Sampai Tanggal
                    </label>
                    <input
                        id="sampai"
                        type="date"
                        value={sampai}
                        onChange={(e) => setSampai(e.target.value)}
                        className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3 py-2 text-sm text-[#112420] focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                    />
                </div>

                <div className="flex items-end gap-2">
                    <button
                        type="submit"
                        className="flex-1 rounded-full bg-[#0E4D45] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B3E38]"
                    >
                        Terapkan
                    </button>
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="rounded-full border border-[#DCE4E0] px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-[#ECF2F0]"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </form>

            {/* Table Surface */}
            <div className="card-surface overflow-hidden">
                {risalah.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                        <p className="text-sm font-semibold text-[#112420]">
                            {hasFilters
                                ? 'Tidak ada risalah rapat yang cocok dengan filter pencarian Anda.'
                                : isPenerima
                                  ? 'Belum ada risalah rapat final yang didistribusikan kepada Anda.'
                                  : 'Belum ada risalah rapat yang tercatat di sistem.'}
                        </p>
                        {hasFilters ? (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="mt-3 rounded-full bg-[#ECF2F0] px-4 py-2 text-xs font-semibold text-[#0E4D45] hover:bg-[#DCEBE6]"
                            >
                                Hapus filter pencarian
                            </button>
                        ) : (
                            role === 'notulis' && (
                                <Link
                                    href="/risalah/create"
                                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0E4D45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3E38]"
                                >
                                    <FilePlus2 className="h-3.5 w-3.5" />
                                    Unggah Draf Pertama
                                </Link>
                            )
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-[#EEF2EF] text-sm">
                            <thead className="bg-[#FAFBF9] text-left text-xs font-semibold text-slate-500">
                                <tr>
                                    <th className="px-5 py-3.5">Judul Risalah Rapat</th>
                                    <th className="px-4 py-3.5">Tanggal Rapat</th>
                                    <th className="px-4 py-3.5">Pengunggah</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5">
                                        {isPenerima ? 'Status Baca' : 'Distribusi Baca'}
                                    </th>
                                    <th className="px-4 py-3.5">Diperbarui</th>
                                    <th className="px-5 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F0F4F2]">
                                {risalah.map((row) => (
                                    <tr key={row.id} className="transition-colors hover:bg-[#F5F6F1]/70">
                                        <td className="max-w-xs px-5 py-3.5 font-semibold text-[#112420]">
                                            <Link
                                                href={`/risalah/${row.id}`}
                                                className="hover:text-[#0E4D45] hover:underline"
                                            >
                                                {row.judul}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-600 tabular-nums">
                                            {formatDateID(row.tanggal_rapat)}
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-600">
                                            {row.uploader_nama}
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            <StatusBadge status={row.status} />
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap text-xs tabular-nums">
                                            {isPenerima ? (
                                                row.is_dibaca_saya ? (
                                                    <span className="rounded-full bg-[#ECF2F0] px-2.5 py-1 font-semibold text-[#0E4D45]">
                                                        Sudah Dibaca
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-[#F6D87A] px-2.5 py-1 font-semibold text-[#3B2E06]">
                                                        Belum Dibaca
                                                    </span>
                                                )
                                            ) : row.total_penerima > 0 ? (
                                                <span className="font-medium text-[#0E4D45]">
                                                    {row.sudah_dibaca}/{row.total_penerima} penerima
                                                </span>
                                            ) : (
                                                <span className="text-slate-400">Belum dirilis</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500 tabular-nums">
                                            {formatDateTimeID(row.updated_at)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                            <Link
                                                href={`/risalah/${row.id}`}
                                                className="inline-flex items-center gap-1 rounded-full bg-[#ECF2F0] px-3.5 py-1.5 text-xs font-semibold text-[#0E4D45] transition-colors hover:bg-[#0E4D45] hover:text-white"
                                            >
                                                <span>Detail</span>
                                                <ArrowUpRight className="h-3.5 w-3.5" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
