'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { ShieldCheck, Users } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ROLES, ROLE_LABELS, type Role } from '@/lib/types';
import { formatDateTime, initials, timeAgo } from '@/lib/utils';

const ROLE_HELP: Record<Role, string> = {
  owner: 'Everything, including billing and deleting the workspace.',
  admin: 'Everything except billing. Can change roles.',
  manager: 'Products, suppliers, purchase orders, stocktakes and corrections.',
  staff: 'Posts stock movements and counts stock. Cannot change the catalogue.',
  viewer: 'Reads everything, changes nothing.',
};

export default function TeamPage() {
  const { state, updateMemberRole, canManage } = useSp();
  const isOwnerOrAdmin = state.me?.role === 'owner' || state.me?.role === 'admin';

  const change = async (id: string, role: Role) => {
    const res = await updateMemberRole(id, role);
    if (res.error) { toast.error('Role not changed', { description: res.error }); return; }
    toast.success('Role updated', { description: `Now ${ROLE_LABELS[role].toLowerCase()}.` });
  };

  return (
    <div>
      <PageHeader
        title="Team & roles"
        description="Who can see and change what. Roles are enforced in the database, not just hidden in the interface."
      />

      <div className="lf-card">
        <div className="flex items-center gap-2 px-5 pt-4">
          <Users className="h-4 w-4 text-slate-400" />
          <h2 className="text-[14px] font-semibold text-navy-800">Members</h2>
          <Badge variant="muted">{state.profiles.length}</Badge>
        </div>
        <Table className="mt-2">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Person</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="pr-5">Can</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.profiles.map((member) => (
              <TableRow key={member.id}>
                <TableCell className="pl-5">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-7 w-7"><AvatarFallback style={{ backgroundColor: member.colour }}>{initials(member.name)}</AvatarFallback></Avatar>
                    <div>
                      <p className="text-[12px] font-medium text-navy-800">{member.name}{member.id === state.me?.id ? ' (you)' : ''}</p>
                      <p className="text-[10px] capitalize text-slate-400">{member.status}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-[12px] text-slate-600">{member.email}</TableCell>
                <TableCell>
                  {isOwnerOrAdmin && member.id !== state.me?.id ? (
                    <select
                      value={member.role}
                      onChange={(e) => change(member.id, e.target.value as Role)}
                      className="h-8 rounded-lg border border-slate-200 px-2 text-[12px]"
                    >
                      {ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                    </select>
                  ) : (
                    <Badge variant={member.role === 'owner' ? 'navy' : member.role === 'viewer' ? 'muted' : 'default'}>{ROLE_LABELS[member.role]}</Badge>
                  )}
                </TableCell>
                <TableCell className="pr-5 text-[11px] text-slate-500">{ROLE_HELP[member.role]}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!canManage && <p className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">You can view the team but not change roles with your current role.</p>}
      </div>

      <div className="lf-card mt-4">
        <div className="flex items-center gap-2 px-5 pt-4">
          <ShieldCheck className="h-4 w-4 text-slate-400" />
          <h2 className="text-[14px] font-semibold text-navy-800">Audit log</h2>
        </div>
        <p className="px-5 text-[11px] text-slate-500">Workspace events that are not stock movements: seed runs, received orders, completed counts.</p>
        <Table className="mt-2">
          <TableHeader><TableRow><TableHead className="pl-5">When</TableHead><TableHead>Action</TableHead><TableHead>Target</TableHead><TableHead className="pr-5">Detail</TableHead></TableRow></TableHeader>
          <TableBody>
            {state.audit.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="pl-5 text-[11px] text-slate-500" title={formatDateTime(row.createdAt)}>{timeAgo(row.createdAt)}</TableCell>
                <TableCell><Badge variant="outline">{row.action}</Badge></TableCell>
                <TableCell className="text-[12px] text-navy-800">{row.target}</TableCell>
                <TableCell className="pr-5 text-[11px] text-slate-500">{row.detail}</TableCell>
              </TableRow>
            ))}
            {state.audit.length === 0 && <TableRow><TableCell colSpan={4} className="py-8 text-center text-[12px] text-slate-400">No audit entries yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
