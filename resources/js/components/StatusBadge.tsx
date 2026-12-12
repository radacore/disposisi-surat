import type { RisalahStatus } from '../types/app';

const STATUS_STYLES: Record<string, string> = {
    'Draft Dikirim': 'bg-[#ECF2F0] text-[#0E4D45]',
    'Review Fasilitasi': 'bg-[#DCEBE6] text-[#0E4D45]',
    'Review Persidangan': 'bg-[#CBE2DB] text-[#0B3E38]',
    Revisi: 'bg-[#F6D87A] text-[#3B2E06]',
    'Menunggu Persetujuan Sekwan': 'bg-[#1D6B61]/15 text-[#0E4D45]',
    Terkirim: 'bg-[#0E4D45]/12 text-[#0E4D45]',
    Dibaca: 'bg-[#0E4D45] text-white',
};

export function StatusBadge({ status }: { status: RisalahStatus | string }) {
    const cls = STATUS_STYLES[status] ?? 'bg-[#ECF2F0] text-[#0E4D45]';
    return (
        <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap ${cls}`}
        >
            {status}
        </span>
    );
}

const PIPELINE_STEPS: RisalahStatus[] = [
    'Draft Dikirim',
    'Review Fasilitasi',
    'Review Persidangan',
    'Menunggu Persetujuan Sekwan',
    'Terkirim',
    'Dibaca',
];

export function StatusStepper({ current }: { current: string }) {
    const isRevisi = current === 'Revisi';
    const currentIdx = PIPELINE_STEPS.indexOf(current as RisalahStatus);

    return (
        <div className="space-y-3">
            {isRevisi && (
                <div className="rounded-2xl border border-[#E7C663] bg-[#FDF6DC] px-4 py-3 text-xs font-medium text-[#4A3A08]">
                    <span className="font-bold">Status Revisi:</span> Dokumen dikembalikan ke Notulis untuk
                    perbaikan sebelum melanjutkan ke tahap verifikasi berikutnya.
                </div>
            )}
            <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {PIPELINE_STEPS.map((step, idx) => {
                    const completed = !isRevisi && currentIdx > idx;
                    const active = !isRevisi && currentIdx === idx;
                    return (
                        <li
                            key={step}
                            className={`rounded-2xl border px-3 py-2.5 text-xs transition-colors ${
                                active
                                    ? 'border-[#0E4D45] bg-[#0E4D45] font-semibold text-white'
                                    : completed
                                      ? 'border-[#0E4D45]/25 bg-[#ECF2F0] font-semibold text-[#0E4D45]'
                                      : 'border-[#E7ECE9] bg-[#F8FAF9] text-slate-400'
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <span
                                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                        active
                                            ? 'bg-white text-[#0E4D45]'
                                            : completed
                                              ? 'bg-[#0E4D45] text-white'
                                              : 'bg-slate-200 text-slate-500'
                                    }`}
                                >
                                    {idx + 1}
                                </span>
                                <span className="leading-tight">{step}</span>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
