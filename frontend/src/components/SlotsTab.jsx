import { useEffect, useState } from 'react';
import { createSlot, deleteSlot, getSlotById, getSlots, updateSlot } from '../api.js';

const STATUS_BADGES = {
  Available: 'bg-blue-50 text-blue-700 border-blue-200',
  Reserved: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Occupied: 'bg-slate-100 text-slate-700 border-slate-300'
};

export default function SlotsTab({ onSelectSlotToBook, onMutationSuccess, isAdmin }) {
  const [slots, setSlots] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Add slot form state
  const [slotNumber, setSlotNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const [status, setStatus] = useState('Available');

  // Edit slot state
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ slotNumber: '', vehicleType: '', status: 'Available' });

  // Inspected slot details via GET /api/slots/:id
  const [inspectedSlot, setInspectedSlot] = useState(null);

  async function fetchSlots(filter = statusFilter) {
    setLoading(true);
    setError('');
    try {
      const data = await getSlots(filter);
      setSlots(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSlots(statusFilter);
  }, [statusFilter]);

  async function handleCreateSlot(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFeedback('');

    try {
      await createSlot({ slotNumber, vehicleType, status });
      setSlotNumber('');
      setVehicleType('Car');
      setStatus('Available');
      setFeedback('Parking slot added successfully.');
      await fetchSlots(statusFilter);
      onMutationSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function startEditing(slot) {
    setEditingId(slot.id);
    setEditForm({
      slotNumber: slot.slotNumber,
      vehicleType: slot.vehicleType,
      status: slot.status
    });
    setError('');
    setFeedback('');
  }

  async function handleUpdateSlot(id) {
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await updateSlot(id, editForm);
      setEditingId(null);
      setFeedback('Parking slot updated.');
      await fetchSlots(statusFilter);
      onMutationSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteSlot(id) {
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await deleteSlot(id);
      if (inspectedSlot?.id === id) {
        setInspectedSlot(null);
      }
      setFeedback('Parking slot deleted.');
      await fetchSlots(statusFilter);
      onMutationSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInspectSlot(id) {
    setError('');
    try {
      const detail = await getSlotById(id);
      setInspectedSlot(detail);
    } catch (err) {
      setError(err.message);
    }
  }

  const availableCount = slots.filter((s) => s.status === 'Available').length;
  const reservedCount = slots.filter((s) => s.status === 'Reserved').length;
  const occupiedCount = slots.filter((s) => s.status === 'Occupied').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Parking Slots</h2>
          <p className="text-sm text-slate-500">
            View live slot availability or add, update, and remove parking spaces.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 font-mono text-xs font-medium text-blue-700">
          GET /api/slots · GET/PUT/DELETE /api/slots/:id · POST /api/slots
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Shown Slots</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{slots.length}</p>
        </div>
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-blue-700">Available</p>
          <p className="mt-1 text-2xl font-bold text-blue-700">{availableCount}</p>
        </div>
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-indigo-700">Reserved</p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">{reservedCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Occupied</p>
          <p className="mt-1 text-2xl font-bold text-slate-800">{occupiedCount}</p>
        </div>
      </div>

      {/* Alerts */}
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

      {/* Add Parking Slot Form */}
      {isAdmin && (
      <form
        onSubmit={handleCreateSlot}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-700">
          Add New Parking Slot
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Slot Number</label>
            <input
              type="text"
              placeholder="e.g. A-101"
              value={slotNumber}
              onChange={(e) => setSlotNumber(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Vehicle Type</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
            >
              <option value="Car">Car</option>
              <option value="Bike">Bike</option>
              <option value="SUV">SUV</option>
              <option value="EV">EV</option>
              <option value="Truck">Truck</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Initial Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
            >
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Reserved">Reserved</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Add Slot'}
            </button>
          </div>
        </div>
      </form>
      )}

      {/* Filter & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['', 'Available', 'Reserved', 'Occupied'].map((filterValue) => {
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
          onClick={() => fetchSlots(statusFilter)}
          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
        >
          Refresh
        </button>
      </div>

      {/* Inspected Slot Drawer */}
      {inspectedSlot && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-sm">
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">
              Slot Details: {inspectedSlot.slotNumber}
            </p>
            <p className="text-slate-600">
              ID: <span className="font-mono text-xs">{inspectedSlot.id}</span> · Vehicle:{' '}
              {inspectedSlot.vehicleType} · Status: {inspectedSlot.status}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInspectedSlot(null)}
            className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      )}

      {/* Slots Table */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading parking slots...
        </div>
      ) : slots.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No parking slots found. Add one using the form above.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Slot Number</th>
                <th className="px-4 py-3">Vehicle Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {slots.map((slot) => {
                const isEditing = editingId === slot.id;
                return (
                  <tr key={slot.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editForm.slotNumber}
                          onChange={(e) =>
                            setEditForm({ ...editForm, slotNumber: e.target.value })
                          }
                          className="w-28 rounded border border-slate-300 px-2 py-1 text-sm"
                        />
                      ) : (
                        slot.slotNumber
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {isEditing ? (
                        <select
                          value={editForm.vehicleType}
                          onChange={(e) =>
                            setEditForm({ ...editForm, vehicleType: e.target.value })
                          }
                          className="rounded border border-slate-300 px-2 py-1 text-sm"
                        >
                          <option value="Car">Car</option>
                          <option value="Bike">Bike</option>
                          <option value="SUV">SUV</option>
                          <option value="EV">EV</option>
                          <option value="Truck">Truck</option>
                        </select>
                      ) : (
                        slot.vehicleType
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <select
                          value={editForm.status}
                          onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                          className="rounded border border-slate-300 px-2 py-1 text-sm"
                        >
                          <option value="Available">Available</option>
                          <option value="Occupied">Occupied</option>
                          <option value="Reserved">Reserved</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            STATUS_BADGES[slot.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {slot.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleUpdateSlot(slot.id)}
                              className="cursor-pointer rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            {slot.status === 'Available' && onSelectSlotToBook && (
                              <button
                                type="button"
                                onClick={() => onSelectSlotToBook(slot.id)}
                                className="cursor-pointer rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
                              >
                                Book
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleInspectSlot(slot.id)}
                              className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700"
                            >
                              Details
                            </button>
                            {isAdmin && <button
                              type="button"
                              onClick={() => startEditing(slot)}
                              className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700"
                            >
                              Edit
                            </button>}
                            {isAdmin && <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleDeleteSlot(slot.id)}
                              className="cursor-pointer rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              Delete
                            </button>}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
