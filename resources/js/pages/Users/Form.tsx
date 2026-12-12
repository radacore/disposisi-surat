import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import type { FormEvent } from 'react';

import { AppLayout } from '../../layouts/AppLayout';

interface RoleOption {
    id: number;
    nama_role: string;
}

interface EditUser {
    id: number;
    role_id: number;
    username: string;
    nama_lengkap: string;
    email: string | null;
}

interface Props {
    editUser?: EditUser;
    roles: RoleOption[];
}

const ROLE_LABELS: Record<string, string> = {
    admin: 'Administrator',
    notulis: 'Notulis',
    kabag_fasilitasi: 'Kabag Fasilitasi',
    kabag_persidangan: 'Kabag Persidangan',
    sekwan: 'Sekretaris Dewan (Sekwan)',
    penerima: 'Penerima (Pimpinan & Anggota DPRD)',
};

export default function UserForm({ editUser, roles }: Props) {
    const isEdit = Boolean(editUser);
    const form = useForm({
        role_id: editUser?.role_id ?? (roles[0]?.id ?? 0),
        username: editUser?.username ?? '',
        nama_lengkap: editUser?.nama_lengkap ?? '',
        email: editUser?.email ?? '',
        password: '',
    });

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (isEdit && editUser) {
            form.transform((data) => ({
                ...data,
                role_id: Number(data.role_id),
                email: data.email.trim() === '' ? null : data.email.trim(),
                password: data.password.trim() === '' ? null : data.password,
            }));
            form.put(`/users/${editUser.id}`);
        } else {
            form.transform((data) => ({
                ...data,
                role_id: Number(data.role_id),
                email: data.email.trim() === '' ? null : data.email.trim(),
            }));
            form.post('/users');
        }
    }

    return (
        <AppLayout
            heroEyebrow="Administrator · Manajemen Akun"
            heroTitle={isEdit ? 'Ubah Data Pengguna' : 'Tambah Pengguna Baru'}
            heroActions={
                <Link
                    href="/users"
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/18"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali</span>
                </Link>
            }
        >
            <div className="card-surface mx-auto max-w-xl p-6 sm:p-7">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="nama_lengkap" className="block text-xs font-semibold text-slate-700">
                            Nama Lengkap <span className="text-red-600">*</span>
                        </label>
                        <input
                            id="nama_lengkap"
                            type="text"
                            required
                            value={form.data.nama_lengkap}
                            onChange={(e) => form.setData('nama_lengkap', e.target.value)}
                            placeholder="Nama lengkap dan gelar"
                            className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                        />
                        {form.errors.nama_lengkap && (
                            <p className="mt-1 text-xs text-red-600">{form.errors.nama_lengkap}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="username" className="block text-xs font-semibold text-slate-700">
                                Username <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="username"
                                type="text"
                                required
                                value={form.data.username}
                                onChange={(e) => form.setData('username', e.target.value)}
                                placeholder="tanpa spasi, huruf kecil"
                                className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                            />
                            {form.errors.username && (
                                <p className="mt-1 text-xs text-red-600">{form.errors.username}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="role_id" className="block text-xs font-semibold text-slate-700">
                                Peran (Role) <span className="text-red-600">*</span>
                            </label>
                            <select
                                id="role_id"
                                required
                                value={form.data.role_id}
                                onChange={(e) => form.setData('role_id', Number(e.target.value))}
                                className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                            >
                                {roles.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {ROLE_LABELS[r.nama_role] ?? r.nama_role}
                                    </option>
                                ))}
                            </select>
                            {form.errors.role_id && (
                                <p className="mt-1 text-xs text-red-600">{form.errors.role_id}</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="email" className="block text-xs font-semibold text-slate-700">
                            Email (Opsional)
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            placeholder="nama@dprd.sulselprov.go.id"
                            className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                        />
                        {form.errors.email && <p className="mt-1 text-xs text-red-600">{form.errors.email}</p>}
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                            Password{' '}
                            {isEdit ? (
                                '(Kosongkan jika tidak ingin mengubah)'
                            ) : (
                                <span className="text-red-600">*</span>
                            )}
                        </label>
                        <input
                            id="password"
                            type="password"
                            required={!isEdit}
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            placeholder={isEdit ? 'Biarkan kosong jika tetap' : 'Minimal 6 karakter'}
                            className="mt-1.5 block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                        />
                        {form.errors.password && (
                            <p className="mt-1 text-xs text-red-600">{form.errors.password}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-5">
                        <Link
                            href="/users"
                            className="rounded-full border border-[#DCE4E0] px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-[#F5F6F1]"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex items-center gap-2 rounded-full bg-[#0E4D45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3E38] disabled:opacity-60"
                        >
                            <Save className="h-3.5 w-3.5" />
                            <span>{form.processing ? 'Menyimpan...' : 'Simpan Pengguna'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
