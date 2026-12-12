import { useEffect, useState } from 'react';
import {
  cancelBooking,
  getBookingById,
  getBookings,
  getSlots,
  updateBooking
} from '../api.js';

const BOOKING_BADGES = {
  Active: 'bg-blue-50 text-blue-700 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-300'
};

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

function toLocalInputValue(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function BookingsTab({ onMutationSuccess, isAdmin }) {
  const [bookings, setBookings] = useState([]);
  const [slots, setSlots] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    customerName: '',
    vehicleNumber: '',
    slotId: '',
    startTime: '',
    endTime: '',
    status: 'Active'
  });

  const [inspectedBooking, setInspectedBooking] = useState(null);

  async function fetchData(filter = statusFilter) {
    setLoading(true);
    setError('');
    try {
      const [bookingsData, slotsData] = await Promise.all([getBookings(filter), getSlots()]);
      setBookings(bookingsData);
      setSlots(slotsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData(statusFilter);
  }, [statusFilter]);

  function startEditing(booking) {
    setEditingId(booking.id);
    setEditForm({
      customerName: booking.customerName,
      vehicleNumber: booking.vehicleNumber,
      slotId: booking.slotId?.id || booking.slotId || '',
      startTime: toLocalInputValue(booking.startTime),
      endTime: toLocalInputValue(booking.endTime),
      status: booking.status
    });
    setError('');
    setFeedback('');
  }

  async function handleSaveEdit(id) {
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await updateBooking(id, {
        customerName: editForm.customerName,
        vehicleNumber: editForm.vehicleNumber,
        slotId: editForm.slotId,
        startTime: editForm.startTime ? new Date(editForm.startTime).toISOString() : '',
        endTime: editForm.endTime ? new Date(editForm.endTime).toISOString() : '',
        status: editForm.status
      });
      setEditingId(null);
      setFeedback('Booking updated successfully.');
      await fetchData(statusFilter);
      onMutationSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCompleteBooking(id) {
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await updateBooking(id, { status: 'Completed' });
      setFeedback('Booking marked as Completed.');
      await fetchData(statusFilter);
      onMutationSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelBooking(id) {
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await cancelBooking(id);
      if (inspectedBooking?.id === id) {
        setInspectedBooking(null);
      }
      setFeedback('Booking cancelled and slot availability updated.');
      await fetchData(statusFilter);
      onMutationSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInspectBooking(id) {
    setError('');
    try {
      const detail = await getBookingById(id);
      setInspectedBooking(detail);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Manage Bookings</h2>
          <p className="text-sm text-slate-500">
            Monitor active reservations, update booking details, or cancel bookings.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 font-mono text-xs font-medium text-blue-700">
          GET /api/bookings · GET/PUT/DELETE /api/bookings/:id
        </span>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          {feedback}
        </div>
      )}

      {/* Filter & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['', 'Active', 'Completed', 'Cancelled'].map((filterValue) => {
            const label = filterValue || 'All';
            const active = statusFilter === filterValue;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStatusFilter(filterValue)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => fetchData(statusFilter)}
          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
        >
          Refresh
        </button>
      </div>

      {/* Inspected Booking Detail */}
      {inspectedBooking && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-sm">
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">
              Booking Details: {inspectedBooking.customerName} ({inspectedBooking.vehicleNumber})
            </p>
            <p className="text-slate-600">
              ID: <span className="font-mono text-xs">{inspectedBooking.id}</span> · Slot:{' '}
              {inspectedBooking.slotId?.slotNumber || 'Removed'} · Status:{' '}
              {inspectedBooking.status}
            </p>
            <p className="text-xs text-slate-500">
              {formatDateTime(inspectedBooking.startTime)} →{' '}
              {formatDateTime(inspectedBooking.endTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInspectedBooking(null)}
            className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      )}

      {/* Bookings List */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No bookings found for the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isEditing = editingId === booking.id;
            const slotLabel = booking.slotId?.slotNumber
              ? `${booking.slotId.slotNumber} (${booking.slotId.vehicleType})`
              : 'Removed Slot';

            return (
              <div
                key={booking.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                {isEditing ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Customer Name
                        </label>
                        <input
                          type="text"
                          value={editForm.customerName}
                          onChange={(e) =>
                            setEditForm({ ...editForm, customerName: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Vehicle Number
                        </label>
                        <input
                          type="text"
                          value={editForm.vehicleNumber}
                          onChange={(e) =>
                            setEditForm({ ...editForm, vehicleNumber: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Slot
                        </label>
                        <select
                          value={editForm.slotId}
                          onChange={(e) => setEditForm({ ...editForm, slotId: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        >
                          {slots.map((slot) => (
                            <option key={slot.id} value={slot.id}>
                              {slot.slotNumber} ({slot.status})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Start Time
                        </label>
                        <input
                          type="datetime-local"
                          value={editForm.startTime}
                          onChange={(e) =>
                            setEditForm({ ...editForm, startTime: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          End Time
                        </label>
                        <input
                          type="datetime-local"
                          value={editForm.endTime}
                          onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Status
                        </label>
                        <select
                          value={editForm.status}
                          onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        >
                          <option value="Active">Active</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSaveEdit(booking.id)}
                        className="cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-slate-900">
                          {booking.customerName}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                          {booking.vehicleNumber}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            BOOKING_BADGES[booking.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">
                        Slot: <span className="font-medium text-slate-800">{slotLabel}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDateTime(booking.startTime)} → {formatDateTime(booking.endTime)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleInspectBooking(booking.id)}
                        className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700"
                      >
                        Details
                      </button>
                      {isAdmin && <button
                        type="button"
                        onClick={() => startEditing(booking)}
                        className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700"
                      >
                        Edit
                      </button>}
                      {booking.status === 'Active' && (
                        <>
                          {isAdmin && <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleCompleteBooking(booking.id)}
                            className="cursor-pointer rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                          >
                            Complete
                          </button>}
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleCancelBooking(booking.id)}
                            className="cursor-pointer rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Cancel Booking
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
