import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Upload } from 'lucide-react';
import type { FormEvent } from 'react';

import { AppLayout } from '../../layouts/AppLayout';

export default function RisalahCreate() {
    const form = useForm<{
        judul: string;
        tanggal_rapat: string;
        file: File | null;
    }>({
        judul: '',
        tanggal_rapat: '',
        file: null,
    });

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        form.post('/risalah', { forceFormData: true });
    }

    return (
        <AppLayout
            heroEyebrow="Notulis · Dokumen Baru"
            heroTitle="Unggah Draf Risalah Rapat"
            heroActions={
                <Link
                    href="/risalah"
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/18"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke Daftar</span>
                </Link>
            }
        >
            <div className="card-surface mx-auto max-w-2xl p-6 sm:p-7">
                <p className="rounded-2xl bg-[#ECF2F0] px-4 py-3 text-xs leading-relaxed text-[#0E4D45]">
                    Draf yang diunggah otomatis berstatus <strong>Draft Dikirim</strong> dan memicu notifikasi
                    internal kepada <strong>Kabag Fasilitasi</strong> untuk verifikasi awal.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                    <div>
                        <label htmlFor="judul" className="block text-xs font-semibold text-slate-700">
                            Judul Risalah Rapat <span className="text-red-600">*</span>
                        </label>
                        <input
                            id="judul"
                            type="text"
                            required
                            value={form.data.judul}
                            onChange={(e) => form.setData('judul', e.target.value)}
                            placeholder="Contoh: Risalah Rapat Paripurna Pembahasan APBD 2026"
                            className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#112420] focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                        />
                        {form.errors.judul && (
                            <p className="mt-1 text-xs font-medium text-red-600">{form.errors.judul}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="tanggal_rapat" className="block text-xs font-semibold text-slate-700">
                            Tanggal Rapat <span className="text-red-600">*</span>
                        </label>
                        <input
                            id="tanggal_rapat"
                            type="date"
                            required
                            value={form.data.tanggal_rapat}
                            onChange={(e) => form.setData('tanggal_rapat', e.target.value)}
                            className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#112420] focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                        />
                        {form.errors.tanggal_rapat && (
                            <p className="mt-1 text-xs font-medium text-red-600">
                                {form.errors.tanggal_rapat}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="file" className="block text-xs font-semibold text-slate-700">
                            File Dokumen Risalah (PDF, maks. 10 MB) <span className="text-red-600">*</span>
                        </label>
                        <input
                            id="file"
                            type="file"
                            accept="application/pdf,.pdf"
                            required
                            onChange={(e) => form.setData('file', e.target.files?.[0] ?? null)}
                            className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3 py-2 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-[#0E4D45] file:px-4 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#0B3E38]"
                        />
                        <p className="mt-1.5 text-[11px] text-slate-500">
                            Sistem memvalidasi header PDF asli di server dan menyimpannya pada penyimpanan privat.
                        </p>
                        {form.errors.file && (
                            <p className="mt-1 text-xs font-medium text-red-600">{form.errors.file}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-5">
                        <Link
                            href="/risalah"
                            className="rounded-full border border-[#DCE4E0] px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-[#F5F6F1]"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex items-center gap-2 rounded-full bg-[#0E4D45] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B3E38] disabled:opacity-60"
                        >
                            <Upload className="h-3.5 w-3.5" />
                            <span>{form.processing ? 'Mengunggah...' : 'Kirim Draf Risalah'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
