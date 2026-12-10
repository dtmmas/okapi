import { useEffect, useMemo, useState } from 'react';
import { Panel } from '@/components/Panel';
import { StatusBadge } from '@/components/StatusBadge';
import { createUser, deleteUser, getRolesConfiguration, listUsers, suggestUserEmail, updateUser, updateUserPassword } from '@/services/api';
import { useSessionStore } from '@/store/useSessionStore';
import type { PermissionCatalogItem, RoleProfileSummary, UserSummary } from '@/types/restaurant';

const PROTECTED_ADMIN_EMAIL = 'admin@restaurante.gt';

export default function UsersPage() {
  const snapshot = useSessionStore((state) => state.snapshot);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [profiles, setProfiles] = useState<RoleProfileSummary[]>([]);
  const [permissionCatalog, setPermissionCatalog] = useState<PermissionCatalogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserSummary | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [firstSurname, setFirstSurname] = useState('');
  const [secondSurname, setSecondSurname] = useState('');
  const [manualEmail, setManualEmail] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [suggestion, setSuggestion] = useState({ key: '', value: '', message: '' });
  const suggestionKey = JSON.stringify([name, firstSurname, secondSurname, attempt]);
  const proposedEmail = suggestion.key === suggestionKey ? suggestion.value : '';
  const loginEmail = manualEmail ? email.trim().toLowerCase() : proposedEmail;

  useEffect(() => {
    if (!createOpen || manualEmail || !name.trim() || !firstSurname.trim()) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        const result = await suggestUserEmail(name, firstSurname, secondSurname);
        if (current) setSuggestion({ key: suggestionKey, value: result.email ?? '',
          message: result.email ? '' : 'No hay una combinación disponible. Puedes escribir otro correo.' });
      } catch {
        if (current) setSuggestion({ key: suggestionKey, value: '', message: 'No se pudo verificar el correo.' });
      }
    }, 200);
    return () => { current = false; window.clearTimeout(timer); };
  }, [createOpen, manualEmail, name, firstSurname, secondSurname, suggestionKey]);
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserSummary['role']>('WAITER');
  const [branchId, setBranchId] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [permissionMode, setPermissionMode] = useState<'ROLE' | 'CUSTOM'>('ROLE');
  const [customPermissions, setCustomPermissions] = useState<string[]>([]);

  const [newPassword, setNewPassword] = useState('');

  const branches = snapshot?.branches ?? [];
  const branchLookup = useMemo(() => new Map(branches.map((branch) => [branch.id, branch.name] as const)), [branches]);

  const sortedUsers = useMemo(() => {
    return users.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [users]);

  const permissionOptions = useMemo(
    () =>
      permissionCatalog
        .filter((item) => item.code !== 'KIOSK_ONLY')
        .slice()
        .sort((left, right) => left.categoryOrder - right.categoryOrder || left.itemOrder - right.itemOrder)
        .map((item) => ({ code: item.code, label: item.label })),
    [permissionCatalog],
  );

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [data, config] = await Promise.all([listUsers(), getRolesConfiguration()]);
      setUsers(data);
      setProfiles(config.roles);
      setPermissionCatalog(config.permissionCatalog);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible cargar usuarios.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  function resetForm() {
    setName('');
    setEmail('');
    setPassword('');
    setRole('WAITER');
    setBranchId(useSessionStore.getState().user?.branchId ?? null);
    setIsActive(true);
    setPermissionMode('ROLE');
    setCustomPermissions([]);
  }

  function openCreate() {
    resetForm();
    setFirstSurname('');
    setSecondSurname('');
    setManualEmail(false);
    setSuggestion({ key: '', value: '', message: '' });
    setCreateOpen(true);
  }

  function openEdit(user: UserSummary) {
    setSelectedUser(user);
    setName(user.name);
    setEmail(user.email);
    setPassword('');
    setRole(user.role);
    setBranchId(user.branchId ?? null);
    setIsActive(user.isActive);
    setPermissionMode(user.permissionMode);
    setCustomPermissions(user.customPermissions ?? []);
    setEditOpen(true);
  }

  function openPassword(user: UserSummary) {
    setSelectedUser(user);
    setNewPassword('');
    setPasswordOpen(true);
  }

  async function handleCreate() {
    setLoading(true);
    setError(null);
    try {
      await createUser({
        name: [name, firstSurname, secondSurname].map(part => part.trim()).filter(Boolean).join(' '),
        email: loginEmail,
        password,
        role,
        branchId,
        isActive,
        permissionMode,
        customPermissions: permissionMode === 'CUSTOM' ? customPermissions : [],
      });
      setCreateOpen(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible crear el usuario.');
      setAttempt(value => value + 1);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate() {
    if (!selectedUser) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await updateUser(selectedUser.id, {
        name: name.trim(),
        role,
        branchId,
        isActive,
        permissionMode,
        customPermissions: permissionMode === 'CUSTOM' ? customPermissions : [],
      });
      setEditOpen(false);
      setSelectedUser(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible actualizar el usuario.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(user: UserSummary) {
    if (user.email.trim().toLowerCase() === PROTECTED_ADMIN_EMAIL) {
      setError('No se puede eliminar la cuenta admin@restaurante.gt.');
      return;
    }

    const confirmed = window.confirm(
      `¿Eliminar a "${user.name}" (${user.email})?\n\nEsta cuenta ya no podrá entrar. Si tenía caja, compras o inventario, esos movimientos quedan a nombre de admin@restaurante.gt.\n\nEsta acción no se puede deshacer.`,
    );
    if (!confirmed) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await deleteUser(user.id);
      if (selectedUser?.id === user.id) {
        setSelectedUser(null);
        setEditOpen(false);
        setPasswordOpen(false);
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible eliminar el usuario.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePassword() {
    if (!selectedUser) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await updateUserPassword(selectedUser.id, { password: newPassword });
      setPasswordOpen(false);
      setSelectedUser(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible actualizar la contraseña.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Usuarios"
        subtitle="Control de accesos por rol, estación y sucursal"
        action={
          <button
            type="button"
            onClick={openCreate}
            disabled={loading || !profiles.length}
            className="h-11 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 text-sm font-semibold text-amber-900 transition hover:bg-amber-300/15 dark:text-white"
          >
            Nuevo usuario
          </button>
        }
      >
        {error ? (
          <div className="mb-4 rounded-[22px] border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
            {error}
          </div>
        ) : null}

        {loading ? <p className="text-sm text-slate-600 dark:text-zinc-400">Cargando...</p> : null}

        <div className="space-y-3">
          {sortedUsers.map((user) => (
            <article key={user.id} className="rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/8 dark:bg-zinc-950/45 dark:shadow-none">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-950 dark:text-white">{user.name}</p>
                  <p className="truncate text-sm text-slate-500 dark:text-zinc-500">{user.email}</p>
                  <p className="mt-2 text-sm text-slate-700 dark:text-zinc-300">
                    {profiles.find(profile => profile.role === user.role)?.name ?? user.role} · {user.branchId ? branchLookup.get(user.branchId) ?? `Sucursal ${user.branchId}` : 'Sin sucursal'}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <StatusBadge value={user.isActive ? 'OK' : 'LOW'} />
                  <StatusBadge value={user.role} />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(user)}
                  className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:hover:bg-white/[0.06]"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => openPassword(user)}
                  className="h-10 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:hover:bg-white/[0.06]"
                >
                  Reset clave
                </button>
                {user.email.trim().toLowerCase() === PROTECTED_ADMIN_EMAIL ? null : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleDelete(user)}
                    className="h-10 rounded-2xl border border-rose-300/40 bg-rose-500/10 px-4 text-sm font-semibold text-rose-800 transition hover:bg-rose-500/15 disabled:opacity-50 dark:text-rose-100"
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </Panel>

      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6 dark:bg-black/60">
          <div className="max-h-full w-full max-w-2xl overflow-y-auto rounded-[28px] border border-slate-200 bg-white p-5 text-slate-900 shadow-[0_24px_80px_rgba(15,23,42,0.16)] dark:border-white/10 dark:bg-[#0b0b10] dark:text-white dark:shadow-none sm:p-6 lg:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Administración</p>
                <h2 className="mt-2 truncate font-display text-2xl text-slate-950 dark:text-white sm:text-3xl">Nuevo usuario</h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="h-10 w-10 rounded-2xl border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.06]"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Nombres</span>
                <input
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-amber-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
                />
              </label>

              {(['Primer apellido', 'Segundo apellido (opcional)'] as const).map((label, index) => (
                <label className="block" key={label}>
                  <span className="text-xs uppercase tracking-widest text-slate-500">{label}</span>
                  <input maxLength={100} value={index ? secondSurname : firstSurname}
                    onChange={event => (index ? setSecondSurname : setFirstSurname)(event.target.value)}
                    className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 px-4 dark:border-white/10 dark:bg-black/30 sm:h-14" />
                </label>
              ))}
              <div><label className="block">
                <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Correo</span>
                <input
                  type="email" readOnly={!manualEmail} value={loginEmail}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-amber-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
                />
              </label>
              <span role="status" className="block text-xs">{!manualEmail && (suggestion.key === suggestionKey ? suggestion.message :
                name.trim() && firstSurname.trim() ? 'Comprobando disponibilidad…' : 'Escribe nombres y primer apellido.')}</span>
              <button type="button" className="mt-1 text-xs underline" onClick={() => {
                setEmail(proposedEmail); setManualEmail(!manualEmail);
              }}>{manualEmail ? 'Usar sugerencia automática' : 'Escribir otro correo'}</button></div>

              <label className="block">
                <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Contraseña</span>
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-amber-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
                />
              </label>

              <label className="block">
                <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Rol</span>
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value as any)}
                  className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-amber-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
                >
                  {profiles.map((profile) => (
                    <option key={profile.role} value={profile.role}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Sucursal</span>
                <select
                  value={branchId ?? ''}
                  onChange={(event) => setBranchId(event.target.value ? Number(event.target.value) : null)}
                  className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-amber-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
                >
                  <option value="">Sin sucursal</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-3 rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-4 sm:col-span-2 dark:border-white/10 dark:bg-black/20">
                <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
                <span className="text-sm text-slate-700 dark:text-zinc-200">Activo</span>
              </label>

              <div className="space-y-3 rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-4 sm:col-span-2 dark:border-white/10 dark:bg-black/20">
                <label className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-700 dark:text-zinc-200">Permisos personalizados</span>
                  <input
                    type="checkbox"
                    checked={permissionMode === 'CUSTOM'}
                    onChange={(event) => setPermissionMode(event.target.checked ? 'CUSTOM' : 'ROLE')}
                  />
                </label>
                {permissionMode === 'CUSTOM' ? (
                  <>
                    <p className="text-sm text-slate-500 dark:text-zinc-500">
                      Los permisos marcados se suman a los del rol. Los cambios en Roles (por ejemplo &quot;Tomar pedido en mesa&quot;) también aplican.
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {permissionOptions.map((option) => {
                        const checked = customPermissions.includes(option.code);
                        return (
                          <label key={option.code} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(event) => {
                                setCustomPermissions((current) => {
                                  if (event.target.checked) {
                                    return [...new Set([...current, option.code])];
                                  }
                                  return current.filter((value) => value !== option.code);
                                });
                              }}
                            />
                            <span className="text-sm text-slate-700 dark:text-zinc-200">{option.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-zinc-500">
                    Usa solo los permisos del rol seleccionado (Roles). Si activas el permiso &quot;Tomar pedido en mesa&quot; en el rol Cajero, el cajero lo hereda aquí.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="h-12 rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:hover:bg-white/[0.06] sm:h-14 sm:text-base"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={loading || !name.trim() || !firstSurname.trim() || !loginEmail}
                onClick={() => void handleCreate()}
                className="h-12 rounded-2xl border border-amber-300/30 bg-amber-300/10 text-sm font-semibold text-amber-900 transition hover:bg-amber-300/15 disabled:opacity-50 dark:text-white sm:h-14 sm:text-base"
              >
                Crear
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editOpen && selectedUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6 dark:bg-black/60">
          <div className="w-full max-w-2xl rounded-[28px] border border-slate-200 bg-white p-5 text-slate-900 shadow-[0_24px_80px_rgba(15,23,42,0.16)] dark:border-white/10 dark:bg-[#0b0b10] dark:text-white dark:shadow-none sm:p-6 lg:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Administración</p>
                <h2 className="mt-2 truncate font-display text-2xl text-slate-950 dark:text-white sm:text-3xl">Editar usuario</h2>
                <p className="mt-2 truncate text-sm text-slate-600 dark:text-zinc-400">{selectedUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="h-10 w-10 rounded-2xl border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.06]"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Nombre</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-emerald-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
                />
              </label>

              <label className="block">
                <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Rol</span>
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value as any)}
                  className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-emerald-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
                >
                  {profiles.map((profile) => (
                    <option key={profile.role} value={profile.role}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Sucursal</span>
                <select
                  value={branchId ?? ''}
                  onChange={(event) => setBranchId(event.target.value ? Number(event.target.value) : null)}
                  className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-emerald-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
                >
                  <option value="">Sin sucursal</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-3 rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-4 dark:border-white/10 dark:bg-black/20">
                <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
                <span className="text-sm text-slate-700 dark:text-zinc-200">Activo</span>
              </label>

              <div className="space-y-3 rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-4 sm:col-span-2 dark:border-white/10 dark:bg-black/20">
                <label className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-700 dark:text-zinc-200">Permisos personalizados</span>
                  <input
                    type="checkbox"
                    checked={permissionMode === 'CUSTOM'}
                    onChange={(event) => setPermissionMode(event.target.checked ? 'CUSTOM' : 'ROLE')}
                  />
                </label>
                {permissionMode === 'CUSTOM' ? (
                  <>
                    <p className="text-sm text-slate-500 dark:text-zinc-500">
                      Los permisos marcados se suman a los del rol. Los cambios en Roles (por ejemplo &quot;Tomar pedido en mesa&quot;) también aplican.
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {permissionOptions.map((option) => {
                        const checked = customPermissions.includes(option.code);
                        return (
                          <label key={option.code} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(event) => {
                                setCustomPermissions((current) => {
                                  if (event.target.checked) {
                                    return [...new Set([...current, option.code])];
                                  }
                                  return current.filter((value) => value !== option.code);
                                });
                              }}
                            />
                            <span className="text-sm text-slate-700 dark:text-zinc-200">{option.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-zinc-500">
                    Usa solo los permisos del rol seleccionado (Roles). Si activas &quot;Tomar pedido en mesa&quot; en el rol Cajero, el cajero lo hereda.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="h-12 rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:hover:bg-white/[0.06] sm:h-14 sm:text-base"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleUpdate()}
                className="h-12 rounded-2xl border border-emerald-300/30 bg-emerald-500/10 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-500/15 disabled:opacity-50 dark:text-white sm:h-14 sm:text-base"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {passwordOpen && selectedUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6 dark:bg-black/60">
          <div className="w-full max-w-xl rounded-[28px] border border-slate-200 bg-white p-5 text-slate-900 shadow-[0_24px_80px_rgba(15,23,42,0.16)] dark:border-white/10 dark:bg-[#0b0b10] dark:text-white dark:shadow-none sm:p-6 lg:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Seguridad</p>
                <h2 className="mt-2 truncate font-display text-2xl text-slate-950 dark:text-white sm:text-3xl">Reset contraseña</h2>
                <p className="mt-2 truncate text-sm text-slate-600 dark:text-zinc-400">{selectedUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setPasswordOpen(false)}
                className="h-10 w-10 rounded-2xl border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.06]"
              >
                ×
              </button>
            </div>

            <label className="mt-6 block">
              <span className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Nueva contraseña</span>
              <input
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                type="password"
                className="mt-3 h-12 w-full rounded-[22px] border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-amber-300/40 dark:border-white/10 dark:bg-black/30 dark:text-white sm:h-14 sm:text-base"
              />
            </label>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPasswordOpen(false)}
                className="h-12 rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:hover:bg-white/[0.06] sm:h-14 sm:text-base"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handlePassword()}
                className="h-12 rounded-2xl border border-amber-300/30 bg-amber-300/10 text-sm font-semibold text-amber-900 transition hover:bg-amber-300/15 disabled:opacity-50 dark:text-white sm:h-14 sm:text-base"
              >
                Actualizar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
