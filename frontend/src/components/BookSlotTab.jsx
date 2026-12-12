import { useEffect, useState } from 'react';
import { createBooking, getSlots } from '../api.js';

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export default function BookSlotTab({ preselectedSlotId, onBookingCreated }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [slotId, setSlotId] = useState(preselectedSlotId || '');
  const [customerName, setCustomerName] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [startTime, setStartTime] = useState(() => toLocalDateTimeInput(new Date()));
  const [endTime, setEndTime] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 2 * 60 * 60 * 1000))
  );

  async function fetchSlots() {
    setLoading(true);
    setError('');
    try {
      const data = await getSlots();
      setSlots(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSlots();
  }, []);

  useEffect(() => {
    if (preselectedSlotId) {
      setSlotId(preselectedSlotId);
    }
  }, [preselectedSlotId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFeedback('');

    try {
      const created = await createBooking({
        customerName,
        vehicleNumber,
        slotId,
        startTime: startTime ? new Date(startTime).toISOString() : '',
        endTime: endTime ? new Date(endTime).toISOString() : ''
      });

      setCustomerName('');
      setVehicleNumber('');
      setSlotId('');
      setFeedback(
        `Booking confirmed for ${created.customerName} on slot ${
          created.slotId?.slotNumber || created.slotId
        }.`
      );
      await fetchSlots();
      onBookingCreated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const availableSlots = slots.filter((s) => s.status === 'Available');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Book a Parking Slot</h2>
          <p className="text-sm text-slate-500">
            Select an available slot and enter your reservation details.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 font-mono text-xs font-medium text-blue-700">
          GET /api/slots · POST /api/bookings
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Slot Picker Grid */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
              Slot Availability ({availableSlots.length} Available)
            </h3>
            <button
              type="button"
              onClick={fetchSlots}
              className="cursor-pointer text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-slate-500">Loading slots...</p>
          ) : slots.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No parking slots exist yet. Add slots in the Parking Slots tab first.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
              {slots.map((slot) => {
                const isAvailable = slot.status === 'Available';
                const isSelected = slotId === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSlotId(slot.id)}
                    className={`cursor-pointer rounded-lg border p-3 text-left transition ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200'
                        : isAvailable
                          ? 'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40'
                          : 'border-slate-200 bg-slate-50 opacity-75 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-900">{slot.slotNumber}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          isAvailable
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {slot.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{slot.vehicleType}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Booking Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3"
        >
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Reservation Details
          </h3>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Parking Slot</label>
            <select
              value={slotId}
              onChange={(e) => setSlotId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
              required
            >
              <option value="">-- Select a parking slot --</option>
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.slotNumber} ({slot.vehicleType}) — {slot.status}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Only Available slots can be booked; booking sets the slot status to Reserved.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Customer Name
              </label>
              <input
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Vehicle Number
              </label>
              <input
                type="text"
                placeholder="e.g. MH12AB1234"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Start Time</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">End Time</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Creating Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
