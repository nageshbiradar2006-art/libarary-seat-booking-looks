const STORAGE_KEY = 'rljit_library_booking_v1';

const TIME_SLOTS = [
  '08:00 - 10:00',
  '10:00 - 12:00',
  '12:00 - 14:00',
  '14:00 - 16:00',
  '16:00 - 18:00',
];

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildInitialSeats() {
  const seats = [];
  for (let i = 1; i <= 12; i += 1) {
    seats.push({
      id: `A${i}`,
      zone: 'Quiet Study',
      features: i % 3 === 0 ? 'Window • Quiet Desk' : 'Quiet Desk',
      maintenance: false,
    });
  }
  for (let i = 1; i <= 12; i += 1) {
    seats.push({
      id: `B${i}`,
      zone: 'Power & Tech',
      features: i % 2 === 0 ? 'Power Socket • Lamp' : 'Power Socket',
      maintenance: false,
    });
  }
  return seats;
}

function buildSeedBookings(today) {
  return [
    {
      id: 'BK-1001',
      seatId: 'A3',
      studentName: 'Mohammed Farhan.A',
      studentUsn: '1RL24CS075',
      date: today,
      slot: '10:00 - 12:00',
      status: 'Occupied',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'BK-1002',
      seatId: 'A7',
      studentName: 'Mohamed Suhaib.Z',
      studentUsn: '1RL24CS074',
      date: today,
      slot: '10:00 - 12:00',
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'BK-1003',
      seatId: 'B2',
      studentName: 'Nivas',
      studentUsn: '1RL24CS083',
      date: today,
      slot: '10:00 - 12:00',
      status: 'Occupied',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'BK-1004',
      seatId: 'B5',
      studentName: 'Ananya K',
      studentUsn: '1RL24CS014',
      date: today,
      slot: '12:00 - 14:00',
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'BK-1005',
      seatId: 'A1',
      studentName: 'Rahul S',
      studentUsn: '1RL24CS091',
      date: today,
      slot: '14:00 - 16:00',
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    },
  ];
}

function createDefaultState() {
  const today = getTodayISO();
  return {
    currentUser: { name: 'Nageshwar', usn: '1RL24CS082' },
    seats: buildInitialSeats(),
    bookings: buildSeedBookings(today),
    nextId: 1006,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed.seats || !parsed.bookings || !parsed.currentUser) {
      return createDefaultState();
    }
    return parsed;
  } catch {
    return createDefaultState();
  }
}

let state = loadState();
let selectedSeatId = null;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// DOM References
const dateInput = document.getElementById('booking-date');
const slotSelect = document.getElementById('booking-slot');
const zoneSelect = document.getElementById('zone-filter');
const seatMapContainer = document.getElementById('seat-map-container');
const noSeatSelected = document.getElementById('no-seat-selected');
const seatDetailsPanel = document.getElementById('seat-details-panel');
const confirmBookingBtn = document.getElementById('confirm-booking-btn');

const statusBanner = document.getElementById('status-banner');
const statusBannerBadge = document.getElementById('status-banner-badge');
const statusBannerText = document.getElementById('status-banner-text');

const authModal = document.getElementById('auth-modal');
const authForm = document.getElementById('auth-form');
const authNameInput = document.getElementById('auth-name');
const authUsnInput = document.getElementById('auth-usn');

function showBanner(type, badgeLabel, message) {
  statusBanner.className = `status-banner ${type}`;
  statusBannerBadge.textContent = badgeLabel;
  statusBannerText.textContent = message;
  statusBanner.classList.remove('hidden');
}

function hideBanner() {
  statusBanner.classList.add('hidden');
}

function isActiveStatus(status) {
  return status === 'Confirmed' || status === 'Occupied';
}

function findSeatBooking(seatId, date, slot) {
  return state.bookings.find(
    (b) => b.seatId === seatId && b.date === date && b.slot === slot && isActiveStatus(b.status)
  );
}

function findUserSlotBooking(usn, date, slot) {
  return state.bookings.find(
    (b) => b.studentUsn.toLowerCase() === usn.toLowerCase() && b.date === date && b.slot === slot && isActiveStatus(b.status)
  );
}

function getSeatState(seat, date, slot) {
  if (seat.maintenance) return { status: 'maintenance', booking: null };
  const booking = findSeatBooking(seat.id, date, slot);
  if (!booking) return { status: 'available', booking: null };
  return {
    status: booking.status === 'Occupied' ? 'occupied' : 'booked',
    booking,
  };
}

function renderUserHeader() {
  const { name, usn } = state.currentUser;
  document.getElementById('user-name').textContent = name;
  document.getElementById('user-usn').textContent = usn;
  document.getElementById('user-avatar').textContent = name.trim().charAt(0).toUpperCase() || 'S';

  const myCount = state.bookings.filter(
    (b) => b.studentUsn.toLowerCase() === usn.toLowerCase() && isActiveStatus(b.status)
  ).length;
  document.getElementById('my-bookings-count').textContent = myCount;
}

function renderSeatMap() {
  const date = dateInput.value;
  const slot = slotSelect.value;
  const zoneFilter = zoneSelect.value;

  const zones = zoneFilter === 'all' ? ['Quiet Study', 'Power & Tech'] : [zoneFilter];
  seatMapContainer.innerHTML = '';

  let availableCount = 0;
  let bookedCount = 0;
  let occupiedCount = 0;

  state.seats.forEach((seat) => {
    const info = getSeatState(seat, date, slot);
    if (info.status === 'available') availableCount += 1;
    if (info.status === 'booked') bookedCount += 1;
    if (info.status === 'occupied') occupiedCount += 1;
  });

  document.getElementById('stat-available').textContent = availableCount;
  document.getElementById('stat-booked').textContent = bookedCount;
  document.getElementById('stat-occupied').textContent = occupiedCount;

  zones.forEach((zoneName) => {
    const block = document.createElement('div');
    const zoneSeats = state.seats.filter((s) => s.zone === zoneName);
    const freeInZone = zoneSeats.filter((s) => getSeatState(s, date, slot).status === 'available').length;

    const heading = document.createElement('h4');
    heading.className = 'zone-block-title';
    heading.innerHTML = `<span>${zoneName}</span><span class="muted">${freeInZone} / ${zoneSeats.length} free</span>`;
    block.appendChild(heading);

    const grid = document.createElement('div');
    grid.className = 'seat-grid';

    zoneSeats.forEach((seat) => {
      const info = getSeatState(seat, date, slot);
      const isSelected = selectedSeatId === seat.id && info.status === 'available';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `seat-btn ${isSelected ? 'selected' : info.status}`;
      btn.setAttribute('aria-label', `Seat ${seat.id}, ${info.status}`);

      let tagLabel = 'Free';
      if (isSelected) tagLabel = 'Selected';
      else if (info.status === 'booked') tagLabel = 'Booked';
      else if (info.status === 'occupied') tagLabel = 'In Use';
      else if (info.status === 'maintenance') tagLabel = 'Disabled';

      btn.innerHTML = `<span class="seat-id">${seat.id}</span><span class="seat-tag">${tagLabel}</span>`;
      btn.addEventListener('click', () => handleSeatClick(seat, info));
      grid.appendChild(btn);
    });

    block.appendChild(grid);
    seatMapContainer.appendChild(block);
  });

  renderBookingSummary();
}

function handleSeatClick(seat, info) {
  if (info.status === 'maintenance') {
    showBanner('error', 'Unavailable', `Seat ${seat.id} is currently disabled for maintenance.`);
    return;
  }

  if (info.status === 'booked' || info.status === 'occupied') {
    showBanner(
      'error',
      'Rejected',
      `Seat ${seat.id} is already reserved by ${info.booking.studentName} (${info.booking.studentUsn}) for ${slotSelect.value}. Double booking blocked.`
    );
    return;
  }

  selectedSeatId = seat.id;
  hideBanner();
  renderSeatMap();
}

function renderBookingSummary() {
  const date = dateInput.value;
  const slot = slotSelect.value;
  const seat = state.seats.find((s) => s.id === selectedSeatId);

  if (!seat || getSeatState(seat, date, slot).status !== 'available') {
    selectedSeatId = null;
    noSeatSelected.classList.remove('hidden');
    seatDetailsPanel.classList.add('hidden');
    return;
  }

  noSeatSelected.classList.add('hidden');
  seatDetailsPanel.classList.remove('hidden');

  document.getElementById('summary-seat-id').textContent = seat.id;
  document.getElementById('summary-seat-zone').textContent = seat.zone;
  document.getElementById('summary-seat-features').textContent = seat.features;
  document.getElementById('summary-student').textContent = `${state.currentUser.name} (${state.currentUser.usn})`;
  document.getElementById('summary-date').textContent = date;
  document.getElementById('summary-slot').textContent = slot;
  document.getElementById('summary-status').textContent = 'Available';
}

function handleConfirmBooking() {
  if (!selectedSeatId) return;
  const date = dateInput.value;
  const slot = slotSelect.value;
  const seat = state.seats.find((s) => s.id === selectedSeatId);

  if (!seat || seat.maintenance) {
    showBanner('error', 'Rejected', 'Selected seat is unavailable.');
    return;
  }

  // Clash check 1: Prevent double booking of the same seat
  const seatClash = findSeatBooking(seat.id, date, slot);
  if (seatClash) {
    showBanner('error', 'Rejected', `Seat ${seat.id} was already reserved for ${slot}.`);
    renderSeatMap();
    return;
  }

  // Clash check 2: Prevent same student holding multiple seats in the same time slot
  const userClash = findUserSlotBooking(state.currentUser.usn, date, slot);
  if (userClash) {
    showBanner(
      'error',
      'Rejected',
      `You already hold seat ${userClash.seatId} on ${date} (${slot}). Cancel it first in My Bookings to switch seats.`
    );
    return;
  }

  const booking = {
    id: `BK-${state.nextId}`,
    seatId: seat.id,
    studentName: state.currentUser.name,
    studentUsn: state.currentUser.usn,
    date,
    slot,
    status: 'Confirmed',
    createdAt: new Date().toISOString(),
  };

  state.nextId += 1;
  state.bookings.unshift(booking);
  selectedSeatId = null;
  saveState();

  showBanner(
    'success',
    'Confirmed',
    `Seat ${booking.seatId} booked for ${booking.date} (${booking.slot}). Booking ID: ${booking.id}.`
  );
  renderAll();
}

function updateBookingStatus(bookingId, newStatus, noticeMessage) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return;
  booking.status = newStatus;
  saveState();
  if (noticeMessage) {
    const type = newStatus === 'Occupied' ? 'success' : 'info';
    showBanner(type, newStatus, noticeMessage);
  }
  renderAll();
}

function renderMyBookings() {
  const container = document.getElementById('my-bookings-list');
  const usn = state.currentUser.usn.toLowerCase();
  const mine = state.bookings.filter((b) => b.studentUsn.toLowerCase() === usn);

  if (mine.length === 0) {
    container.innerHTML = `
      <div class="card empty-selection">
        <p>No bookings found for <strong>${state.currentUser.name} (${state.currentUser.usn})</strong>.</p>
        <p class="muted small">Go to "Book a Seat" to reserve your study spot.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = '';
  mine.forEach((b) => {
    const card = document.createElement('article');
    card.className = 'card booking-item';

    const pillClass =
      b.status === 'Confirmed'
        ? 'pill-confirmed'
        : b.status === 'Occupied'
        ? 'pill-occupied'
        : 'pill-released';

    card.innerHTML = `
      <div class="booking-item-top">
        <span class="booking-seat-tag">Seat ${b.seatId}</span>
        <span class="pill ${pillClass}">${b.status}</span>
      </div>
      <div class="booking-meta">
        <span><strong>Booking ID:</strong> ${b.id}</span>
        <span><strong>Date:</strong> ${b.date}</span>
        <span><strong>Time Slot:</strong> ${b.slot}</span>
      </div>
      <div class="booking-actions"></div>
    `;

    const actions = card.querySelector('.booking-actions');

    if (b.status === 'Confirmed') {
      const checkInBtn = document.createElement('button');
      checkInBtn.className = 'btn btn-primary btn-sm';
      checkInBtn.textContent = 'Check In Now';
      checkInBtn.addEventListener('click', () =>
        updateBookingStatus(b.id, 'Occupied', `Checked in to Seat ${b.seatId}. Enjoy your study session!`)
      );

      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn btn-danger-outline btn-sm';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', () =>
        updateBookingStatus(b.id, 'Cancelled', `Booking ${b.id} cancelled. Seat ${b.seatId} is now free.`)
      );

      const autoReleaseBtn = document.createElement('button');
      autoReleaseBtn.className = 'btn btn-outline btn-sm';
      autoReleaseBtn.title = 'Demonstrates releasing seat when student does not check in within 15 minutes';
      autoReleaseBtn.textContent = 'Simulate 15m No-Show';
      autoReleaseBtn.addEventListener('click', () =>
        updateBookingStatus(
          b.id,
          'Released',
          `No check-in 15 minutes after start time: Seat ${b.seatId} has been automatically released.`
        )
      );

      actions.append(checkInBtn, cancelBtn, autoReleaseBtn);
    } else if (b.status === 'Occupied') {
      const leaveBtn = document.createElement('button');
      leaveBtn.className = 'btn btn-outline btn-sm';
      leaveBtn.textContent = 'Release / Check Out';
      leaveBtn.addEventListener('click', () =>
        updateBookingStatus(b.id, 'Released', `Checked out from Seat ${b.seatId}. Seat is now available.`)
      );
      actions.append(leaveBtn);
    }

    container.appendChild(card);
  });
}

function renderAdminPanel() {
  const activeBookings = state.bookings.filter((b) => isActiveStatus(b.status));
  const checkedIn = state.bookings.filter((b) => b.status === 'Occupied');
  const released = state.bookings.filter((b) => b.status === 'Released' || b.status === 'Cancelled');

  document.getElementById('admin-total-seats').textContent = state.seats.length;
  document.getElementById('admin-active-bookings').textContent = activeBookings.length;
  document.getElementById('admin-checked-in').textContent = checkedIn.length;
  document.getElementById('admin-released').textContent = released.length;

  // Usage bar chart
  const chart = document.getElementById('usage-chart');
  chart.innerHTML = '';
  const slotCounts = TIME_SLOTS.map((slot) => ({
    slot,
    count: state.bookings.filter((b) => b.slot === slot && isActiveStatus(b.status)).length,
  }));
  const maxCount = Math.max(1, ...slotCounts.map((s) => s.count));

  slotCounts.forEach(({ slot, count }) => {
    const row = document.createElement('div');
    row.className = 'chart-row';
    const pct = Math.round((count / maxCount) * 100);
    row.innerHTML = `
      <span>${slot}</span>
      <div class="chart-track"><div class="chart-fill" style="width: ${pct}%"></div></div>
      <strong>${count}</strong>
    `;
    chart.appendChild(row);
  });

  // Seat Maintenance toggles
  const toggles = document.getElementById('admin-seat-toggles');
  toggles.innerHTML = '';
  state.seats.forEach((seat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mini-seat-btn ${seat.maintenance ? 'disabled' : ''}`;
    btn.textContent = seat.id;
    btn.title = seat.maintenance ? 'Click to enable seat' : 'Click to disable seat for maintenance';
    btn.addEventListener('click', () => {
      seat.maintenance = !seat.maintenance;
      saveState();
      showBanner(
        'info',
        'Updated',
        `Seat ${seat.id} marked as ${seat.maintenance ? 'Disabled (Maintenance)' : 'Available'}.`
      );
      renderAll();
    });
    toggles.appendChild(btn);
  });

  // Bookings table
  const query = document.getElementById('admin-search').value.trim().toLowerCase();
  const tbody = document.getElementById('admin-bookings-tbody');
  tbody.innerHTML = '';

  const filtered = state.bookings.filter(
    (b) =>
      b.seatId.toLowerCase().includes(query) ||
      b.studentName.toLowerCase().includes(query) ||
      b.studentUsn.toLowerCase().includes(query) ||
      b.id.toLowerCase().includes(query)
  );

  filtered.forEach((b) => {
    const tr = document.createElement('tr');
    const pillClass =
      b.status === 'Confirmed'
        ? 'pill-confirmed'
        : b.status === 'Occupied'
        ? 'pill-occupied'
        : 'pill-released';

    tr.innerHTML = `
      <td><strong>${b.id}</strong></td>
      <td>${b.seatId}</td>
      <td>${b.studentName} <span class="muted">(${b.studentUsn})</span></td>
      <td>${b.date}</td>
      <td>${b.slot}</td>
      <td><span class="pill ${pillClass}">${b.status}</span></td>
      <td></td>
    `;

    const actionCell = tr.lastElementChild;
    if (isActiveStatus(b.status)) {
      const releaseBtn = document.createElement('button');
      releaseBtn.className = 'btn btn-outline btn-sm';
      releaseBtn.textContent = 'Force Release';
      releaseBtn.addEventListener('click', () =>
        updateBookingStatus(b.id, 'Released', `Librarian released Seat ${b.seatId} (${b.id}).`)
      );
      actionCell.appendChild(releaseBtn);
    } else {
      actionCell.innerHTML = '<span class="muted small">—</span>';
    }

    tbody.appendChild(tr);
  });
}

function switchView(viewId) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));

  document.getElementById(viewId).classList.add('active');
  const activeTab = document.querySelector(`.nav-tab[data-view="${viewId}"]`);
  if (activeTab) activeTab.classList.add('active');
}

function openAuthModal() {
  authNameInput.value = state.currentUser.name;
  authUsnInput.value = state.currentUser.usn;
  authModal.classList.remove('hidden');
}

function closeAuthModal() {
  authModal.classList.add('hidden');
}

function renderAll() {
  renderUserHeader();
  renderSeatMap();
  renderMyBookings();
  renderAdminPanel();
}

// Event Listeners
document.querySelectorAll('.nav-tab').forEach((tab) => {
  tab.addEventListener('click', () => switchView(tab.dataset.view));
});

document.getElementById('go-to-book-btn').addEventListener('click', () => switchView('book-view'));
document.getElementById('status-close-btn').addEventListener('click', hideBanner);
confirmBookingBtn.addEventListener('click', handleConfirmBooking);

dateInput.addEventListener('change', () => {
  selectedSeatId = null;
  renderSeatMap();
});
slotSelect.addEventListener('change', () => {
  selectedSeatId = null;
  renderSeatMap();
});
zoneSelect.addEventListener('change', renderSeatMap);

document.getElementById('admin-search').addEventListener('input', renderAdminPanel);
document.getElementById('reset-demo-btn').addEventListener('click', () => {
  state = createDefaultState();
  selectedSeatId = null;
  saveState();
  showBanner('info', 'Reset', 'Demo seats and sample bookings restored.');
  renderAll();
});

document.getElementById('open-auth-btn').addEventListener('click', openAuthModal);
document.getElementById('close-auth-btn').addEventListener('click', closeAuthModal);
document.getElementById('auth-backdrop').addEventListener('click', closeAuthModal);

document.querySelectorAll('.chip-btn').forEach((chip) => {
  chip.addEventListener('click', () => {
    authNameInput.value = chip.dataset.name;
    authUsnInput.value = chip.dataset.usn;
  });
});

authForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = authNameInput.value.trim();
  const usn = authUsnInput.value.trim();
  if (!name || !usn) return;

  state.currentUser = { name, usn };
  saveState();
  closeAuthModal();
  showBanner('success', 'Signed In', `Logged in as ${name} (${usn}).`);
  renderAll();
});

// Initialize
dateInput.value = getTodayISO();
dateInput.min = getTodayISO();
renderAll();
