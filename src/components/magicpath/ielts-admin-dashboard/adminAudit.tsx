import React, { useState } from 'react';
import { Card, Badge, PillButton } from './adminUI';
import {
  formatAuditAction,
  formatAuditTargetId,
  formatAuditTargetType,
  formatRole,
} from '@/utils/humanLabels';
type AuditLogIn = {
  createdAt?: string;
  actorName?: string;
  actorRole?: 'ADMIN' | 'GIAOVIEN' | 'SYSTEM' | 'USER' | string;
  action?: string;
  targetType?: string;
  targetId?: string;
};
type Log = {
  time: string;
  actor: string;
  role: 'ADMIN' | 'GIAOVIEN' | 'SYSTEM';
  rawAction: string;
  actionLabel: string;
  target: string;
  kind: 'create' | 'update' | 'delete';
};
const FILTERS = ['Tất cả', 'Chính sách', 'Hoa hồng', 'Lộ trình', 'Diễn đàn', 'Người dùng'];
const kindFromAction = (a: string): Log['kind'] => {
  const x = a.toUpperCase();
  if (x.includes('DELETE') || x.includes('REMOVE')) return 'delete';
  if (x.includes('CREATE') || x.includes('GRANT') || x.includes('ADJUST')) return 'create';
  return 'update';
};
const formatTime = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};
const normalizeRole = (r: string | undefined): Log['role'] => {
  if (r === 'ADMIN' || r === 'GIAOVIEN' || r === 'SYSTEM') return r;
  return 'SYSTEM';
};
export function AuditTrail({
  logs = [],
  total,
  onViewAll,
}: {
  logs?: AuditLogIn[];
  total?: number;
  onViewAll?: () => void;
}) {
  const [filter, setFilter] = useState('Tất cả');
  const data: Log[] = logs.map(l => {
    const typeLabel = formatAuditTargetType(l.targetType);
    const idLabel = l.targetId ? formatAuditTargetId(l.targetId) : '';
    const target = l.targetType
      ? idLabel
        ? `${typeLabel} · ${idLabel.length > 24 ? `${idLabel.slice(0, 24)}…` : idLabel}`
        : typeLabel
      : '—';
    return {
      time: formatTime(l.createdAt),
      actor: l.actorName ?? '—',
      role: normalizeRole(l.actorRole),
      rawAction: l.action ?? '',
      actionLabel: formatAuditAction(l.action),
      target,
      kind: kindFromAction(l.action ?? ''),
    };
  });
  const rows = data.filter(l => {
    if (filter === 'Tất cả') return true;
    if (filter === 'Chính sách') return l.rawAction.includes('POLICY');
    if (filter === 'Hoa hồng') return l.rawAction.includes('COMMISSION');
    if (filter === 'Lộ trình') return l.rawAction.includes('STUDY_PLANNER');
    if (filter === 'Diễn đàn') return l.rawAction.includes('FORUM');
    if (filter === 'Người dùng') return l.rawAction.includes('USER');
    return true;
  });
  const empty = data.length === 0;
  const totalCount = typeof total === 'number' && total > data.length ? total : null;
  return <Card>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">📜</span>
            <h2 className="text-lg font-extrabold text-[#1e1b4b]">Nhật ký hoạt động gần đây</h2>
          </div>
          <p className="text-xs text-[#64748b] font-medium">Theo dõi các thay đổi cấu hình và thao tác quản trị</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filter === f ? 'bg-[#6366f1] text-white shadow-[0_2px_0_#4338ca]' : 'bg-[#f1f1f6] text-[#64748b] hover:bg-[#e6e6ed]'}`}>
              {f}
            </button>)}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-[10px] font-bold uppercase tracking-wide text-[#64748b] border-b-2 border-[#e6e6ed]">
              <th className="py-2 pr-3">Thời gian</th>
              <th className="py-2 pr-3">Người thực hiện</th>
              <th className="py-2 pr-3">Hành động</th>
              <th className="py-2 pr-3">Mục thay đổi</th>
              <th className="py-2">Loại</th>
            </tr>
          </thead>
          <tbody>
            {empty ? <tr>
                <td colSpan={5} className="py-12 text-center text-[#94a3b8] font-bold">
                  Chưa có nhật ký nào.
                </td>
              </tr> : rows.length === 0 ? <tr>
                <td colSpan={5} className="py-10 text-center text-[#94a3b8] font-bold">
                  Không có hoạt động nào thuộc mục "{filter}" trong {data.length} bản ghi gần nhất.
                </td>
              </tr> : rows.map((l, i) => <tr key={i} className="border-b border-[#f1f1f6] hover:bg-[#f8f8fc] transition-colors">
                <td className="py-2.5 pr-3 text-xs font-bold text-[#64748b] whitespace-nowrap">{l.time}</td>
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[#1e1b4b]">{l.actor}</span>
                    <Badge tone={l.role === 'ADMIN' ? 'coral' : l.role === 'GIAOVIEN' ? 'cyan' : 'slate'}>
                      {formatRole(l.role)}
                    </Badge>
                  </div>
                </td>
                <td className="py-2.5 pr-3">
                  <span className="text-xs font-bold text-[#4338ca] bg-[#eef2ff] px-2.5 py-0.5 rounded-md">
                    {l.actionLabel}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-sm text-[#64748b] font-medium whitespace-nowrap">{l.target}</td>
                <td className="py-2.5">
                  <Badge tone={l.kind === 'create' ? 'green' : l.kind === 'delete' ? 'red' : 'amber'}>
                    {l.kind === 'create' ? 'Tạo' : l.kind === 'delete' ? 'Xóa' : 'Sửa'}
                  </Badge>
                </td>
              </tr>)}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs font-medium text-[#64748b]">
          Hiển thị {rows.length} / {data.length} gần nhất
          {totalCount ? ` · Tổng ${totalCount.toLocaleString('vi-VN')} bản ghi` : ''}
        </span>
        <PillButton variant="ghost" size="sm" onClick={onViewAll}>
          Xem tất cả →
        </PillButton>
      </div>
    </Card>;
}