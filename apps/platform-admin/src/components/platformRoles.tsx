import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Alert, Button, TableBody, TableHeader, TableRow, cn } from "@store-builder/ui";
import type { AdminPlatformAdmin, AdminPlatformRole, AdminRolesResponse } from "@store-builder/api-client";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { TextAreaField, TextField } from "@/components/forms";
import { Modal } from "@/components/Modal";
import { Panel, Table, Td, Th } from "@/components/Panel";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import * as adminApi from "@/lib/adminApi";
import { getErrorMessage } from "@/lib/errors";
import { P, permissionLabel, permissionSummary, withPermission, withinReach } from "@/lib/permissions";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    permissions: "Permissions",
    title: "Roles",
    description:
      "A role is a name and a starting set of permissions. Changing a custom role reaches everyone holding it on their next request.",
    newRole: "New role",
    role: "Role",
    accounts: "Accounts",
    actions: "Actions",
    builtIn: "Built in",
    edit: "Edit",
    deleteNamed: "Delete {name}",
    created: "Role {name} created.",
    updated: "Role {name} updated.",
    deleteTitle: "Delete the {name} role?",
    deleteHelp: "No account holds it, so nobody loses access.",
    deleteRole: "Delete role",
    deleted: "Role {name} deleted.",
    editTitle: "Edit the {name} role",
    holders: "Accounts holding this role: {n}.",
    giveIt: "Give it to someone from Grant access, or from Edit on their row.",
    cancel: "Cancel",
    saving: "Saving…",
    save: "Save",
    create: "Create role",
    name: "Name",
    fDescription: "Description",
  },
  ar: {
    permissions: "الصلاحيات",
    title: "الأدوار",
    description: "الدور اسم ومجموعة صلاحيات أولية. تغيير دور مخصص يصل إلى كل من يحمله مع طلبه التالي.",
    newRole: "دور جديد",
    role: "الدور",
    accounts: "الحسابات",
    actions: "الإجراءات",
    builtIn: "أساسي",
    edit: "تعديل",
    deleteNamed: "حذف {name}",
    created: "أُنشئ الدور {name}.",
    updated: "تم تحديث الدور {name}.",
    deleteTitle: "حذف الدور {name}؟",
    deleteHelp: "لا يحمله أي حساب، فلن يفقد أحد صلاحيته.",
    deleteRole: "حذف الدور",
    deleted: "تم حذف الدور {name}.",
    editTitle: "تعديل الدور {name}",
    holders: "عدد الحسابات التي تحمل هذا الدور: {n}.",
    giveIt: "امنحه لشخص من زر منح الصلاحية، أو من زر التعديل في صفه.",
    cancel: "إلغاء",
    saving: "جارٍ الحفظ…",
    save: "حفظ",
    create: "إنشاء الدور",
    name: "الاسم",
    fDescription: "الوصف",
  },
} satisfies Messages;

/**
 * The tick list of permissions, for a role and for one account. Only `keys` are
 * offered; ticking an edit key ticks the key that opens its page (lib/permissions).
 */
export function PermissionPicker({
  keys,
  value,
  disabled = false,
  onChange,
}: {
  keys: string[];
  value: string[];
  disabled?: boolean;
  onChange: (next: string[]) => void;
}) {
  const tx = useT(STRINGS);
  return (
    <fieldset disabled={disabled} className={cn("grid gap-2 sm:grid-cols-2", disabled && "opacity-60")}>
      <legend className="sr-only">{tx.permissions}</legend>
      {keys.map((key) => (
        <label key={key} className="flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={value.includes(key)}
            onChange={(e) => onChange(withPermission(value, key, e.target.checked))}
          />
          <span>{permissionLabel(key)}</span>
        </label>
      ))}
    </fieldset>
  );
}

/**
 * The roles the console offers: the three seeded ones, which are fixed, and the
 * custom ones. Saving a custom role changes the accounts holding it (the API
 * adds and removes the keys that changed), so a person can't edit one they
 * hold themselves, and a role with accounts on it can't be deleted. Mirrors the
 * API: a role with a key the viewer doesn't hold, or with an account above them
 * on it, offers them nothing.
 */
export function RolesPanel({
  roles,
  admins,
  onChanged,
}: {
  roles: AdminRolesResponse;
  admins: AdminPlatformAdmin[];
  onChanged: () => void;
}) {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { user, can } = useAuth();
  const canManage = can(P.ADMINS_MANAGE);
  const [editing, setEditing] = useState<AdminPlatformRole | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminPlatformRole | null>(null);
  const roleWithinReach = (role: AdminPlatformRole) =>
    !role.builtIn &&
    role.defaultPermissions.every((key) => can(key)) &&
    admins.filter((a) => a.role === role.key).every((a) => withinReach(can, a));

  return (
    <Panel
      title={tx.title}
      description={tx.description}
      className="mt-6"
      actions={
        canManage && (
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus /> {tx.newRole}
          </Button>
        )
      }
      flush
    >
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <Th>{tx.role}</Th>
            <Th>{tx.permissions}</Th>
            <Th className="text-end">{tx.accounts}</Th>
            {canManage && (
              <Th className="text-end">
                <span className="sr-only">{tx.actions}</span>
              </Th>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.roles.map((role) => (
            <TableRow key={role.key}>
              <Td>
                <span className="font-medium">{role.name}</span>
                {role.builtIn && (
                  <StatusBadge tone="neutral" className="ms-2">
                    {tx.builtIn}
                  </StatusBadge>
                )}
                {role.description && <span className="block text-xs text-ink-soft">{role.description}</span>}
              </Td>
              <Td className="text-sm">
                <span title={role.defaultPermissions.map(permissionLabel).join("\n")}>{permissionSummary(role.defaultPermissions)}</span>
              </Td>
              <Td className="tabular text-end">{role.holders}</Td>
              {canManage && (
                <Td className="text-end whitespace-nowrap">
                  {roleWithinReach(role) && user?.platformRole !== role.key && (
                    <Button size="sm" variant="ghost" onClick={() => setEditing(role)}>
                      <Pencil /> {tx.edit}
                    </Button>
                  )}
                  {roleWithinReach(role) && role.holders === 0 && (
                    <Button size="icon-sm" variant="ghost" aria-label={fmt(tx.deleteNamed, { name: role.name })} onClick={() => setDeleting(role)}>
                      <Trash2 className="text-danger" />
                    </Button>
                  )}
                </Td>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {editing && (
        <RoleModal
          role={editing === "new" ? null : editing}
          allKeys={roles.permissions}
          onClose={() => setEditing(null)}
          onSaved={(saved, created) => {
            toast.success(created ? fmt(tx.created, { name: saved.name }) : fmt(tx.updated, { name: saved.name }));
            setEditing(null);
            onChanged();
          }}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title={fmt(tx.deleteTitle, { name: deleting?.name ?? "" })}
        description={tx.deleteHelp}
        confirmLabel={tx.deleteRole}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await adminApi.deleteRole(deleting.key);
          toast.success(fmt(tx.deleted, { name: deleting.name }));
          setDeleting(null);
          onChanged();
        }}
      />
    </Panel>
  );
}

function RoleModal({
  role,
  allKeys,
  onClose,
  onSaved,
}: {
  role: AdminPlatformRole | null;
  allKeys: string[];
  onClose: () => void;
  onSaved: (role: AdminPlatformRole, created: boolean) => void;
}) {
  const tx = useT(STRINGS);
  const { can } = useAuth();
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [permissions, setPermissions] = useState<string[]>(role?.defaultPermissions ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // What the API lets this person hand out: what they hold.
  const offered = allKeys.filter((key) => can(key));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = { name: name.trim(), description: description.trim() || null, permissions };
    try {
      if (role) onSaved(await adminApi.updateRole(role.key, payload), false);
      else onSaved(await adminApi.createRole(payload), true);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={role ? fmt(tx.editTitle, { name: role.name }) : tx.newRole}
      description={role ? fmt(tx.holders, { n: role.holders }) : tx.giveIt}
      className="max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="role-form" disabled={busy || name.trim().length < 2}>
            {busy ? tx.saving : role ? tx.save : tx.create}
          </Button>
        </>
      }
    >
      <form id="role-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <TextField label={tx.name} required minLength={2} maxLength={100} autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <TextAreaField label={tx.fDescription} rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
        <PermissionPicker keys={offered} value={permissions} onChange={setPermissions} />
      </form>
    </Modal>
  );
}
