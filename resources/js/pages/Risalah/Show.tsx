import { Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Download,
    ExternalLink,
    RotateCcw,
    Send,
    Upload,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { StatusBadge, StatusStepper } from '../../components/StatusBadge';
import { AppLayout } from '../../layouts/AppLayout';
import { formatDateID, formatDateTimeID } from '../../types/app';

interface RisalahDetail {
    id: number;
    user_id: number;
    judul: string;
    tanggal_rapat: string;
    status: string;
    tgl_upload: string;
    updated_at: string;
    uploader_nama: string;
}

interface TrackingRow {
    id: number;
    status: string;
    catatan: string | null;
    tgl_update: string;
    actor_nama: string;
    actor_role: string;
}

interface DistribusiRow {
    id: number;
    penerima_id: number;
    penerima_nama: string;
    username: string;
    is_dibaca: boolean;
    tgl_dibaca: string | null;
}

interface RecipientOption {
    id: number;
    nama_lengkap: string;
    username: string;
    email: string | null;
}

interface Props {
    risalah: RisalahDetail;
    trackings: TrackingRow[];
    distribusi: DistribusiRow[];
    recipients: RecipientOption[];
    latestRevisionNote: string | null;
    abilities: {
        can_revise: boolean;
        can_verify_fasilitasi: boolean;
        can_verify_persidangan: boolean;
        can_approve_sekwan: boolean;
    };
}

export default function RisalahShow({
    risalah,
    trackings,
    distribusi,
    recipients,
    latestRevisionNote,
    abilities,
}: Props) {
    const reviseForm = useForm<{
        judul: string;
        tanggal_rapat: string;
        file: File | null;
    }>({
        judul: risalah.judul,
        tanggal_rapat: risalah.tanggal_rapat.slice(0, 10),
        file: null,
    });

    function submitRevision(e: FormEvent) {
        e.preventDefault();
        reviseForm.post(`/risalah/${risalah.id}/revisi`, { forceFormData: true });
    }

    const verifyForm = useForm<{ decision: 'approve' | 'return' | 'start_review'; catatan: string }>({
        decision: 'approve',
        catatan: '',
    });

    function submitVerification(decision: 'approve' | 'return' | 'start_review') {
        verifyForm.transform((data) => ({ ...data, decision }));
        verifyForm.post(`/risalah/${risalah.id}/verifikasi`, { preserveScroll: true });
    }

    const [selectedIDs, setSelectedIDs] = useState<number[]>(() => recipients.map((r) => r.id));
    const releaseForm = useForm<{
        decision: 'approve' | 'return';
        catatan: string;
        penerima_ids: string;
        file: File | null;
    }>({
        decision: 'approve',
        catatan: '',
        penerima_ids: recipients.map((r) => r.id).join(','),
        file: null,
    });

    function toggleRecipient(id: number) {
        setSelectedIDs((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    }

    function toggleAllRecipients() {
        if (selectedIDs.length === recipients.length) {
            setSelectedIDs([]);
        } else {
            setSelectedIDs(recipients.map((r) => r.id));
        }
    }

    function submitRelease(decision: 'approve' | 'return') {
        releaseForm.transform((data) => ({
            ...data,
            decision,
            penerima_ids: selectedIDs.join(','),
        }));
        releaseForm.post(`/risalah/${risalah.id}/rilis`, {
            forceFormData: true,
            preserveScroll: true,
        });
    }

    const totalPenerima = distribusi.length;
    const totalDibaca = distribusi.filter((d) => d.is_dibaca).length;

    return (
        <AppLayout
            heroEyebrow={`Tanggal Rapat: ${formatDateID(risalah.tanggal_rapat)} · Pengunggah: ${risalah.uploader_nama}`}
            heroTitle={risalah.judul}
            heroActions={
                <>
                    <Link
                        href="/risalah"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/18"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Daftar</span>
                    </Link>
                    <a
                        href={`/risalah/${risalah.id}/file`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/18"
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Buka Tab Baru</span>
                    </a>
                    <a
                        href={`/risalah/${risalah.id}/download`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0E4D45] shadow-sm hover:bg-[#ECF2F0]"
                    >
                        <Download className="h-3.5 w-3.5" />
                        <span>Unduh PDF</span>
                    </a>
                </>
            }
        >
            {/* Overlapping Stepper Card */}
            <div className="card-surface mb-5 p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <span className="text-xs font-semibold text-slate-500">Status Saat Ini:</span>
                        <StatusBadge status={risalah.status} />
                    </div>
                    <span className="text-xs text-slate-500 tabular-nums">
                        Diunggah {formatDateTimeID(risalah.tgl_upload)} · Diperbarui{' '}
                        {formatDateTimeID(risalah.updated_at)}
                    </span>
                </div>
                <StatusStepper current={risalah.status} />
            </div>

            {/* Role-Gated Action Panels */}
            {abilities.can_revise && (
                <section className="card-surface mb-5 border-[#E7C663] bg-[#FFFDF5] p-6">
                    <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F6D87A] text-[#3B2E06]">
                            <AlertTriangle className="h-5 w-5" />
                        </span>
                        <div className="flex-1">
                            <h2 className="text-sm font-bold text-[#112420]">
                                Dokumen Dikembalikan untuk Revisi
                            </h2>
                            {latestRevisionNote && (
                                <p className="mt-1.5 rounded-xl border border-[#F0DC9B] bg-white px-3.5 py-2.5 text-sm text-slate-800">
                                    <span className="font-semibold text-[#0E4D45]">Catatan Verifikator: </span>
                                    {latestRevisionNote}
                                </p>
                            )}
                        </div>
                    </div>

                    <form onSubmit={submitRevision} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div className="md:col-span-2">
                            <label htmlFor="rev_judul" className="block text-xs font-semibold text-slate-700">
                                Judul Risalah
                            </label>
                            <input
                                id="rev_judul"
                                type="text"
                                required
                                value={reviseForm.data.judul}
                                onChange={(e) => reviseForm.setData('judul', e.target.value)}
                                className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-white px-3.5 py-2 text-sm"
                            />
                            {reviseForm.errors.judul && (
                                <p className="mt-1 text-xs text-red-600">{reviseForm.errors.judul}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="rev_tgl" className="block text-xs font-semibold text-slate-700">
                                Tanggal Rapat
                            </label>
                            <input
                                id="rev_tgl"
                                type="date"
                                required
                                value={reviseForm.data.tanggal_rapat}
                                onChange={(e) => reviseForm.setData('tanggal_rapat', e.target.value)}
                                className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-white px-3.5 py-2 text-sm"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label htmlFor="rev_file" className="block text-xs font-semibold text-slate-700">
                                Unggah File PDF Hasil Perbaikan (maks. 10 MB)
                            </label>
                            <input
                                id="rev_file"
                                type="file"
                                accept="application/pdf,.pdf"
                                required
                                onChange={(e) => reviseForm.setData('file', e.target.files?.[0] ?? null)}
                                className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-white px-3 py-1.5 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-[#0E4D45] file:px-4 file:py-1 file:text-xs file:font-semibold file:text-white"
                            />
                            {reviseForm.errors.file && (
                                <p className="mt-1 text-xs text-red-600">{reviseForm.errors.file}</p>
                            )}
                        </div>

                        <div className="flex items-end">
                            <button
                                type="submit"
                                disabled={reviseForm.processing}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0E4D45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3E38] disabled:opacity-60"
                            >
                                <Upload className="h-3.5 w-3.5" />
                                <span>{reviseForm.processing ? 'Mengirim...' : 'Kirim Ulang Revisi'}</span>
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {(abilities.can_verify_fasilitasi || abilities.can_verify_persidangan) && (
                <section className="card-surface mb-5 border-[#0E4D45]/25 p-6">
                    <h2 className="text-sm font-bold text-[#0E4D45]">
                        {abilities.can_verify_fasilitasi
                            ? 'Tindakan Verifikasi Awal (Kabag Fasilitasi)'
                            : 'Tindakan Verifikasi Akhir (Kabag Persidangan)'}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Periksa pratinjau PDF sebelum menyetujui atau mengembalikan untuk revisi. Catatan wajib diisi
                        apabila mengembalikan dokumen ke Notulis.
                    </p>

                    <div className="mt-4">
                        <label htmlFor="verif_catatan" className="block text-xs font-semibold text-slate-700">
                            Catatan Verifikasi / Alasan Revisi
                        </label>
                        <textarea
                            id="verif_catatan"
                            rows={3}
                            value={verifyForm.data.catatan}
                            onChange={(e) => verifyForm.setData('catatan', e.target.value)}
                            placeholder="Tuliskan catatan pemeriksaan (wajib diisi jika dikembalikan untuk revisi)..."
                            className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                        />
                        {verifyForm.errors.catatan && (
                            <p className="mt-1 text-xs font-medium text-red-600">{verifyForm.errors.catatan}</p>
                        )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        {abilities.can_verify_persidangan && risalah.status === 'Review Fasilitasi' && (
                            <button
                                type="button"
                                disabled={verifyForm.processing}
                                onClick={() => submitVerification('start_review')}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#0E4D45] bg-[#ECF2F0] px-4 py-2 text-xs font-semibold text-[#0E4D45] hover:bg-[#DCEBE6]"
                            >
                                Tandai Sedang Direview
                            </button>
                        )}
                        <button
                            type="button"
                            disabled={verifyForm.processing}
                            onClick={() => submitVerification('approve')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0E4D45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3E38] disabled:opacity-60"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                                {abilities.can_verify_fasilitasi
                                    ? 'Setujui & Teruskan ke Kabag Persidangan'
                                    : 'Setujui & Teruskan ke Sekwan'}
                            </span>
                        </button>
                        <button
                            type="button"
                            disabled={verifyForm.processing}
                            onClick={() => submitVerification('return')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#F6D87A] px-5 py-2.5 text-xs font-semibold text-[#3B2E06] hover:bg-[#EFCB5F] disabled:opacity-60"
                        >
                            <RotateCcw className="h-4 w-4" />
                            <span>Kembalikan untuk Revisi</span>
                        </button>
                    </div>
                </section>
            )}

            {abilities.can_approve_sekwan && (
                <section className="card-surface mb-5 border-[#0E4D45]/25 p-6">
                    <h2 className="text-sm font-bold text-[#0E4D45]">
                        Persetujuan Akhir & Rilis Risalah Final (Sekretaris Dewan)
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Pilih Pimpinan dan Anggota DPRD penerima risalah final. Anda juga dapat mengunggah PDF final
                        bertanda tangan (opsional) sebelum merilis dokumen.
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-700">
                                    Daftar Penerima ({selectedIDs.length}/{recipients.length} dipilih)
                                </span>
                                <button
                                    type="button"
                                    onClick={toggleAllRecipients}
                                    className="text-xs font-semibold text-[#0E4D45] hover:underline"
                                >
                                    {selectedIDs.length === recipients.length ? 'Batalkan semua' : 'Pilih semua'}
                                </button>
                            </div>
                            <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-[#DCE4E0] bg-[#FAFBF9]">
                                {recipients.length === 0 ? (
                                    <p className="p-4 text-xs text-slate-500">
                                        Belum ada akun ber-role Penerima di sistem.
                                    </p>
                                ) : (
                                    recipients.map((rec) => (
                                        <label
                                            key={rec.id}
                                            className="flex cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-xs hover:bg-[#ECF2F0]/60"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedIDs.includes(rec.id)}
                                                onChange={() => toggleRecipient(rec.id)}
                                                className="h-4 w-4 rounded border-slate-300 text-[#0E4D45]"
                                            />
                                            <span className="font-semibold text-[#112420]">{rec.nama_lengkap}</span>
                                            <span className="text-slate-400">(@{rec.username})</span>
                                        </label>
                                    ))
                                )}
                            </div>
                            {releaseForm.errors.penerima_ids && (
                                <p className="mt-1 text-xs font-medium text-red-600">
                                    {releaseForm.errors.penerima_ids}
                                </p>
                            )}
                        </div>

                        <div className="space-y-3.5">
                            <div>
                                <label htmlFor="final_pdf" className="block text-xs font-semibold text-slate-700">
                                    Ganti dengan PDF Final Bertanda Tangan (Opsional)
                                </label>
                                <input
                                    id="final_pdf"
                                    type="file"
                                    accept="application/pdf,.pdf"
                                    onChange={(e) => releaseForm.setData('file', e.target.files?.[0] ?? null)}
                                    className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3 py-1.5 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-[#0E4D45] file:px-3.5 file:py-1 file:text-xs file:font-semibold file:text-white"
                                />
                                {releaseForm.errors.file && (
                                    <p className="mt-1 text-xs text-red-600">{releaseForm.errors.file}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="sekwan_note" className="block text-xs font-semibold text-slate-700">
                                    Catatan Persetujuan / Alasan Revisi
                                </label>
                                <textarea
                                    id="sekwan_note"
                                    rows={3}
                                    value={releaseForm.data.catatan}
                                    onChange={(e) => releaseForm.setData('catatan', e.target.value)}
                                    placeholder="Opsional saat menyetujui; wajib diisi jika mengembalikan untuk revisi..."
                                    className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                                />
                                {releaseForm.errors.catatan && (
                                    <p className="mt-1 text-xs font-medium text-red-600">
                                        {releaseForm.errors.catatan}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            disabled={releaseForm.processing}
                            onClick={() => submitRelease('approve')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0E4D45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3E38] disabled:opacity-60"
                        >
                            <Send className="h-4 w-4" />
                            <span>Setujui & Distribusikan Risalah Final</span>
                        </button>
                        <button
                            type="button"
                            disabled={releaseForm.processing}
                            onClick={() => submitRelease('return')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#F6D87A] px-5 py-2.5 text-xs font-semibold text-[#3B2E06] hover:bg-[#EFCB5F] disabled:opacity-60"
                        >
                            <RotateCcw className="h-4 w-4" />
                            <span>Kembalikan untuk Revisi</span>
                        </button>
                    </div>
                </section>
            )}

            {/* Main 2-Column Layout: Inline PDF Viewer + Timeline & Per-Recipient Status */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="card-surface overflow-hidden lg:col-span-8">
                    <div className="flex items-center justify-between border-b border-[#EEF2EF] px-5 py-3.5">
                        <h2 className="text-[15px] font-semibold text-[#112420]">Pratinjau Dokumen PDF</h2>
                        <span className="rounded-full bg-[#ECF2F0] px-3 py-1 text-[11px] font-semibold text-[#0E4D45]">
                            Penyimpanan Privat
                        </span>
                    </div>
                    <div className="h-[640px] w-full bg-[#EEF2EF]">
                        <iframe
                            title={`Pratinjau ${risalah.judul}`}
                            src={`/risalah/${risalah.id}/file`}
                            className="h-full w-full border-0"
                        />
                    </div>
                </section>

                <aside className="space-y-5 lg:col-span-4">
                    <section className="card-surface overflow-hidden">
                        <div className="flex items-center justify-between border-b border-[#EEF2EF] px-5 py-3.5">
                            <h2 className="text-[15px] font-semibold text-[#112420]">Riwayat Tracking</h2>
                            <span className="rounded-full bg-[#ECF2F0] px-2.5 py-0.5 text-xs font-semibold text-[#0E4D45] tabular-nums">
                                {trackings.length}
                            </span>
                        </div>
                        <ol className="divide-y divide-[#F0F4F2]">
                            {trackings.map((t) => (
                                <li key={t.id} className="px-5 py-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <StatusBadge status={t.status} />
                                        <span className="text-[11px] text-slate-400 tabular-nums">
                                            {formatDateTimeID(t.tgl_update)}
                                        </span>
                                    </div>
                                    <p className="mt-2 text-xs font-semibold text-[#112420]">
                                        {t.actor_nama}{' '}
                                        <span className="font-normal text-slate-500">({t.actor_role})</span>
                                    </p>
                                    {t.catatan && (
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.catatan}</p>
                                    )}
                                </li>
                            ))}
                        </ol>
                    </section>

                    {totalPenerima > 0 && (
                        <section className="card-surface overflow-hidden">
                            <div className="flex items-center justify-between border-b border-[#EEF2EF] px-5 py-3.5">
                                <h2 className="text-[15px] font-semibold text-[#112420]">
                                    Status Baca Penerima
                                </h2>
                                <span className="rounded-full bg-[#0E4D45] px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                                    {totalDibaca}/{totalPenerima}
                                </span>
                            </div>
                            <ul className="divide-y divide-[#F0F4F2] text-xs">
                                {distribusi.map((d) => (
                                    <li key={d.id} className="flex items-center justify-between gap-2 px-5 py-3">
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-[#112420]">
                                                {d.penerima_nama}
                                            </p>
                                            <p className="text-[11px] text-slate-400">@{d.username}</p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            {d.is_dibaca ? (
                                                <>
                                                    <span className="rounded-full bg-[#ECF2F0] px-2.5 py-0.5 font-semibold text-[#0E4D45]">
                                                        Dibaca
                                                    </span>
                                                    <p className="mt-1 text-[10px] text-slate-400 tabular-nums">
                                                        {formatDateTimeID(d.tgl_dibaca)}
                                                    </p>
                                                </>
                                            ) : (
                                                <span className="rounded-full bg-[#F6D87A] px-2.5 py-0.5 font-semibold text-[#3B2E06]">
                                                    Belum
                                                </span>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </aside>
            </div>
        </AppLayout>
    );
}
