import { Link, router, usePage } from '@inertiajs/react';
import { Pencil, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { AppLayout } from '../../layouts/AppLayout';
import type { SharedPageProps } from '../../types/app';

interface UserRow {
    id: number;
    role_id: number;
    nama_role: string;
    role_label: string;
    username: string;
    nama_lengkap: string;
    email: string | null;
}

interface RoleSummary {
    id: number;
    nama_role: string;
    role_label: string;
    user_count: number;
}

interface Props {
    users: UserRow[];
    roles: RoleSummary[];
    filters: {
        q: string;
        role_id: number;
    };
}

export default function UsersIndex({ users, roles, filters }: Props) {
    const currentUser = usePage<SharedPageProps>().props.auth.user;
    const [q, setQ] = useState(filters.q ?? '');
    const [roleID, setRoleID] = useState(filters.role_id ? String(filters.role_id) : '');

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/users',
            { q: q || undefined, role_id: roleID || undefined },
            { preserveState: true, replace: true },
        );
    }

    function handleDelete(user: UserRow) {
        if (!window.confirm(`Hapus akun "${user.nama_lengkap}" (@${user.username})?`)) {
            return;
        }
        router.delete(`/users/${user.id}`, { preserveScroll: true });
    }

    return (
        <AppLayout
            heroEyebrow="Administrator · Hak Akses Sistem"
            heroTitle="Kelola Pengguna & Role"
            heroActions={
                <>
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-medium text-white tabular-nums">
                        <Users className="h-3.5 w-3.5 text-white/80" />
                        <span>{users.length} Pengguna</span>
                    </div>
                    <Link
                        href="/users/create"
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0E4D45] shadow-sm hover:bg-[#ECF2F0]"
                    >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Tambah Pengguna</span>
                    </Link>
                </>
            }
        >
            {/* Overlapping 6 Role KPI Pills */}
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {roles.map((role) => {
                    const selected = roleID === String(role.id);
                    return (
                        <button
                            key={role.id}
                            type="button"
                            onClick={() => {
                                const next = selected ? '' : String(role.id);
                                setRoleID(next);
                                router.get(
                                    '/users',
                                    { q: q || undefined, role_id: next || undefined },
                                    { preserveState: true, replace: true },
                                );
                            }}
                            className={`card-surface p-4 text-left transition-all hover:-translate-y-0.5 ${
                                selected ? 'ring-2 ring-[#0E4D45]' : ''
                            }`}
                        >
                            <p className="truncate text-[11px] font-semibold text-slate-500">
                                {role.role_label}
                            </p>
                            <p className="mt-1.5 text-2xl font-bold text-[#112420] tabular-nums">
                                {role.user_count}
                            </p>
                        </button>
                    );
                })}
            </div>

            {/* Search Filter Card */}
            <form
                onSubmit={applyFilter}
                className="card-surface mb-5 flex flex-col gap-3 p-4 sm:flex-row"
            >
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Cari nama lengkap, username, atau email..."
                        className="block w-full rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] py-2 pr-3 pl-9 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                    />
                </div>
                <select
                    value={roleID}
                    onChange={(e) => setRoleID(e.target.value)}
                    className="rounded-xl border border-[#DCE4E0] bg-[#FAFBF9] px-3.5 py-2 text-sm focus:border-[#0E4D45] focus:bg-white focus:outline-none"
                >
                    <option value="">Semua Role</option>
                    {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                            {r.role_label}
                        </option>
                    ))}
                </select>
                <button
                    type="submit"
                    className="rounded-full bg-[#0E4D45] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0B3E38]"
                >
                    Cari
                </button>
            </form>

            {/* Users Table */}
            <div className="card-surface overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-[#EEF2EF] text-sm">
                        <thead className="bg-[#FAFBF9] text-left text-xs font-semibold text-slate-500">
                            <tr>
                                <th className="px-5 py-3.5">Nama Lengkap</th>
                                <th className="px-4 py-3.5">Username</th>
                                <th className="px-4 py-3.5">Role</th>
                                <th className="px-4 py-3.5">Email</th>
                                <th className="px-5 py-3.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F4F2]">
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                                        Tidak ada pengguna yang sesuai dengan filter pencarian.
                                    </td>
                                </tr>
                            ) : (
                                users.map((u) => (
                                    <tr key={u.id} className="hover:bg-[#F5F6F1]/70">
                                        <td className="px-5 py-3.5 font-semibold text-[#112420]">
                                            {u.nama_lengkap}
                                            {currentUser?.id === u.id && (
                                                <span className="ml-2 rounded-full bg-[#ECF2F0] px-2 py-0.5 text-[10px] font-semibold text-[#0E4D45]">
                                                    Anda
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-xs text-slate-700">{u.username}</td>
                                        <td className="px-4 py-3.5">
                                            <span className="inline-flex rounded-full bg-[#ECF2F0] px-3 py-1 text-[11px] font-semibold text-[#0E4D45]">
                                                {u.role_label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-xs text-slate-600">{u.email ?? '-'}</td>
                                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                            <div className="inline-flex items-center gap-1.5">
                                                <Link
                                                    href={`/users/${u.id}/edit`}
                                                    className="inline-flex items-center gap-1 rounded-full border border-[#DCE4E0] px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-[#ECF2F0] hover:text-[#0E4D45]"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Ubah
                                                </Link>
                                                {currentUser?.id !== u.id && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(u)}
                                                        className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                        Hapus
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
