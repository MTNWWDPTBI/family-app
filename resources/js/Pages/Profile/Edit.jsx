import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import FamilyInviteCard from './Partials/FamilyInviteCard';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status, family }) {
    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                        Pengaturan Keluarga & Profil
                    </h1>
                    <p className="mt-0.5 text-sm text-slate-600">
                        Kelola kode undangan keluarga, informasi akun, dan keamanan kata sandi.
                    </p>
                </div>
            }
        >
            <Head title="Pengaturan Keluarga" />

            <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <FamilyInviteCard family={family} className="max-w-xl" />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <UpdateProfileInformationForm
                        mustVerifyEmail={mustVerifyEmail}
                        status={status}
                        className="max-w-xl"
                    />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <UpdatePasswordForm className="max-w-xl" />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                    <DeleteUserForm className="max-w-xl" />
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
