import { Link } from '@inertiajs/react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F6F1] px-6 text-[#112420]">
            <div className="card-surface animate-card max-w-md p-8 text-center">
                <span className="inline-flex rounded-full bg-[#ECF2F0] px-4 py-1.5 text-sm font-bold text-[#0E4D45] tabular-nums">
                    Error {error.status}
                </span>
                <p className="mt-4 text-sm text-slate-600">{error.message}</p>
                <Link
                    href="/dashboard"
                    className="mt-6 inline-flex rounded-full bg-[#0E4D45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3E38]"
                >
                    Kembali ke Dashboard
                </Link>
            </div>
        </div>
    );
}
