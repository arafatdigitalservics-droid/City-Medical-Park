import React from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { AppointmentStatus } from '../types';

export const StatusLabel: React.FC<{ status: AppointmentStatus | string }> = ({ status }) => {
  switch (status) {
    case AppointmentStatus.APPROVED:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Approved
        </span>
      );
    case AppointmentStatus.RESCHEDULED:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700">
          <CalendarClock className="w-3.5 h-3.5 shrink-0" />
          Rescheduled
        </span>
      );
    case AppointmentStatus.COMPLETED:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Completed
        </span>
      );
    case AppointmentStatus.CANCELLATION_REQUESTED:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          Cancellation Requested
        </span>
      );
    case AppointmentStatus.CANCELLED:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          Cancelled
        </span>
      );
    case AppointmentStatus.REJECTED:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          Declined
        </span>
      );
    case AppointmentStatus.PENDING:
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          Pending Approval
        </span>
      );
  }
};
