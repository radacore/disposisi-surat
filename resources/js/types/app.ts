export type RoleName =
    | 'admin'
    | 'notulis'
    | 'kabag_fasilitasi'
    | 'kabag_persidangan'
    | 'sekwan'
    | 'penerima';

export type RisalahStatus =
    | 'Draft Dikirim'
    | 'Review Fasilitasi'
    | 'Review Persidangan'
    | 'Revisi'
    | 'Menunggu Persetujuan Sekwan'
    | 'Terkirim'
    | 'Dibaca';

export interface AuthUser {
    id: number;
    username: string;
    nama_lengkap: string;
    email: string | null;
    role: RoleName;
    role_label: string;
}

export interface NotificationItem {
    id: number;
    user_id: number;
    risalah_id: number;
    risalah_judul: string;
    pesan: string;
    is_dibaca: boolean;
    tgl_kirim: string;
}

export interface SharedPageProps {
    name: string;
    status?: string | null;
    auth: {
        user: AuthUser | null;
    };
    headerNotifications?: {
        unread_count: number;
        recent: NotificationItem[];
    };
    [key: string]: unknown;
}

export function formatDateID(value: string | null | undefined): string {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(d);
}

export function formatDateTimeID(value: string | null | undefined): string {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(d);
}
